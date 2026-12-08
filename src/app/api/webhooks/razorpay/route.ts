import crypto from "crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay/server";
import { getIndianFinancialYear, sha256Hex } from "@/lib/utils";
import { isTaxDeductionReceiptsEnabled } from "@/lib/env";
import { recordAuditLog } from "@/lib/audit";
import { razorpayWebhookEnvelopeSchema } from "@/lib/validation/donation-schemas";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const headerEventId = request.headers.get("x-razorpay-event-id");

  if (
    !verifyRazorpayWebhookSignature({
      rawBody,
      signature,
    })
  ) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  let payload: Record<string, unknown>;
  try {
    const rawParsed = JSON.parse(rawBody);
    const envelope = razorpayWebhookEnvelopeSchema.safeParse(rawParsed);
    if (!envelope.success) {
      return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
    }
    payload = envelope.data as unknown as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Malformed JSON" }, { status: 400 });
  }

  const eventType = String(payload.event || "unknown");
  const payloadHash = sha256Hex(rawBody);
  const eventId = headerEventId || `${eventType}:${payloadHash.slice(0, 24)}`;

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ status: "backend_unconfigured" }, { status: 503 });
  }

  // Idempotency / replay protection
  const { data: existingEvent } = await supabaseAdmin
    .from("webhook_events")
    .select("id, processing_status")
    .eq("razorpay_event_id", eventId)
    .maybeSingle();

  if (existingEvent?.processing_status === "PROCESSED") {
    return NextResponse.json({ status: "already_processed", eventId });
  }

  await supabaseAdmin.from("webhook_events").upsert(
    {
      razorpay_event_id: eventId,
      event_type: eventType,
      payload_hash: payloadHash,
      signature_verified: true,
      processing_status: "RECEIVED",
    },
    { onConflict: "razorpay_event_id" }
  );

  try {
    const payloadEntity = payload.payload as Record<
      string,
      { entity?: Record<string, unknown> }
    >;

    if (eventType === "payment.captured" || eventType === "order.paid") {
      const payment = payloadEntity?.payment?.entity;
      const orderId = String(payment?.order_id || "");
      const paymentId = String(payment?.id || "");
      const amountPaise = Number(payment?.amount || 0);

      if (orderId && paymentId) {
        const { data: orderRow } = await supabaseAdmin
          .from("payment_orders")
          .select("donation_id, donation:donations(receipt_reference)")
          .eq("razorpay_order_id", orderId)
          .maybeSingle();

        if (orderRow?.donation_id) {
          const donationRef = Array.isArray(orderRow.donation)
            ? orderRow.donation[0]?.receipt_reference
            : (orderRow.donation as { receipt_reference?: string } | null)
                ?.receipt_reference;

          const receiptNumber = (donationRef || `HBF-${orderRow.donation_id.slice(0, 6)}`).replace(
            "HBF-",
            "RCPT-"
          );

          await supabaseAdmin.rpc("reconcile_verified_donation", {
            p_donation_id: orderRow.donation_id,
            p_razorpay_order_id: orderId,
            p_razorpay_payment_id: paymentId,
            p_signature_verified: true,
            p_method: String(payment?.method || "online"),
            p_bank_or_vpa_masked: payment?.vpa
              ? `***@${String(payment.vpa).split("@")[1] || "upi"}`
              : null,
            p_gateway_fee_paise: Number(payment?.fee || 0),
            p_gateway_tax_paise: Number(payment?.tax || 0),
            p_amount_paise: amountPaise,
            p_receipt_number: receiptNumber,
            p_financial_year: getIndianFinancialYear(),
            p_access_token_hash: sha256Hex(crypto.randomBytes(24).toString("hex")),
            p_tax_deduction_eligible: isTaxDeductionReceiptsEnabled(),
          });
        }
      }
    } else if (eventType === "payment.failed") {
      const payment = payloadEntity?.payment?.entity;
      const orderId = String(payment?.order_id || "");
      const paymentId = String(payment?.id || "");

      if (orderId) {
        const { data: orderRow } = await supabaseAdmin
          .from("payment_orders")
          .select("id, donation_id")
          .eq("razorpay_order_id", orderId)
          .maybeSingle();

        if (orderRow) {
          await supabaseAdmin
            .from("donations")
            .update({ status: "FAILED" })
            .eq("id", orderRow.donation_id)
            .eq("status", "PENDING");

          await supabaseAdmin
            .from("payment_orders")
            .update({ status: "FAILED" })
            .eq("id", orderRow.id);

          if (paymentId) {
            await supabaseAdmin.from("payments").upsert(
              {
                donation_id: orderRow.donation_id,
                payment_order_id: orderRow.id,
                razorpay_payment_id: paymentId,
                status: "FAILED",
                failure_code: String(payment?.error_code || "PAYMENT_FAILED"),
                failure_description: String(
                  payment?.error_description || "Payment failed at gateway"
                ),
              },
              { onConflict: "razorpay_payment_id" }
            );
          }
        }
      }
    } else if (eventType === "refund.processed" || eventType === "refund.created") {
      const refund = payloadEntity?.refund?.entity;
      if (refund?.payment_id && refund?.id) {
        await supabaseAdmin.rpc("reconcile_refunded_donation", {
          p_razorpay_payment_id: String(refund.payment_id),
          p_razorpay_refund_id: String(refund.id),
          p_refund_amount_paise: Number(refund.amount || 0),
          p_reason: "Razorpay webhook refund reconciliation",
        });
      }
    } else if (eventType === "payment.dispute.created") {
      const dispute = payloadEntity?.dispute?.entity;
      if (dispute?.payment_id) {
        const { data: payRow } = await supabaseAdmin
          .from("payments")
          .select("donation_id")
          .eq("razorpay_payment_id", String(dispute.payment_id))
          .maybeSingle();

        if (payRow?.donation_id) {
          await supabaseAdmin
            .from("donations")
            .update({ status: "DISPUTED" })
            .eq("id", payRow.donation_id);
        }
      }
    } else if (
      eventType === "subscription.cancelled" ||
      eventType === "subscription.halted" ||
      eventType === "subscription.charged"
    ) {
      const subscription = payloadEntity?.subscription?.entity;
      if (subscription?.id) {
        const statusMap: Record<string, string> = {
          "subscription.cancelled": "CANCELLED",
          "subscription.halted": "HALTED",
          "subscription.charged": "ACTIVE",
        };
        await supabaseAdmin
          .from("recurring_donations")
          .update({
            status: statusMap[eventType],
            cancelled_at:
              eventType === "subscription.cancelled"
                ? new Date().toISOString()
                : null,
          })
          .eq("razorpay_subscription_id", String(subscription.id));
      }
    } else if (eventType === "settlement.processed") {
      const settlement = payloadEntity?.settlement?.entity;
      if (settlement?.id) {
        const amount = Number(settlement.amount || 0);
        const fees = Number(settlement.fees || 0);
        const tax = Number(settlement.tax || 0);
        await supabaseAdmin.from("settlements").upsert(
          {
            razorpay_settlement_id: String(settlement.id),
            gross_amount_paise: amount + fees + tax,
            fee_paise: fees,
            tax_paise: tax,
            net_settled_paise: amount,
            utr_number: settlement.utr ? String(settlement.utr) : null,
            status: "SETTLED",
            settled_at: new Date().toISOString(),
          },
          { onConflict: "razorpay_settlement_id" }
        );
      }
    }

    await supabaseAdmin
      .from("webhook_events")
      .update({
        processing_status: "PROCESSED",
        processed_at: new Date().toISOString(),
      })
      .eq("razorpay_event_id", eventId);

    await recordAuditLog({
      action: `WEBHOOK_${eventType.toUpperCase()}`,
      resourceType: "webhook_event",
      resourceId: eventId,
    });

    return NextResponse.json({ status: "processed", eventId });
  } catch (error) {
    await supabaseAdmin
      .from("webhook_events")
      .update({
        processing_status: "FAILED",
        error_message: error instanceof Error ? error.message : "Processing failed",
      })
      .eq("razorpay_event_id", eventId);

    return NextResponse.json(
      { error: "Webhook processing error" },
      { status: 500 }
    );
  }
}
