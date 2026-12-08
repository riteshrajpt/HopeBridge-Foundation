import type { Metadata } from "next";
import Link from "next/link";
import { getVerifiedImpactMetrics } from "@/lib/data/public-queries";
import { Badge, Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Verified Impact",
  description:
    "Audited program outcomes and verified impact metrics published by HopeBridge Foundation.",
};

export default async function ImpactPage() {
  const metrics = await getVerifiedImpactMetrics();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Badge variant="emerald">Audited Outcomes Only</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Our Verified Impact
        </h1>
        <p className="max-w-2xl text-sm text-gray-600 dark:text-gray-300">
          HopeBridge Foundation hides unconfigured metrics and never displays unverified or synthetic beneficiary numbers.
        </p>
      </div>

      {metrics.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((m) => (
            <Card key={m.id} className="bg-[#faf8f2] dark:bg-[#111f1a]">
              <CardContent className="p-6">
                <p className="text-3xl font-extrabold text-emerald-900 dark:text-emerald-200">
                  {m.value_number.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 font-bold">{m.label}</p>
                {m.description && (
                  <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                    {m.description}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-sm text-gray-600 dark:text-gray-300">
            No impact counters have been verified yet. Authorized administrators can update and verify audited metrics in the{" "}
            <Link href="/admin" className="font-bold text-emerald-800 underline dark:text-emerald-300">
              Admin Dashboard
            </Link>
            .
          </CardContent>
        </Card>
      )}
    </div>
  );
}
