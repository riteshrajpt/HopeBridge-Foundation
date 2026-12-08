import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { DonorDashboardClient } from "@/components/donor/donor-dashboard-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donor Dashboard",
  robots: { index: false, follow: false },
};

export default async function DonorPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/auth/login?next=/donor");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?next=/donor");
  }

  const client = createSupabaseAdminClient() ?? supabase;

  const [{ data: profile }, { data: donations }, { data: recurring }] =
    await Promise.all([
      client.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      client
        .from("donations")
        .select(
          "id, receipt_reference, amount_paise, status, frequency, created_at, campaign:campaigns(title), receipt:receipts(receipt_number)"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      client
        .from("recurring_donations")
        .select("id, razorpay_subscription_id, amount_paise, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

  const normalizedDonations = (donations ?? []).map((d) => ({
    ...d,
    campaign: Array.isArray(d.campaign) ? d.campaign[0] : d.campaign,
    receipt: Array.isArray(d.receipt) ? d.receipt[0] : d.receipt,
  }));

  return (
    <DonorDashboardClient
      profile={
        profile ?? {
          id: user.id,
          email: user.email || "",
          full_name: null,
          phone: null,
          communication_opt_in: false,
          preferred_language: "en",
          deletion_requested_at: null,
        }
      }
      donations={normalizedDonations}
      recurring={recurring ?? []}
    />
  );
}
