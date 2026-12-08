import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  MapPin,
  Users,
  FileText,
  Lock,
  Share2,
  CheckCircle2,
} from "lucide-react";
import {
  getCampaignBySlug,
  getPublicOrganization,
} from "@/lib/data/public-queries";
import { getPaymentMode, isPaymentsEnabled, getAppUrl } from "@/lib/env";
import {
  calculateProgressPercent,
  formatInrFromPaise,
} from "@/lib/utils";
import { AnimatedProgress } from "@/components/ui/progress";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { DonationForm } from "@/components/donations/donation-form";
import { CampaignCard } from "@/components/campaigns/campaign-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCampaignBySlug(slug);
  if (!data) {
    return { title: "Campaign Not Found" };
  }

  return {
    title: data.campaign.title,
    description: data.campaign.summary,
    alternates: { canonical: `${getAppUrl()}/campaigns/${slug}` },
    openGraph: {
      title: data.campaign.title,
      description: data.campaign.summary,
      type: "article",
      images: [
        {
          url: data.campaign.cover_image_url || "/images/cause-food.svg",
          width: 800,
          height: 520,
        },
      ],
    },
  };
}

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, organization] = await Promise.all([
    getCampaignBySlug(slug),
    getPublicOrganization(),
  ]);

  if (!data) {
    notFound();
  }

  const { campaign, budgets, updates, documents, related } = data;
  const progress = calculateProgressPercent(
    campaign.verified_raised_paise,
    campaign.goal_amount_paise
  );
  const remainingPaise = Math.max(
    0,
    Number(campaign.goal_amount_paise) - Number(campaign.verified_raised_paise)
  );

  const shareUrl = `${getAppUrl()}/campaigns/${campaign.slug}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Support "${campaign.title}" on HopeBridge Foundation: ${shareUrl}`
  )}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-gray-500">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href="/causes" className="hover:underline">Our Causes</Link> /{" "}
        <span className="font-semibold text-emerald-900 dark:text-emerald-200">
          {campaign.title}
        </span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left Editorial Story & Verification Column */}
        <div className="space-y-8 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {campaign.verification_status === "VERIFIED" && (
                <Badge variant="emerald">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Campaign
                </Badge>
              )}
              {campaign.cause && <Badge variant="neutral">{campaign.cause.title}</Badge>}
              {campaign.is_demo_data && (
                <Badge variant="gold">Sample Campaign Template</Badge>
              )}
            </div>

            <h1 className="text-3xl font-extrabold leading-tight text-emerald-950 sm:text-4xl dark:text-emerald-50">
              {campaign.title}
            </h1>

            {campaign.subtitle && (
              <p className="text-base text-gray-600 dark:text-gray-300">
                {campaign.subtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
              {campaign.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-emerald-700" />
                  {campaign.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4 text-emerald-700" />
                {campaign.verified_donor_count} verified donors
              </span>
            </div>
          </div>

          {/* Cover Image */}
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-emerald-950/10 bg-[#fefbf3] dark:bg-[#162822]">
            <Image
              src={campaign.cover_image_url || "/images/cause-food.svg"}
              alt={campaign.title}
              fill
              priority
              className="object-cover"
            />
            {campaign.image_is_illustrative && (
              <span className="absolute bottom-3 left-3 rounded-xl bg-black/65 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                Illustrative artwork — Not a photograph of actual beneficiaries
              </span>
            )}
          </div>

          {/* Verified Funding Progress Card */}
          <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
            <CardContent className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-gray-500">Verified Raised</p>
                  <p className="text-2xl font-extrabold text-emerald-900 dark:text-emerald-200">
                    {formatInrFromPaise(campaign.verified_raised_paise)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Verified Goal</p>
                  <p className="text-2xl font-extrabold text-gray-900 dark:text-gray-100">
                    {formatInrFromPaise(campaign.goal_amount_paise)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Remaining Need</p>
                  <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                    {formatInrFromPaise(remainingPaise)}
                  </p>
                </div>
              </div>
              <AnimatedProgress value={progress} />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                <span className="font-semibold text-gray-600 dark:text-gray-300">
                  {progress}% funded • Updated exclusively via verified Razorpay transactions
                </span>
                <div className="flex gap-2">
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 font-semibold text-white hover:bg-emerald-800"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share on WhatsApp
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Purpose & Beneficiary Safeguard */}
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-emerald-950 dark:text-emerald-50">
              Verified Purpose &amp; Background
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {campaign.description}
            </p>

            {campaign.beneficiary_summary && (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-800/15 bg-emerald-50/60 p-4 text-xs dark:bg-emerald-950/30">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800 dark:text-emerald-300" />
                <div>
                  <p className="font-bold text-emerald-950 dark:text-emerald-100">
                    Beneficiary Privacy Safeguard
                  </p>
                  <p className="mt-0.5 text-gray-700 dark:text-gray-300">
                    {campaign.beneficiary_summary}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Budget Breakdown */}
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold text-emerald-950 dark:text-emerald-50">
              Campaign Budget Breakdown &amp; Expected Fund Use
            </h2>
            <div className="space-y-3">
              {budgets.map((item: { id: string; category: string; description: string; allocated_paise: number; utilized_paise: number }) => (
                <Card key={item.id}>
                  <CardContent className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-bold text-gray-900 dark:text-gray-100">
                        {item.category}
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-300">
                        {item.description}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                        {formatInrFromPaise(item.allocated_paise)}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Utilized: {formatInrFromPaise(item.utilized_paise)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Campaign Updates & Redacted Documents */}
          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
              <CardContent className="p-5">
                <h3 className="flex items-center gap-2 font-bold text-emerald-950 dark:text-emerald-50">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Field Updates
                </h3>
                {updates.length > 0 ? (
                  <ul className="mt-3 space-y-3 text-xs">
                    {updates.map((u: { id: string; title: string; body: string; published_at: string }) => (
                      <li key={u.id} className="border-b border-gray-100 pb-2 last:border-0">
                        <p className="font-semibold">{u.title}</p>
                        <p className="mt-0.5 text-gray-600 dark:text-gray-300">{u.body}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">
                    No field updates published yet. Updates appear once verified disbursements begin.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <h3 className="flex items-center gap-2 font-bold text-emerald-950 dark:text-emerald-50">
                  <FileText className="h-4 w-4 text-emerald-700" />
                  Redacted Supporting Documents
                </h3>
                {documents.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-xs">
                    {documents.map((doc: { id: string; title: string; document_type: string }) => (
                      <li key={doc.id} className="flex items-center justify-between">
                        <span>{doc.title}</span>
                        <Badge variant="neutral">{doc.document_type}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">
                    Redacted verification documents will be listed here once uploaded by authorized reviewers.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {campaign.status === "COMPLETED" && campaign.completion_report_summary && (
            <Card className="border-emerald-700/30 bg-emerald-50/50 dark:bg-emerald-950/30">
              <CardContent className="p-6">
                <Badge variant="emerald">Campaign Completion Report</Badge>
                <p className="mt-2 text-sm text-gray-800 dark:text-gray-200">
                  {campaign.completion_report_summary}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Sticky Donation Checkout Column */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <DonationForm
              campaigns={[campaign]}
              organization={organization}
              defaultCampaignSlug={campaign.slug}
              paymentsEnabled={isPaymentsEnabled()}
              paymentMode={getPaymentMode()}
            />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16 border-t border-gray-100 pt-12 dark:border-emerald-900/40">
          <h2 className="mb-6 text-2xl font-extrabold text-emerald-950 dark:text-emerald-50">
            Related Verified Campaigns
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {related.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
