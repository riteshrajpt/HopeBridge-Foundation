import crypto from "crypto";
import { NextResponse } from "next/server";
import { verifyPaymentSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  getRazorpayClient,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay/server";
import { getIndianFinancialYear, sha256Hex } from "@/lib/utils";
import { getAppUrl, isTaxDeductionReceiptsEnabled } from "@/lib/env";
import { sendDonationConfirmationEmail } from "@/lib/email/resend";
import { sendMetaVerifiedDonationEvent } from "@/lib/analytics/meta-capi";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = verifyPaymentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const {
      donationId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = parsed.data;

    // 1. Constant-time HMAC SHA-256 signature verification
    const signatureValid = verifyRazorpayPaymentSignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!signatureValid) {
      await recordAuditLog({
        action: "PAYMENT_SIGNATURE_FAILED",
        resourceType: "donation",
        resourceId: donationId,
        ip: getClientIp(request),
        newState: { razorpay_order_id, razorpay_payment_id },
      });

      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const razorpay = getRazorpayClient();

    if (!supabaseAdmin || !razorpay) {
      return NextResponse.json(
        { error: "Server payment verification dependencies are not configured." },
        { status: 503 }
      );
    }

    // 2. Fetch donation and verify order ownership
    const { data: donation } = await supabaseAdmin
      .from("donations")
      .select("*, donor:donors(*), campaign:campaigns(title)")
      .eq("id", donationId)
      .maybeSingle();

    if (!donation) {
      return NextResponse.json({ error: "Donation record not found." }, { status: 404 });
    }

    const { data: orderRecord } = await supabaseAdmin
      .from("payment_orders")
      .select("razorpay_order_id, amount_paise")
      .eq("donation_id", donationId)
      .eq("razorpay_order_id", razorpay_order_id)
      .maybeSingle();

    if (!orderRecord) {
      return NextResponse.json(
        { error: "Order reference mismatch." },
        { status: 400 }
      );
    }

    // 3. Server-to-server verification directly against Razorpay Payments API
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.currency !== "INR" ||
      Number(payment.amount) !== Number(donation.amount_paise)
    ) {
      return NextResponse.json(
        { error: "Payment amount or order mismatch with Razorpay records." },
        { status: 400 }
      );
    }

    if (payment.status !== "captured") {
      if (payment.status === "authorized") {
        await razorpay.payments.capture(razorpay_payment_id, Number(donation.amount_paise), "INR");
      } else {
        return NextResponse.json(
          { error: `Payment is not captured (status: ${payment.status}).` },
          { status: 400 }
        );
      }
    }

    // 4. Determine tax deduction eligibility
    const { data: org } = await supabaseAdmin
      .from("organizations")
      .select("tax_deduction_enabled, section_80g_number, section_80g_valid_until")
      .limit(1)
      .maybeSingle();

    const taxEligible =
      isTaxDeductionReceiptsEnabled() &&
      Boolean(org?.tax_deduction_enabled) &&
      Boolean(org?.section_80g_number) &&
      (!org?.section_80g_valid_until ||
        new Date(org.section_80g_valid_until) > new Date());

    const rawReceiptToken = crypto.randomBytes(24).toString("hex");
    const receiptNumber = donation.receipt_reference.replace("HBF-", "RCPT-");

    // 5. Atomic DB reconciliation (idempotent across verify + webhook)
    const { data: reconciled, error: rpcError } = await supabaseAdmin.rpc(
      "reconcile_verified_donation",
      {
        p_donation_id: donation.id,
        p_razorpay_order_id: razorpay_order_id,
        p_razorpay_payment_id: razorpay_payment_id,
        p_signature_verified: true,
        p_method: payment.method || "online",
        p_bank_or_vpa_masked: payment.vpa
          ? `***@${payment.vpa.split("@")[1] || "upi"}`
          : payment.bank || null,
        p_gateway_fee_paise: Number(payment.fee || 0),
        p_gateway_tax_paise: Number(payment.tax || 0),
        p_amount_paise: Number(payment.amount),
        p_receipt_number: receiptNumber,
        p_financial_year: getIndianFinancialYear(),
        p_access_token_hash: sha256Hex(rawReceiptToken),
        p_tax_deduction_eligible: taxEligible,
      }
    );

    if (rpcError) {
      return NextResponse.json(
        { error: "Failed to reconcile verified payment atomically." },
        { status: 500 }
      );
    }

    const row = Array.isArray(reconciled) ? reconciled[0] : reconciled;
    const alreadyVerified = Boolean(row?.already_verified);
    const finalReceiptNumber = row?.receipt_number || receiptNumber;
    const receiptUrl = `${getAppUrl()}/api/donations/receipt?receiptNumber=${encodeURIComponent(finalReceiptNumber)}&token=${encodeURIComponent(rawReceiptToken)}`;

    // 6. Send confirmation email & CAPI once
    if (!alreadyVerified && donation.donor?.email) {
      const campaignTitle =
        donation.campaign?.title || "HopeBridge General Organization Fund";

      await sendDonationConfirmationEmail({
        to: donation.donor.email,
        donorName: donation.donor.full_name,
        amountPaise: Number(donation.amount_paise),
        campaignTitle,
        receiptNumber: finalReceiptNumber,
        receiptDownloadUrl: receiptUrl,
        taxDeductionEligible: taxEligible,
      });

      const { data: attr } = await supabaseAdmin
        .from("marketing_attribution")
        .select("*")
        .eq("donation_id", donation.id)
        .maybeSingle();

      if (attr?.consent_granted && !attr.capi_sent) {
        const eventId = attr.browser_event_id || `donate_${donation.id}`;
        const capiResult = await sendMetaVerifiedDonationEvent({
          eventId,
          amountInr: Number(donation.amount_paise) / 100,
          email: donation.donor.email,
          phone: donation.donor.phone,
          fbclid: attr.fbclid,
          sourceUrl: `${getAppUrl()}/donate/success?donationId=${donation.id}`,
          consentGranted: true,
        });

        if (capiResult.sent) {
          await supabaseAdmin
            .from("marketing_attribution")
            .update({ capi_sent: true, capi_event_id: eventId })
            .eq("id", attr.id);
        }
      }
    }

    await recordAuditLog({
      action: "DONATION_PAYMENT_VERIFIED",
      resourceType: "donation",
      resourceId: donation.id,
      ip: getClientIp(request),
      newState: {
        razorpay_payment_id,
        receiptNumber: finalReceiptNumber,
        alreadyVerified,
      },
    });

    return NextResponse.json({
      verified: true,
      donationId: donation.id,
      receiptReference: donation.receipt_reference,
      receiptNumber: finalReceiptNumber,
      receiptToken: rawReceiptToken,
    });
  } catch (error) {
    console.error("Verify payment error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
