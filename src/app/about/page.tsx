import type { Metadata } from "next";
import Link from "next/link";
import { getPublicOrganization } from "@/lib/data/public-queries";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, HeartHandshake, Eye } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about HopeBridge Foundation, our accountability principles, and our transparent charitable fundraising architecture.",
};

export default async function AboutPage() {
  const org = await getPublicOrganization();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3">
        <Badge variant="emerald">About HopeBridge Foundation</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Trustworthy Grassroots Giving Across India
        </h1>
        <p className="text-base leading-relaxed text-gray-600 dark:text-gray-300">
          {org.mission}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
          <CardContent className="space-y-2 p-6">
            <ShieldCheck className="h-6 w-6 text-emerald-700" />
            <h2 className="font-bold text-lg">Verified Campaigns Only</h2>
            <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
              Every campaign passes an internal verification workflow and displays budget line items before accepting contributions.
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
          <CardContent className="space-y-2 p-6">
            <Eye className="h-6 w-6 text-emerald-700" />
            <h2 className="font-bold text-lg">Zero Fabricated Claims</h2>
            <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
              All raised amounts and donor counts are calculated strictly from verified Razorpay transactions—never inflated or simulated.
            </p>
          </CardContent>
        </Card>
        <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
          <CardContent className="space-y-2 p-6">
            <HeartHandshake className="h-6 w-6 text-emerald-700" />
            <h2 className="font-bold text-lg">Beneficiary Dignity</h2>
            <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
              Consent records and redaction safeguards protect children and medical beneficiaries across all public pages and ad networks.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-3 p-6 text-sm">
          <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
            Registered Organization Summary
          </h2>
          <p><strong>Legal Name:</strong> {org.legal_name}</p>
          <p><strong>Type:</strong> {org.organization_type || "Configure in Admin Dashboard"}</p>
          <p><strong>Registered Office:</strong> {org.registered_address || "Pending configuration"}</p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link href="/transparency" className="font-bold text-emerald-800 underline dark:text-emerald-300">
              View Public Financial Ledger
            </Link>
            <Link href="/mission" className="font-bold text-emerald-800 underline dark:text-emerald-300">
              Mission &amp; Vision
            </Link>
            <Link href="/team" className="font-bold text-emerald-800 underline dark:text-emerald-300">
              Governance &amp; Team
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
