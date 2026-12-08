import type { Metadata } from "next";
import {
  getPublicCampaigns,
  getPublicOrganization,
} from "@/lib/data/public-queries";
import { getPaymentMode, isPaymentsEnabled } from "@/lib/env";
import { DonationForm } from "@/components/donations/donation-form";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, FileCheck2, Landmark } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donate Now",
  description:
    "Make a verified, secure donation in INR via UPI, cards, or net banking through Razorpay.",
};

export default async function DonatePage({
  searchParams,
}: {
  searchParams: Promise<{ campaign?: string }>;
}) {
  const { campaign } = await searchParams;
  const [campaigns, organization] = await Promise.all([
    getPublicCampaigns(),
    getPublicOrganization(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2 text-center">
        <Badge variant="emerald">Fast Mobile-First Razorpay Checkout</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Support a Verified Cause Today
        </h1>
        <p className="mx-auto max-w-2xl text-sm text-gray-600 dark:text-gray-300">
          No account required. Every contribution is verified server-side and generates an official downloadable PDF receipt.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DonationForm
            campaigns={campaigns}
            organization={organization}
            defaultCampaignSlug={campaign}
            paymentsEnabled={isPaymentsEnabled()}
            paymentMode={getPaymentMode()}
          />
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
            <CardContent className="space-y-4 p-6 text-sm">
              <h2 className="text-lg font-extrabold text-emerald-950 dark:text-emerald-50">
                Our Donor Safeguards
              </h2>
              <div className="flex gap-3">
                <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-700" />
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                  Zero fake countdowns, zero pre-checked marketing consent, and zero automatic tip/amount inflation.
                </p>
              </div>
              <div className="flex gap-3">
                <FileCheck2 className="h-5 w-5 shrink-0 text-emerald-700" />
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                  Campaign totals increment only after HMAC SHA-256 signature and Razorpay payment capture verification.
                </p>
              </div>
              <div className="flex gap-3">
                <Landmark className="h-5 w-5 shrink-0 text-emerald-700" />
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                  All donations settle directly through the approved merchant account into HopeBridge Foundation&apos;s verified bank account.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
