import {
  getPublicCampaigns,
  getPublicCauses,
  getPublicFinancialSummary,
  getPublicOrganization,
  getVerifiedImpactMetrics,
} from "@/lib/data/public-queries";
import { HomePageClient } from "@/components/home/home-page-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [organization, causes, campaigns, impactMetrics, financialSummary] =
    await Promise.all([
      getPublicOrganization(),
      getPublicCauses(),
      getPublicCampaigns({ featuredOnly: true }),
      getVerifiedImpactMetrics(),
      getPublicFinancialSummary(),
    ]);

  return (
    <HomePageClient
      organization={organization}
      causes={causes}
      campaigns={campaigns}
      impactMetrics={impactMetrics}
      financialSummary={financialSummary}
    />
  );
}
