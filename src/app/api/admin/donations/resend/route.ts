import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { sendDonationConfirmationEmail } from "@/lib/email/resend";
import { getAppUrl } from "@/lib/env";
import { sha256Hex } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "FINANCE_ADMIN"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const donationId = body?.donationId as string | undefined;
  if (!donationId) {
    return NextResponse.json({ error: "donationId is required" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data: donation } = await supabaseAdmin
    .from("donations")
    .select("*, donor:donors(*), campaign:campaigns(title), receipt:receipts(*)")
    .eq("id", donationId)
    .eq("status", "VERIFIED")
    .maybeSingle();

  if (!donation) {
    return NextResponse.json({ error: "Verified donation not found" }, { status: 404 });
  }

  const donor = Array.isArray(donation.donor) ? donation.donor[0] : donation.donor;
  const campaign = Array.isArray(donation.campaign) ? donation.campaign[0] : donation.campaign;
  const receipt = Array.isArray(donation.receipt) ? donation.receipt[0] : donation.receipt;

  if (!donor?.email || !receipt?.receipt_number) {
    return NextResponse.json({ error: "Donor email or receipt missing" }, { status: 400 });
  }

  const freshToken = crypto.randomBytes(24).toString("hex");
  await supabaseAdmin
    .from("receipts")
    .update({ access_token_hash: sha256Hex(freshToken) })
    .eq("id", receipt.id);

  const url = `${getAppUrl()}/api/donations/receipt?receiptNumber=${encodeURIComponent(receipt.receipt_number)}&token=${encodeURIComponent(freshToken)}`;
  const emailRes = await sendDonationConfirmationEmail({
    to: donor.email,
    donorName: donor.full_name,
    amountPaise: Number(donation.amount_paise),
    campaignTitle: campaign?.title || "General Organization Fund",
    receiptNumber: receipt.receipt_number,
    receiptDownloadUrl: url,
    taxDeductionEligible: Boolean(receipt.tax_deduction_eligible),
  });

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "DONATION_CONFIRMATION_RESENT",
    resourceType: "donation",
    resourceId: donationId,
    ip: getClientIp(request),
    newState: { emailSent: emailRes.sent },
  });

  return NextResponse.json({ resent: true, emailDelivered: emailRes.sent });
}
