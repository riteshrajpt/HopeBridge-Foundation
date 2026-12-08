import type { Metadata } from "next";
import Link from "next/link";
import { getPublicOrganization } from "@/lib/data/public-queries";
import { Badge, Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Governance & Team",
  description: "Leadership, trustees, and governance accountability at HopeBridge Foundation.",
};

export default async function TeamPage() {
  const org = await getPublicOrganization();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Badge variant="emerald">Governance &amp; Stewardship</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Organization Leadership &amp; Governance
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          We publish only verified trustee, officer, and authorized signatory records. Unverified team profiles are never fabricated.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 p-6 text-sm">
          <h2 className="text-lg font-extrabold">Authorized Representative</h2>
          <p>
            <strong>Primary Signatory:</strong>{" "}
            {org.authorized_representative ||
              "[Configure Authorized Trustee / Director in Admin Dashboard]"}
          </p>
          <p>
            <strong>Legal Structure:</strong>{" "}
            {org.organization_type || "Trust / Society / Section 8 Company (Pending Configuration)"}
          </p>
          <p className="text-xs text-gray-500">
            Board trustees and compliance auditors approve expenses via role-based access control and immutable audit logs.{" "}
            <Link href="/transparency" className="font-semibold text-emerald-800 underline dark:text-emerald-300">
              Inspect Financial Governance
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
