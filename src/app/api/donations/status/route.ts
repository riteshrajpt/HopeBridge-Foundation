import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { donationStatusQuerySchema } from "@/lib/validation/donation-schemas";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = donationStatusQuerySchema.safeParse({
    donationId: searchParams.get("donationId") || undefined,
    reference: searchParams.get("reference") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Provide valid donationId or reference" },
      { status: 400 }
    );
  }

  const { donationId, reference } = parsed.data;

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  let query = supabaseAdmin
    .from("donations")
    .select(
      "id, receipt_reference, amount_paise, currency, status, is_anonymous_public, verified_at, created_at, campaign:campaigns(title, slug), donor:donors(full_name), receipt:receipts(receipt_number, tax_deduction_eligible)"
    );

  if (donationId) {
    query = query.eq("id", donationId);
  } else if (reference) {
    query = query.eq("receipt_reference", reference);
  }

  const { data } = await query.maybeSingle();
  if (!data) {
    return NextResponse.json({ error: "Donation not found" }, { status: 404 });
  }

  const donorObj = Array.isArray(data.donor) ? data.donor[0] : data.donor;
  const campaignObj = Array.isArray(data.campaign)
    ? data.campaign[0]
    : data.campaign;
  const receiptObj = Array.isArray(data.receipt) ? data.receipt[0] : data.receipt;

  return NextResponse.json({
    donationId: data.id,
    receiptReference: data.receipt_reference,
    amountPaise: data.amount_paise,
    currency: data.currency,
    status: data.status,
    verifiedAt: data.verified_at,
    donorDisplayName: data.is_anonymous_public
      ? "Anonymous Well-Wisher"
      : donorObj?.full_name || "Supporter",
    campaignTitle: campaignObj?.title || "General Organization Fund",
    campaignSlug: campaignObj?.slug || null,
    receiptNumber: receiptObj?.receipt_number || null,
    taxDeductionEligible: Boolean(receiptObj?.tax_deduction_eligible),
  });
}
