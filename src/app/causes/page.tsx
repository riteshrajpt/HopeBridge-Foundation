import type { Metadata } from "next";
import Link from "next/link";
import { getPublicCampaigns, getPublicCauses } from "@/lib/data/public-queries";
import { RealtimeCampaignsGrid } from "@/components/campaigns/realtime-campaigns-grid";
import { Badge } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Causes & Verified Campaigns",
  description:
    "Explore verified charitable campaigns across food relief, child education, medical care, elder support, women empowerment, and emergency aid.",
};

export default async function CausesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const [causes, campaigns] = await Promise.all([
    getPublicCauses(),
    getPublicCampaigns({ causeSlug: category }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10 space-y-4">
        <Badge variant="emerald">Verified Fundraising Directory</Badge>
        <h1 className="text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Our Causes &amp; Active Campaigns
        </h1>
        <p className="max-w-2xl text-sm text-gray-600 dark:text-gray-300">
          Filter by cause area. Every fundraising total is calculated exclusively from verified Razorpay payments.
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          <Link
            href="/causes"
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              !category
                ? "bg-emerald-800 text-white"
                : "border border-gray-200 bg-white text-gray-700 hover:bg-emerald-50 dark:border-emerald-800/50 dark:bg-[#111f1a] dark:text-gray-200"
            }`}
          >
            All Causes
          </Link>
          {causes.map((cause) => (
            <Link
              key={cause.id}
              href={`/causes?category=${encodeURIComponent(cause.slug)}`}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                category === cause.slug
                  ? "bg-emerald-800 text-white"
                  : "border border-gray-200 bg-white text-gray-700 hover:bg-emerald-50 dark:border-emerald-800/50 dark:bg-[#111f1a] dark:text-gray-200"
              }`}
            >
              {cause.title}
            </Link>
          ))}
        </div>
      </div>

      {campaigns.length > 0 ? (
        <RealtimeCampaignsGrid initialCampaigns={campaigns} />
      ) : (
        <div className="rounded-3xl border border-dashed border-emerald-900/20 p-12 text-center">
          <p className="font-semibold text-gray-800 dark:text-gray-200">
            No active campaigns are published under this cause yet.
          </p>
          <Link
            href="/causes"
            className="mt-4 inline-block text-sm font-bold text-emerald-800 underline dark:text-emerald-300"
          >
            View all verified campaigns
          </Link>
        </div>
      )}
    </div>
  );
}
