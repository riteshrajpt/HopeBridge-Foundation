import type { Metadata } from "next";
import Link from "next/link";
import {
  getPublicFinancialSummary,
  getPublicOrganization,
} from "@/lib/data/public-queries";
import { formatInrFromPaise } from "@/lib/utils";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, FileText, Building2, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Financial Transparency & Public Ledger",
  description:
    "View verified donations received, charitable program expenditure, administrative costs, registration status, and audited financial reports.",
};

export default async function TransparencyPage() {
  const [organization, summary] = await Promise.all([
    getPublicOrganization(),
    getPublicFinancialSummary(),
  ]);

  const cards = [
    {
      label: "Total Verified Funds Raised",
      value: formatInrFromPaise(summary.totalDonationsPaise),
      note: `Across ${summary.verifiedDonorsCount} verified donors`,
    },
    {
      label: "Allocated to Charitable Programs",
      value: formatInrFromPaise(summary.programExpensesPaise),
      note: "Approved direct program disbursements",
    },
    {
      label: "Administrative & Operating Expenses",
      value: formatInrFromPaise(
        summary.adminExpensesPaise + summary.operatingExpensesPaise
      ),
      note: "Audited office & compliance costs",
    },
    {
      label: "Fundraising & Advertising Expenditure",
      value: formatInrFromPaise(summary.marketingExpensesPaise),
      note: "Campaign outreach & Meta/Google ads",
    },
    {
      label: "Approved Staffing Expenses",
      value: formatInrFromPaise(summary.salaryExpensesPaise),
      note: "Board-approved field & program staff",
    },
    {
      label: "Payment Gateway Fees",
      value: formatInrFromPaise(summary.totalGatewayFeesPaise),
      note: "Razorpay deductions & GST",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-3">
        <Badge variant="emerald">
          <ShieldCheck className="h-3.5 w-3.5" />
          Radical Public Accountability
        </Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Public Financial Transparency Dashboard
        </h1>
        <p className="max-w-3xl text-sm text-gray-600 dark:text-gray-300">
          Every figure below is computed directly from verified Razorpay payment records and approved expense entries. Confidential donor PII is never exposed publicly.
        </p>
        <p className="text-xs text-gray-500">
          Last ledger update:{" "}
          {summary.lastUpdated
            ? new Date(summary.lastUpdated).toLocaleString("en-IN")
            : "Awaiting initial database connection"}
        </p>
      </div>

      {/* Live Ledger Summary Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item) => (
          <Card key={item.label} className="bg-[#faf8f2] dark:bg-[#111f1a]">
            <CardContent className="p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                {item.label}
              </p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-900 dark:text-emerald-200">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                {item.note}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Registration, Governance & Compliance Status */}
      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-700" />
              <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
                Legal Entity &amp; Verified Registrations
              </h2>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4 border-b border-gray-100 pb-2 dark:border-emerald-900/40">
                <dt className="text-gray-500">Legal Name</dt>
                <dd className="text-right font-semibold">{organization.legal_name}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-gray-100 pb-2 dark:border-emerald-900/40">
                <dt className="text-gray-500">Registration No.</dt>
                <dd className="text-right font-mono">
                  {organization.registration_number || "Not yet configured"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-gray-100 pb-2 dark:border-emerald-900/40">
                <dt className="text-gray-500">NGO Darpan ID</dt>
                <dd className="text-right font-mono">
                  {organization.darpan_id || "Pending verification"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-gray-100 pb-2 dark:border-emerald-900/40">
                <dt className="text-gray-500">Section 12A / 80G</dt>
                <dd className="text-right font-mono">
                  {organization.tax_deduction_enabled && organization.section_80g_number
                    ? `${organization.section_80g_number} (Verified)`
                    : "Not active / unverified"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">FCRA Status</dt>
                <dd className="text-right font-mono">
                  {organization.foreign_donations_enabled && organization.fcra_number
                    ? `${organization.fcra_number} (Active)`
                    : "Foreign contributions disabled"}
                </dd>
              </div>
            </dl>

            {!organization.compliance_verified && (
              <div className="flex items-start gap-2 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Registration badges and 80G tax-deduction claims remain hidden until verified documents are uploaded and approved by administrators.
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-700" />
              <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
                Annual &amp; Audited Reports
              </h2>
            </div>

            {summary.reports.length > 0 ? (
              <ul className="space-y-3 text-sm">
                {summary.reports.map((rep: { id: string; title: string; fiscal_year: string; period_label: string }) => (
                  <li
                    key={rep.id}
                    className="flex items-center justify-between rounded-xl border border-gray-100 p-3 dark:border-emerald-900/40"
                  >
                    <div>
                      <p className="font-bold">{rep.title}</p>
                      <p className="text-xs text-gray-500">
                        FY {rep.fiscal_year} • {rep.period_label}
                      </p>
                    </div>
                    <Badge variant="emerald">Published</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Annual audited statements will be published here after the close of the first audited financial period.
              </p>
            )}

            <div className="border-t border-gray-100 pt-4 text-xs text-gray-600 dark:border-emerald-900/40 dark:text-gray-300">
              <p className="font-bold text-gray-900 dark:text-gray-100">
                Donor Grievance &amp; Governance Contact
              </p>
              <p className="mt-1">
                Completed Projects: <strong>{summary.completedProjectsCount}</strong> •{" "}
                <Link href="/legal/grievance" className="font-semibold text-emerald-800 underline dark:text-emerald-300">
                  File a Grievance or Audit Query
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
