import { NextResponse } from "next/server";
import { createOrderSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import {
  evaluateForeignDonationEligibility,
  evaluatePaymentActivationSafeguard,
  getRazorpayClient,
} from "@/lib/razorpay/server";
import {
  generateReceiptReference,
  maskPan,
  rupeesToPaise,
} from "@/lib/utils";
import { getPaymentMode } from "@/lib/env";
import { recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limitResult = checkRateLimit({
      key: `create-order:${ip}`,
      limit: 15,
      windowMs: 60_000,
    });

    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: "Too many donation attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Validation failed",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const supabaseAdmin = createSupabaseAdminClient();
    const supabaseSession = await createSupabaseServerClient();

    if (!supabaseAdmin) {
      return NextResponse.json(
        {
          error:
            "Supabase backend is not configured yet. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to create real donation orders.",
          code: "BACKEND_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const { data: org } = await supabaseAdmin
      .from("organizations")
      .select("*")
      .limit(1)
      .maybeSingle();

    const paymentSafeguard = evaluatePaymentActivationSafeguard({
      orgMerchantVerified: Boolean(org?.merchant_verified),
      orgComplianceVerified: Boolean(org?.compliance_verified),
    });

    if (!paymentSafeguard.allowed) {
      return NextResponse.json(
        {
          error: paymentSafeguard.reason,
          code: paymentSafeguard.code,
        },
        { status: 403 }
      );
    }

    const foreignCheck = evaluateForeignDonationEligibility({
      isIndianCitizen: input.isIndianCitizen,
      citizenshipCountry: input.citizenshipCountry,
      orgForeignDonationsEnabled: Boolean(org?.foreign_donations_enabled),
      orgFcraNumber: org?.fcra_number,
      orgFcraValidUntil: org?.fcra_valid_until,
    });

    if (!foreignCheck.allowed) {
      return NextResponse.json(
        {
          error: foreignCheck.reason,
          code: foreignCheck.code,
        },
        { status: 403 }
      );
    }

    // Validate campaign if campaign-specific donation
    let campaignTitle = "General Organization Fund";
    if (input.fundType === "CAMPAIGN" && input.campaignId) {
      const { data: campaign } = await supabaseAdmin
        .from("campaigns")
        .select("id, title, status, verification_status")
        .eq("id", input.campaignId)
        .maybeSingle();

      if (!campaign) {
        return NextResponse.json(
          { error: "Selected campaign does not exist." },
          { status: 404 }
        );
      }

      if (
        campaign.status !== "ACTIVE" ||
        campaign.verification_status !== "VERIFIED"
      ) {
        return NextResponse.json(
          {
            error:
              "Donations are only accepted for verified and currently active campaigns.",
          },
          { status: 400 }
        );
      }
      campaignTitle = campaign.title;
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return NextResponse.json(
        {
          error: "Razorpay credentials are not configured on the server.",
          code: "GATEWAY_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const authUser = supabaseSession
      ? (await supabaseSession.auth.getUser()).data.user
      : null;

    // Create donor record
    const { data: donor, error: donorError } = await supabaseAdmin
      .from("donors")
      .insert({
        user_id: authUser?.id ?? null,
        full_name: input.fullName,
        email: input.email.toLowerCase(),
        phone: input.phone || null,
        citizenship_country: input.citizenshipCountry.toUpperCase(),
        is_indian_citizen: input.isIndianCitizen,
        source_of_funds_declared: input.sourceOfFundsDeclared || null,
        pan_masked: maskPan(input.panNumber),
        address: input.address || null,
        city: input.city || null,
        state: input.state || null,
        pincode: input.pincode || null,
        communication_opt_in: input.marketingConsent,
      })
      .select("id")
      .single();

    if (donorError || !donor) {
      return NextResponse.json(
        { error: "Unable to initialize donor profile." },
        { status: 500 }
      );
    }

    const amountPaise = rupeesToPaise(input.amountInr);
    const receiptReference = generateReceiptReference();
    const isForeignSource =
      !input.isIndianCitizen || input.citizenshipCountry.toUpperCase() !== "IN";

    const { data: donation, error: donationError } = await supabaseAdmin
      .from("donations")
      .insert({
        receipt_reference: receiptReference,
        campaign_id: input.fundType === "CAMPAIGN" ? input.campaignId : null,
        donor_id: donor.id,
        user_id: authUser?.id ?? null,
        fund_type: input.fundType,
        frequency: input.frequency,
        amount_paise: amountPaise,
        currency: "INR",
        status: "PENDING",
        is_anonymous_public: input.isAnonymousPublic,
        message: input.message || null,
        privacy_consent_at: new Date().toISOString(),
        marketing_consent: input.marketingConsent,
        is_foreign_source: isForeignSource,
        eligibility_checked: true,
        admin_fee_policy_accepted: input.adminFeePolicyAccepted,
      })
      .select("id")
      .single();

    if (donationError || !donation) {
      return NextResponse.json(
        { error: "Failed to create pending donation record." },
        { status: 500 }
      );
    }

    // Store non-sensitive UTM attribution
    if (input.attribution) {
      await supabaseAdmin.from("marketing_attribution").insert({
        donation_id: donation.id,
        utm_source: input.attribution.utm_source || null,
        utm_medium: input.attribution.utm_medium || null,
        utm_campaign: input.attribution.utm_campaign || null,
        utm_content: input.attribution.utm_content || null,
        utm_term: input.attribution.utm_term || null,
        fbclid: input.attribution.fbclid || null,
        gclid: input.attribution.gclid || null,
        landing_path: input.attribution.landing_path || null,
        referrer: input.attribution.referrer || null,
        consent_granted: input.attribution.consent_granted,
        browser_event_id: input.attribution.browser_event_id || null,
      });
    }

    // Create Razorpay order in integer paise
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: receiptReference,
      notes: {
        donation_id: donation.id,
        fund_type: input.fundType,
        campaign_id: input.campaignId || "general_fund",
      },
    });

    await supabaseAdmin.from("payment_orders").insert({
      donation_id: donation.id,
      razorpay_order_id: order.id,
      amount_paise: amountPaise,
      currency: "INR",
      status: "CREATED",
      payment_mode: getPaymentMode(),
      notes: { campaignTitle },
      expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    });

    await recordAuditLog({
      actorId: authUser?.id ?? null,
      actorRole: authUser ? "DONOR" : "GUEST",
      action: "DONATION_ORDER_CREATED",
      resourceType: "donation",
      resourceId: donation.id,
      ip,
      userAgent: request.headers.get("user-agent"),
      newState: { amountPaise, receiptReference, razorpayOrderId: order.id },
    });

    return NextResponse.json({
      donationId: donation.id,
      orderId: order.id,
      amountPaise,
      currency: "INR",
      receiptReference,
      campaignTitle,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
      prefill: {
        name: input.fullName,
        email: input.email,
        contact: input.phone || undefined,
      },
    });
  } catch (error) {
    console.error("Create order error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Unable to create Razorpay payment order." },
      { status: 500 }
    );
  }
}
