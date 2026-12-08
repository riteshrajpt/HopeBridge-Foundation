import { NextResponse } from "next/server";
import { createSubscriptionSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import {
  evaluateForeignDonationEligibility,
  evaluatePaymentActivationSafeguard,
  getRazorpayClient,
} from "@/lib/razorpay/server";
import { rupeesToPaise } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createSubscriptionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subscription request" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const supabaseAdmin = createSupabaseAdminClient();
    const razorpay = getRazorpayClient();

    if (!supabaseAdmin || !razorpay) {
      return NextResponse.json(
        { error: "Subscription gateway or database not configured." },
        { status: 503 }
      );
    }

    const { data: org } = await supabaseAdmin
      .from("organizations")
      .select("*")
      .limit(1)
      .maybeSingle();

    const paymentCheck = evaluatePaymentActivationSafeguard({
      orgMerchantVerified: Boolean(org?.merchant_verified),
      orgComplianceVerified: Boolean(org?.compliance_verified),
    });
    if (!paymentCheck.allowed) {
      return NextResponse.json(
        { error: paymentCheck.reason, code: paymentCheck.code },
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
        { error: foreignCheck.reason, code: foreignCheck.code },
        { status: 403 }
      );
    }

    const amountPaise = rupeesToPaise(input.amountInr);
    const plan = await razorpay.plans.create({
      period: "monthly",
      interval: 1,
      item: {
        name: `HopeBridge Monthly Support - INR ${input.amountInr}`,
        amount: amountPaise,
        currency: "INR",
        description: "Monthly recurring charitable contribution",
      },
    });

    const subscription = await razorpay.subscriptions.create({
      plan_id: plan.id,
      total_count: 120,
      quantity: 1,
      customer_notify: 1,
      notes: {
        campaign_id: input.campaignId || "general_fund",
      },
    });

    const supabaseSession = await createSupabaseServerClient();
    const authUser = supabaseSession
      ? (await supabaseSession.auth.getUser()).data.user
      : null;

    const { data: donor } = await supabaseAdmin
      .from("donors")
      .insert({
        user_id: authUser?.id ?? null,
        full_name: input.fullName,
        email: input.email.toLowerCase(),
        phone: input.phone,
        is_indian_citizen: input.isIndianCitizen,
        citizenship_country: input.citizenshipCountry.toUpperCase(),
        communication_opt_in: input.marketingConsent,
      })
      .select("id")
      .single();

    if (donor) {
      await supabaseAdmin.from("recurring_donations").insert({
        donor_id: donor.id,
        user_id: authUser?.id ?? null,
        campaign_id: input.campaignId ?? null,
        razorpay_subscription_id: subscription.id,
        razorpay_plan_id: plan.id,
        amount_paise: amountPaise,
        status: "CREATED",
      });
    }

    await recordAuditLog({
      actorId: authUser?.id ?? null,
      action: "SUBSCRIPTION_CREATED",
      resourceType: "recurring_donation",
      resourceId: subscription.id,
      ip: getClientIp(request),
    });

    return NextResponse.json({
      subscriptionId: subscription.id,
      planId: plan.id,
      amountPaise,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Subscription create error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Unable to create recurring subscription." },
      { status: 500 }
    );
  }
}
