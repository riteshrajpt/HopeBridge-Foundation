"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PublicCampaign } from "@/lib/data/public-queries";
import { CampaignCard } from "@/components/campaigns/campaign-card";

export function RealtimeCampaignsGrid({
  initialCampaigns,
}: {
  initialCampaigns: PublicCampaign[];
}) {
  const [campaigns, setCampaigns] = useState<PublicCampaign[]>(initialCampaigns);

  useEffect(() => {
    setCampaigns(initialCampaigns);
  }, [initialCampaigns]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("public:campaigns-live")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "campaigns" },
        (payload) => {
          const updated = payload.new as Partial<PublicCampaign> & { id: string };
          setCampaigns((prev) =>
            prev.map((c) =>
              c.id === updated.id
                ? {
                    ...c,
                    verified_raised_paise:
                      updated.verified_raised_paise ?? c.verified_raised_paise,
                    verified_donor_count:
                      updated.verified_donor_count ?? c.verified_donor_count,
                    status: updated.status ?? c.status,
                  }
                : c
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {campaigns.map((campaign) => (
        <CampaignCard key={campaign.id} campaign={campaign} />
      ))}
    </div>
  );
}
