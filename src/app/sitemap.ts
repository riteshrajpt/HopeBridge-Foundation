import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/env";
import { getPublicCampaigns } from "@/lib/data/public-queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl();
  const staticPaths = [
    "",
    "/about",
    "/mission",
    "/team",
    "/causes",
    "/donate",
    "/monthly-giving",
    "/impact",
    "/transparency",
    "/reports",
    "/volunteer",
    "/contact",
    "/faq",
    "/legal/privacy",
    "/legal/terms",
    "/legal/refund-policy",
    "/legal/fund-utilization",
    "/legal/grievance",
    "/legal/cookies",
  ];

  const campaigns = await getPublicCampaigns();

  return [
    ...staticPaths.map((p) => ({
      url: `${baseUrl}${p}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: p === "" || p === "/donate" ? 1 : 0.8,
    })),
    ...campaigns.map((c) => ({
      url: `${baseUrl}/campaigns/${c.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
  ];
}
