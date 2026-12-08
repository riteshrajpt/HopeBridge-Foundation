import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Download, Share2, ArrowRight } from "lucide-react";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { formatInrFromPaise } from "@/lib/utils";
import { getAppUrl } from "@/lib/env";
import { Card, CardContent, Badge } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donation Verified — Thank You",
  robots: { index: false, follow: false },
};

export default async function DonateSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    donationId?: string;
    receiptNumber?: string;
    token?: string;
    subscriptionId?: string;
  }>;
}) {
  const { donationId, receiptNumber, token, subscriptionId } = await searchParams;
  const supabaseAdmin = createSupabaseAdminClient();

  let donationData: {
    donorName: string;
    amountPaise: number;
    campaignTitle: string;
    campaignSlug: string | null;
    receiptReference: string;
    verifiedAt: string;
    status: string;
    receiptNo: string | null;
    taxEligible: boolean;
  } | null = null;

  if (supabaseAdmin && donationId) {
    const { data } = await supabaseAdmin
      .from("donations")
      .select(
        "receipt_reference, amount_paise, status, verified_at, created_at, is_anonymous_public, donor:donors(full_name), campaign:campaigns(title, slug), receipt:receipts(receipt_number, tax_deduction_eligible)"
      )
      .eq("id", donationId)
      .maybeSingle();

    if (data) {
      const donor = Array.isArray(data.donor) ? data.donor[0] : data.donor;
      const campaign = Array.isArray(data.campaign) ? data.campaign[0] : data.campaign;
      const receipt = Array.isArray(data.receipt) ? data.receipt[0] : data.receipt;

      donationData = {
        donorName: donor?.full_name || "Generous Supporter",
        amountPaise: Number(data.amount_paise),
        campaignTitle: campaign?.title || "General Organization Fund",
        campaignSlug: campaign?.slug || null,
        receiptReference: data.receipt_reference,
        verifiedAt: data.verified_at || data.created_at,
        status: data.status,
        receiptNo: receiptNumber || receipt?.receipt_number || null,
        taxEligible: Boolean(receipt?.tax_deduction_eligible),
      };
    }
  }

  const downloadHref =
    donationData?.receiptNo && token
      ? `/api/donations/receipt?receiptNumber=${encodeURIComponent(
          donationData.receiptNo
        )}&token=${encodeURIComponent(token)}`
      : null;

  const shareHref = `https://wa.me/?text=${encodeURIComponent(
    `I just supported ${donationData?.campaignTitle || "HopeBridge Foundation"}! Explore verified causes at ${getAppUrl()}`
  )}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Card className="overflow-hidden shadow-xl">
        <div className="bg-gradient-to-br from-emerald-900 to-emerald-700 p-8 text-center text-white">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400 text-emerald-950 shadow-lg">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-4 text-3xl font-extrabold">
            Thank You{donationData ? `, ${donationData.donorName}` : ""}!
          </h1>
          <p className="mt-2 text-sm text-emerald-100">
            {subscriptionId
              ? `Your monthly giving subscription (${subscriptionId}) has been initiated.`
              : "Your charitable contribution has been verified and recorded."}
          </p>
        </div>

        <CardContent className="space-y-6 p-6 sm:p-8">
          {donationData ? (
            <div className="space-y-3 rounded-2xl bg-[#faf8f2] p-5 text-sm dark:bg-[#0d1915]">
              <div className="flex justify-between">
                <span className="text-gray-500">Confirmed Status</span>
                <Badge variant="emerald">{donationData.status}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Donated Amount</span>
                <span className="font-extrabold text-emerald-900 dark:text-emerald-200">
                  {formatInrFromPaise(donationData.amountPaise)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500">Campaign Supported</span>
                <span className="text-right font-semibold">
                  {donationData.campaignTitle}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Reference Number</span>
                <span className="font-mono font-semibold">
                  {donationData.receiptReference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Payment Date</span>
                <span>
                  {new Date(donationData.verifiedAt).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Your transaction confirmation has been received. A receipt email will be sent once final webhook reconciliation finishes.
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            {downloadHref && (
              <a
                href={downloadHref}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900"
              >
                <Download className="h-4 w-4" />
                Download PDF Receipt
              </a>
            )}
            <a
              href={shareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-emerald-800/25 px-5 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50 dark:text-emerald-200"
            >
              <Share2 className="h-4 w-4" />
              Share on WhatsApp
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs dark:border-emerald-900/40">
            {donationData?.campaignSlug ? (
              <Link
                href={`/campaigns/${donationData.campaignSlug}`}
                className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline dark:text-emerald-300"
              >
                Follow future campaign updates
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <Link
                href="/transparency"
                className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:underline dark:text-emerald-300"
              >
                View Public Financial Ledger
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link href="/donor" className="font-semibold text-gray-600 underline dark:text-gray-300">
              Open Donor Portal
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
