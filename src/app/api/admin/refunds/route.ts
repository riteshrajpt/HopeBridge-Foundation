import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getRazorpayClient } from "@/lib/razorpay/server";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";
import { initiateRefundSchema } from "@/lib/validation/donation-schemas";

export async function POST(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "FINANCE_ADMIN"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = initiateRefundSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid refund request" },
      { status: 400 }
    );
  }

  const { donationId, reason } = parsed.data;

  const supabaseAdmin = createSupabaseAdminClient();
  const razorpay = getRazorpayClient();

  if (!supabaseAdmin || !razorpay) {
    return NextResponse.json({ error: "Gateway or database not configured" }, { status: 503 });
  }

  const { data: payment } = await supabaseAdmin
    .from("payments")
    .select("id, razorpay_payment_id, donation_id, net_amount_paise")
    .eq("donation_id", donationId)
    .eq("status", "CAPTURED")
    .maybeSingle();

  const { data: donation } = await supabaseAdmin
    .from("donations")
    .select("amount_paise, status")
    .eq("id", donationId)
    .maybeSingle();

  if (!payment || !donation || donation.status !== "VERIFIED") {
    return NextResponse.json(
      { error: "Only verified captured donations can be refunded." },
      { status: 400 }
    );
  }

  const refund = await razorpay.payments.refund(payment.razorpay_payment_id, {
    amount: Number(donation.amount_paise),
    notes: { reason, initiated_by: admin.email },
  });

  await supabaseAdmin.rpc("reconcile_refunded_donation", {
    p_razorpay_payment_id: payment.razorpay_payment_id,
    p_razorpay_refund_id: refund.id,
    p_refund_amount_paise: Number(refund.amount || donation.amount_paise),
    p_reason: reason,
  });

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "DONATION_REFUND_INITIATED",
    resourceType: "donation",
    resourceId: donationId,
    ip: getClientIp(request),
    newState: { razorpayRefundId: refund.id, reason },
  });

  return NextResponse.json({ refunded: true, refundId: refund.id });
}
