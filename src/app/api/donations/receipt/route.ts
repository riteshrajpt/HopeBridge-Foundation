import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile, ADMIN_ROLES, AdminRoleName } from "@/lib/auth/session";
import { generateDonationReceiptPdf } from "@/lib/receipts/pdf";
import { sha256Hex } from "@/lib/utils";
import { donationReceiptQuerySchema } from "@/lib/validation/donation-schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = donationReceiptQuerySchema.safeParse({
    receiptNumber: searchParams.get("receiptNumber") || "",
    token: searchParams.get("token") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "receiptNumber is required" },
      { status: 400 }
    );
  }

  const { receiptNumber, token } = parsed.data;

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data: receipt } = await supabaseAdmin
    .from("receipts")
    .select(
      "*, donation:donations(*, donor:donors(*), campaign:campaigns(title), payments(razorpay_payment_id, method))"
    )
    .eq("receipt_number", receiptNumber)
    .maybeSingle();

  if (!receipt || !receipt.donation) {
    return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
  }

  const donation = Array.isArray(receipt.donation)
    ? receipt.donation[0]
    : receipt.donation;

  if (donation.status !== "VERIFIED") {
    return NextResponse.json(
      { error: "Receipts are only available for verified donations." },
      { status: 403 }
    );
  }

  // Authorization check: valid receipt token OR owning user OR admin
  let authorized = false;
  if (token && sha256Hex(token) === receipt.access_token_hash) {
    authorized = true;
  } else {
    const profile = await getAuthenticatedProfile();
    if (
      profile &&
      (profile.id === donation.user_id ||
        ADMIN_ROLES.includes(profile.roleName as AdminRoleName))
    ) {
      authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json(
      { error: "Unauthorized access to donation receipt." },
      { status: 403 }
    );
  }

  const { data: org } = await supabaseAdmin
    .from("organizations")
    .select("*")
    .limit(1)
    .maybeSingle();

  const donor = Array.isArray(donation.donor) ? donation.donor[0] : donation.donor;
  const campaign = Array.isArray(donation.campaign)
    ? donation.campaign[0]
    : donation.campaign;
  const payment = Array.isArray(donation.payments)
    ? donation.payments[0]
    : donation.payments;

  const pdfBytes = await generateDonationReceiptPdf({
    receiptNumber: receipt.receipt_number,
    financialYear: receipt.financial_year,
    issuedAt: receipt.issued_at,
    organizationName: org?.legal_name || "HopeBridge Foundation",
    organizationAddress:
      org?.registered_address || "Registered Office Pending Verification",
    registrationNumber: org?.registration_number,
    panNumber: org?.pan_number,
    section80gNumber: org?.section_80g_number,
    taxDeductionEligible: Boolean(receipt.tax_deduction_eligible),
    donorName: donor?.full_name || "Donor",
    donorEmail: donor?.email || "",
    donorPanMasked: donor?.pan_masked,
    campaignTitle: campaign?.title || "General Organization Fund",
    amountPaise: Number(donation.amount_paise),
    paymentId: payment?.razorpay_payment_id || donation.receipt_reference,
    paymentMethod: payment?.method || "Razorpay",
    receiptReference: donation.receipt_reference,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${receipt.receipt_number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
