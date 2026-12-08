import type { Metadata } from "next";
import { getPublicFinancialSummary } from "@/lib/data/public-queries";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { formatInrFromPaise } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Annual & Financial Reports",
  description: "Published annual reports and audited financial statements of HopeBridge Foundation.",
};

export default async function ReportsPage() {
  const summary = await getPublicFinancialSummary();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Badge variant="emerald">Audited Disclosures</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Annual Reports &amp; Audited Statements
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Official monthly, quarterly, and annual reports published for donor and public inspection.
        </p>
      </div>

      {summary.reports.length > 0 ? (
        <div className="space-y-4">
          {summary.reports.map(
            (r: {
              id: string;
              title: string;
              fiscal_year: string;
              period_label: string;
              total_donations_paise: number;
              total_program_paise: number;
            }) => (
              <Card key={r.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
                  <div>
                    <Badge variant="emerald">FY {r.fiscal_year}</Badge>
                    <h2 className="mt-2 text-lg font-bold">{r.title}</h2>
                    <p className="text-xs text-gray-500">{r.period_label}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p>Donations: <strong>{formatInrFromPaise(r.total_donations_paise)}</strong></p>
                    <p>Program Spend: <strong>{formatInrFromPaise(r.total_program_paise)}</strong></p>
                  </div>
                </CardContent>
              </Card>
            )
          )}
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-sm text-gray-600 dark:text-gray-300">
            No annual reports are published yet. Live financial summaries remain available on the{" "}
            <a href="/transparency" className="font-bold text-emerald-800 underline dark:text-emerald-300">
              Financial Transparency Dashboard
            </a>
            .
          </CardContent>
        </Card>
      )}
    </div>
  );
}
