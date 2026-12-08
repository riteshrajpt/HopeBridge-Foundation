"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  ShieldCheck,
  ArrowRight,
  HeartHandshake,
  FileCheck2,
  Landmark,
  Users,
  CalendarHeart,
  ChevronDown,
  Utensils,
  BookOpen,
  Stethoscope,
  Sparkles,
  Home,
  PawPrint,
  Trees,
  ShieldAlert,
} from "lucide-react";
import {
  PublicCampaign,
  PublicCause,
  PublicImpactMetric,
  PublicOrganization,
} from "@/lib/data/public-queries";
import { useApp } from "@/components/providers/app-providers";
import { RealtimeCampaignsGrid } from "@/components/campaigns/realtime-campaigns-grid";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { formatInrFromPaise } from "@/lib/utils";
import { useState } from "react";

const CAUSE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Utensils,
  BookOpen,
  Stethoscope,
  HeartHandshake,
  Sparkles,
  Home,
  PawPrint,
  Trees,
  ShieldAlert,
};

const FAQ_ITEMS = [
  {
    q: "How do I know my donation reaches the intended cause?",
    a: "Every verified donation is linked to a unique receipt reference and reconciled through Razorpay webhooks into our public ledger. Campaign budgets and approved disbursements are displayed on our Financial Transparency dashboard.",
  },
  {
    q: "Do I need an account to donate?",
    a: "No. Guest checkout is always open and takes less than 60 seconds via UPI, cards, or net banking. You can optionally sign in later using your email to manage receipts and monthly contributions.",
  },
  {
    q: "Are Section 80G tax receipts issued?",
    a: "Section 80G tax-deduction certificates are generated ONLY after the organization configures and verifies an active 80G approval. Until then, verified payment acknowledgment receipts are issued.",
  },
  {
    q: "Can international donors contribute?",
    a: "Foreign-source contributions remain disabled by default until verified FCRA registration and designated FCRA banking arrangements are active.",
  },
];

export function HomePageClient({
  organization,
  causes,
  campaigns,
  impactMetrics,
  financialSummary,
}: {
  organization: PublicOrganization;
  causes: PublicCause[];
  campaigns: PublicCampaign[];
  impactMetrics: PublicImpactMetric[];
  financialSummary: {
    totalDonationsPaise: number;
    programExpensesPaise: number;
    verifiedDonorsCount: number;
    completedProjectsCount: number;
  };
}) {
  const { t, language } = useApp();
  const prefersReduced = useReducedMotion();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="overflow-x-hidden">
      {/* 1. Editorial Photographic / Illustrative Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#04392b] via-[#065f46] to-[#047857] text-white">
        <div className="absolute inset-0 opacity-30">
          <Image
            src="/images/hero-community.svg"
            alt="Illustrative community support artwork for HopeBridge Foundation"
            fill
            priority
            className="object-cover"
          />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6 lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur-md">
              <ShieldCheck className="h-4 w-4" />
              {t.hero.badge}
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {t.hero.headline}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
              {t.hero.subheadline}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/donate"
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-7 py-3.5 text-base font-extrabold text-emerald-950 shadow-lg transition hover:bg-amber-300"
              >
                {t.hero.donateCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/causes"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                {t.hero.exploreCta}
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80">
                  Verified Raised
                </p>
                <p className="mt-1 text-lg font-extrabold text-amber-300">
                  {formatInrFromPaise(financialSummary.totalDonationsPaise)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80">
                  Verified Donors
                </p>
                <p className="mt-1 text-lg font-extrabold text-white">
                  {financialSummary.verifiedDonorsCount}
                </p>
              </div>
              <div className="col-span-2 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md sm:col-span-1">
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80">
                  Entity Status
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-50">
                  {organization.compliance_verified
                    ? "Verified Nonprofit"
                    : "Compliance Setup Pending"}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-white/20 bg-white/95 p-6 text-gray-900 shadow-2xl backdrop-blur-xl dark:bg-[#111f1a]/95 dark:text-gray-100">
              <Badge variant="gold">Quick Verified Giving • INR</Badge>
              <h2 className="mt-3 text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
                Direct UPI &amp; Card Support
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                Choose a preset amount to jump directly to secure Razorpay checkout with instant PDF acknowledgment.
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[250, 500, 1000, 2500, 5000, 100].map((amt) => (
                  <Link
                    key={amt}
                    href={`/donate?amount=${amt}`}
                    className="flex h-11 items-center justify-center rounded-xl border border-emerald-900/15 bg-[#faf8f2] text-sm font-bold text-emerald-900 transition hover:border-emerald-700 hover:bg-emerald-50 dark:border-emerald-100/15 dark:bg-[#0b1411] dark:text-emerald-200"
                  >
                    ₹{amt.toLocaleString("en-IN")}
                  </Link>
                ))}
              </div>

              <div className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-xs text-gray-600 dark:border-emerald-900/40 dark:text-gray-300">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  <span>100% reconciled with Razorpay payment IDs</span>
                </div>
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-emerald-700" />
                  <span>Settles directly to organization bank account</span>
                </div>
              </div>

              <Link
                href="/donate"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-900"
              >
                Start Your Donation
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Verified Campaigns (Realtime Updated) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="emerald">Active &amp; Verified</Badge>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl dark:text-emerald-50">
              {t.sections.causesTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-300">
              {t.sections.causesSubtitle}
            </p>
          </div>
          <Link
            href="/causes"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:underline dark:text-emerald-300"
          >
            View all causes
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <RealtimeCampaignsGrid initialCampaigns={campaigns} />
      </section>

      {/* 3. Configurable Causes Directory */}
      <section className="bg-[#faf8f2] py-16 dark:bg-[#0e1915]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <Badge variant="gold">9 Configurable Focus Areas</Badge>
            <h2 className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-emerald-50">
              Grassroots Causes We Support
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              All focus areas are configurable by authorized administrators and backed by verifiable project budgets.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {causes.map((cause) => {
              const Icon = CAUSE_ICONS[cause.icon_name] || HeartHandshake;
              return (
                <Link
                  key={cause.id}
                  href={`/causes?category=${encodeURIComponent(cause.slug)}`}
                  className="group rounded-2xl border border-emerald-950/10 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-700/40 hover:shadow-md dark:border-emerald-100/10 dark:bg-[#111f1a]"
                >
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 transition group-hover:bg-emerald-800 group-hover:text-white dark:bg-emerald-900/50 dark:text-emerald-200">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-bold text-gray-900 dark:text-gray-100">
                        {language === "hi" && cause.title_hi ? cause.title_hi : cause.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                        {language === "hi" && cause.description_hi
                          ? cause.description_hi
                          : cause.description}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Verified Impact Section (Strictly hides unconfigured metrics) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-emerald-950/10 bg-gradient-to-br from-emerald-900 to-emerald-800 p-8 text-white sm:p-12">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <Badge variant="gold">Verified Field Logs Only</Badge>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                {t.sections.impactTitle}
              </h2>
              <p className="mt-2 text-sm text-emerald-100">
                {t.sections.impactSubtitle}
              </p>
            </div>
            <Link
              href="/transparency"
              className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-emerald-900 hover:bg-emerald-50"
            >
              View Financial Ledger
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {impactMetrics.length > 0 ? (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {impactMetrics.map((metric) => (
                <div
                  key={metric.id}
                  className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md"
                >
                  <p className="text-3xl font-extrabold text-amber-300">
                    {metric.value_number.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {language === "hi" && metric.label_hi ? metric.label_hi : metric.label}
                  </p>
                  {metric.description && (
                    <p className="mt-1 text-xs text-emerald-100/80">
                      {metric.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-white/15 bg-white/10 p-6 text-sm text-emerald-50">
              Impact metrics are currently awaiting verified field-audit entry in the Admin Dashboard. We never display placeholder or invented beneficiary counts.
            </div>
          )}
        </div>
      </section>

      {/* 5. How Your Donation Helps & Monthly Giving Circle */}
      <section className="bg-[#fefbf3] py-16 dark:bg-[#0e1915]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Card className="p-8">
            <Badge variant="emerald">{t.sections.howTitle}</Badge>
            <h3 className="mt-3 text-2xl font-extrabold text-emerald-950 dark:text-emerald-50">
              End-to-End Auditable Flow
            </h3>
            <ol className="mt-6 space-y-4 text-sm">
              {[
                {
                  step: "01",
                  title: "Verified Campaign Selection",
                  desc: "Choose a verified campaign or General Fund with transparent budget line items.",
                },
                {
                  step: "02",
                  title: "HMAC-Secured Razorpay Checkout",
                  desc: "Donate in INR via UPI, debit/credit card, or net banking with zero hidden markups.",
                },
                {
                  step: "03",
                  title: "Webhook Reconciliation & Instant Receipt",
                  desc: "Campaign progress updates only after server-to-server Razorpay confirmation.",
                },
                {
                  step: "04",
                  title: "Approved Disbursement & Public Reports",
                  desc: "Expenses require multi-step approval and appear in public financial disclosures.",
                },
              ].map((item) => (
                <li key={item.step} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-xs font-extrabold text-amber-300">
                    {item.step}
                  </span>
                  <div>
                    <p className="font-bold text-gray-900 dark:text-gray-100">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card className="flex flex-col justify-between bg-gradient-to-br from-[#064e3b] to-[#065f46] p-8 text-white">
            <div className="space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-emerald-950">
                <CalendarHeart className="h-6 w-6" />
              </div>
              <h3 className="text-2xl font-extrabold">
                {t.sections.monthlyTitle}
              </h3>
              <p className="text-sm leading-relaxed text-emerald-100">
                Predictable monthly support helps grassroots kitchens, clinics, and community classrooms plan inventory responsibly without seasonal shortfalls. Cancel or pause anytime from your Donor Dashboard.
              </p>
              <ul className="space-y-2 text-xs text-emerald-100">
                <li>• Start from ₹100 / month via Razorpay Subscriptions</li>
                <li>• Cancel anytime with one click in Donor Portal</li>
                <li>• Quarterly progress updates delivered to your inbox</li>
              </ul>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/monthly-giving"
                className="rounded-2xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-emerald-950 hover:bg-amber-300"
              >
                Explore Monthly Giving
              </Link>
              <Link
                href="/volunteer"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                <Users className="h-4 w-4" />
                Volunteer With Us
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* 6. FAQ Preview */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <Badge variant="emerald">Donor Trust &amp; Compliance</Badge>
          <h2 className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-emerald-50">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between p-5 text-left font-bold text-gray-900 dark:text-gray-100"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-emerald-700 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <CardContent className="border-t border-gray-100 pt-3 text-sm leading-relaxed text-gray-600 dark:border-emerald-900/40 dark:text-gray-300">
                    {item.a}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
