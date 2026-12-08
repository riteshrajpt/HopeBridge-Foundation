import type { Metadata } from "next";
import { getPublicOrganization } from "@/lib/data/public-queries";
import { Badge, Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Mission and Vision",
  description: "Mission, vision, and ethical fundraising charter of HopeBridge Foundation.",
};

export default async function MissionPage() {
  const org = await getPublicOrganization();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <Badge variant="emerald">Our Purpose</Badge>
      <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
        Mission &amp; Vision
      </h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
          <CardContent className="space-y-3 p-6">
            <h2 className="text-xl font-extrabold text-emerald-900 dark:text-emerald-200">
              Our Mission
            </h2>
            <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {org.mission}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
          <CardContent className="space-y-3 p-6">
            <h2 className="text-xl font-extrabold text-emerald-900 dark:text-emerald-200">
              Our Vision
            </h2>
            <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {org.vision}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
