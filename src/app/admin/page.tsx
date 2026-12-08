import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdminProfile, getAuthenticatedProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    redirect("/auth/login?next=/admin");
  }

  const admin = await requireAdminProfile();
  if (!admin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <h1 className="text-2xl font-extrabold text-red-700">
              Administrator Access Required
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Your account ({profile.email}) currently holds the role{" "}
              <strong>{profile.roleName}</strong>. Only authorized HopeBridge administrators can access this console.
            </p>
            <Link
              href="/donor"
              className="inline-block rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white"
            >
              Go to Donor Portal
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm">
        Configure Supabase service role credentials to load the Admin Dashboard.
      </div>
    );
  }

  const [
    { data: campaigns },
    { data: causes },
    { data: donations },
    { data: payments },
    { data: settlements },
    { data: expenses },
    { data: recurring },
    { data: attribution },
    { data: impactMetrics },
    { data: volunteerApps },
    { data: org },
  ] = await Promise.all([
    supabaseAdmin.from("campaigns").select("*").order("created_at", { ascending: false }),
    supabaseAdmin.from("causes").select("id, title").order("sort_order", { ascending: true }),
    supabaseAdmin
      .from("donations")
      .select(
        "id, receipt_reference, amount_paise, status, frequency, created_at, verified_at, donor_id, donor:donors(full_name, email), campaign:campaigns(title), receipt:receipts(receipt_number)"
      )
      .order("created_at", { ascending: false })
      .limit(200),
    supabaseAdmin.from("payments").select("gateway_fee_paise, gateway_tax_paise, status"),
    supabaseAdmin.from("settlements").select("net_settled_paise, status"),
    supabaseAdmin.from("expenses").select("*").order("created_at", { ascending: false }),
    supabaseAdmin.from("recurring_donations").select("id, status"),
    supabaseAdmin.from("marketing_attribution").select("utm_source"),
    supabaseAdmin.from("impact_metrics").select("*").order("sort_order", { ascending: true }),
    supabaseAdmin.from("volunteer_applications").select("*").order("created_at", { ascending: false }),
    supabaseAdmin.from("organizations").select("*").limit(1).maybeSingle(),
  ]);

  const allDonations = donations ?? [];
  const verifiedDonations = allDonations.filter((d) => d.status === "VERIFIED");

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

  const totalVerifiedPaise = verifiedDonations.reduce(
    (s, d) => s + Number(d.amount_paise || 0),
    0
  );
  const todayPaise = verifiedDonations
    .filter((d) => new Date(d.verified_at || d.created_at).getTime() >= startOfDay)
    .reduce((s, d) => s + Number(d.amount_paise || 0), 0);
  const monthlyPaise = verifiedDonations
    .filter((d) => new Date(d.verified_at || d.created_at).getTime() >= startOfMonth)
    .reduce((s, d) => s + Number(d.amount_paise || 0), 0);
  const annualPaise = verifiedDonations
    .filter((d) => new Date(d.verified_at || d.created_at).getTime() >= startOfYear)
    .reduce((s, d) => s + Number(d.amount_paise || 0), 0);

  const normalizedDonations = allDonations.map((d) => {
    const donor = Array.isArray(d.donor) ? d.donor[0] : d.donor;
    const campaign = Array.isArray(d.campaign) ? d.campaign[0] : d.campaign;
    const receipt = Array.isArray(d.receipt) ? d.receipt[0] : d.receipt;
    return {
      id: d.id,
      receipt_reference: d.receipt_reference,
      amount_paise: Number(d.amount_paise),
      status: d.status,
      frequency: d.frequency,
      created_at: d.created_at,
      donor_name: donor?.full_name || "Donor",
      donor_email: donor?.email || "",
      campaign_title: campaign?.title || "General Fund",
      receipt_number: receipt?.receipt_number || null,
    };
  });

  const analytics = {
    totalVerifiedPaise,
    totalDonors: new Set(verifiedDonations.map((d) => d.donor_id)).size,
    todayPaise,
    monthlyPaise,
    annualPaise,
    averagePaise:
      verifiedDonations.length > 0
        ? Math.round(totalVerifiedPaise / verifiedDonations.length)
        : 0,
    recurringActiveCount: (recurring ?? []).filter((r) => r.status === "ACTIVE").length,
    successfulCount: verifiedDonations.length,
    pendingCount: allDonations.filter((d) => d.status === "PENDING").length,
    failedCount: allDonations.filter((d) => d.status === "FAILED").length,
    refundedCount: allDonations.filter((d) => d.status === "REFUNDED").length,
    gatewayFeesPaise: (payments ?? []).reduce(
      (s, p) => s + Number(p.gateway_fee_paise || 0) + Number(p.gateway_tax_paise || 0),
      0
    ),
    settledNetPaise: (settlements ?? []).reduce(
      (s, st) => s + Number(st.net_settled_paise || 0),
      0
    ),
    programExpenditurePaise: (expenses ?? [])
      .filter((e) => e.category === "PROGRAM" && e.status === "APPROVED")
      .reduce((s, e) => s + Number(e.amount_paise || 0), 0),
    chartData: (campaigns ?? []).slice(0, 6).map((c) => ({
      name: c.slug.slice(0, 16),
      amountInr: Math.round(Number(c.verified_raised_paise || 0) / 100),
    })),
    instagramAttributionCount: (attribution ?? []).filter(
      (a) => a.utm_source?.toLowerCase() === "instagram"
    ).length,
  };

  return (
    <AdminDashboardClient
      adminProfile={admin}
      analytics={analytics}
      campaigns={campaigns ?? []}
      causes={causes ?? []}
      donations={normalizedDonations}
      expenses={expenses ?? []}
      impactMetrics={impactMetrics ?? []}
      volunteerApps={volunteerApps ?? []}
      organization={
        org ?? {
          id: "",
          legal_name: "HopeBridge Foundation",
          display_name: "HopeBridge Foundation",
          registration_number: "",
          organization_type: "",
          pan_number: "",
          registered_address: "",
          authorized_representative: "",
          darpan_id: "",
          section_12a_number: "",
          section_80g_number: "",
          fcra_number: "",
          tax_deduction_enabled: false,
          foreign_donations_enabled: false,
          merchant_verified: false,
          compliance_verified: false,
        }
      }
    />
  );
}
