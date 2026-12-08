import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "FINANCE_ADMIN", "AUDITOR"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data } = await supabaseAdmin
    .from("donations")
    .select(
      "receipt_reference, amount_paise, currency, status, frequency, created_at, verified_at, donor:donors(full_name, email, phone, city, is_indian_citizen), campaign:campaigns(title)"
    )
    .order("created_at", { ascending: false })
    .limit(2000);

  const header = [
    "ReceiptReference",
    "DonorName",
    "DonorEmail",
    "City",
    "IndianCitizen",
    "Campaign",
    "AmountINR",
    "Frequency",
    "Status",
    "CreatedAt",
    "VerifiedAt",
  ].join(",");

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? "").replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = (data ?? []).map((row) => {
    const donor = Array.isArray(row.donor) ? row.donor[0] : row.donor;
    const campaign = Array.isArray(row.campaign) ? row.campaign[0] : row.campaign;
    return [
      escapeCsv(row.receipt_reference),
      escapeCsv(donor?.full_name),
      escapeCsv(donor?.email),
      escapeCsv(donor?.city),
      escapeCsv(donor?.is_indian_citizen ? "Yes" : "No"),
      escapeCsv(campaign?.title || "General Fund"),
      escapeCsv((Number(row.amount_paise) / 100).toFixed(2)),
      escapeCsv(row.frequency),
      escapeCsv(row.status),
      escapeCsv(row.created_at),
      escapeCsv(row.verified_at || ""),
    ].join(",");
  });

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "DONOR_RECORDS_EXPORTED_CSV",
    resourceType: "donation",
    ip: getClientIp(request),
    newState: { rowCount: rows.length },
  });

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hopebridge-donations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
