"use client";

import Link from "next/link";
import Image from "next/image";
import { MapPin, Users, ShieldCheck, ArrowRight } from "lucide-react";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { AnimatedProgress } from "@/components/ui/progress";
import { PublicCampaign } from "@/lib/data/public-queries";
import {
  calculateProgressPercent,
  formatInrFromPaise,
} from "@/lib/utils";
import { useApp } from "@/components/providers/app-providers";

export function CampaignCard({ campaign }: { campaign: PublicCampaign }) {
  const { language } = useApp();
  const progress = calculateProgressPercent(
    campaign.verified_raised_paise,
    campaign.goal_amount_paise
  );

  const displayTitle =
    language === "hi" && campaign.title_hi ? campaign.title_hi : campaign.title;

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#fefbf3] dark:bg-[#162822]">
        <Image
          src={campaign.cover_image_url || "/images/cause-food.svg"}
          alt={displayTitle}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {campaign.verification_status === "VERIFIED" && (
            <Badge variant="emerald" className="shadow-sm backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified
            </Badge>
          )}
          {campaign.is_demo_data && (
            <Badge variant="gold" className="shadow-sm">
              Sample Template
            </Badge>
          )}
        </div>
        {campaign.image_is_illustrative && (
          <span className="absolute bottom-2 right-2 rounded-lg bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            Illustrative Artwork
          </span>
        )}
      </div>

      <CardContent className="flex flex-1 flex-col justify-between p-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-emerald-800 dark:text-emerald-300">
              {campaign.cause?.title || "Verified Cause"}
            </span>
            {campaign.location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {campaign.location}
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-gray-900 dark:text-gray-50">
            <Link href={`/campaigns/${campaign.slug}`} className="hover:text-emerald-800">
              {displayTitle}
            </Link>
          </h3>

          <p className="line-clamp-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
            {campaign.summary}
          </p>
        </div>

        <div className="mt-5 space-y-3 border-t border-gray-100 pt-4 dark:border-emerald-900/40">
          <AnimatedProgress value={progress} />

          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                {formatInrFromPaise(campaign.verified_raised_paise)}
              </span>
              <span className="ml-1.5 text-xs text-gray-500 dark:text-gray-400">
                raised of {formatInrFromPaise(campaign.goal_amount_paise)}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-300">
              <Users className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              {campaign.verified_donor_count} donors
            </span>
          </div>

          <div className="flex gap-2 pt-1">
            <Link
              href={`/donate?campaign=${encodeURIComponent(campaign.slug)}`}
              className="flex-1 rounded-xl bg-emerald-800 py-2.5 text-center text-sm font-bold text-white transition hover:bg-emerald-900"
            >
              Donate
            </Link>
            <Link
              href={`/campaigns/${campaign.slug}`}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-900/20 px-4 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50 dark:border-emerald-200/20 dark:text-emerald-200 dark:hover:bg-emerald-900/30"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
