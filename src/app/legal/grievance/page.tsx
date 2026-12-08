import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Grievance Redressal",
  description: "Donor and beneficiary grievance redressal mechanism.",
};

export default function GrievancePage() {
  return (
    <div className="space-y-4">
      <LegalDocument
        title="Grievance Redressal Policy"
        sections={[
          {
            heading: "1. Designated Grievance Officer",
            body: [
              "Name: [GRIEVANCE OFFICER NAME — Configure before launch]",
              "Email: [GRIEVANCE EMAIL] | Address: [REGISTERED OFFICE ADDRESS]",
            ],
          },
          {
            heading: "2. Resolution Timeline",
            body: [
              "All donor, payment, privacy, or program grievances are acknowledged within 48 hours and investigated for formal resolution within 15 working days.",
            ],
          },
        ]}
      />
      <div className="mx-auto max-w-4xl px-4 pb-12 sm:px-6 lg:px-8">
        <Link
          href="/contact"
          className="inline-flex rounded-2xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900"
        >
          Submit a Formal Grievance Ticket
        </Link>
      </div>
    </div>
  );
}
