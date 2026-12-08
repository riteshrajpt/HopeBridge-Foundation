import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Draft Terms and Conditions for HopeBridge Foundation.",
};

export default function TermsPage() {
  return (
    <LegalDocument
      title="Terms and Conditions"
      sections={[
        {
          heading: "1. Acceptance of Terms",
          body: [
            "By accessing this website operated by [LEGAL ENTITY NAME, temporarily HopeBridge Foundation], you agree to these Terms and Conditions governed by the laws of India, with exclusive jurisdiction in [CITY, STATE] courts.",
          ],
        },
        {
          heading: "2. Charitable Contributions & Eligibility",
          body: [
            "Domestic donations in Indian Rupees (INR) are accepted from eligible Indian sources. Foreign contributions remain strictly disabled unless valid FCRA registration and designated FCRA banking arrangements are active and verified.",
          ],
        },
        {
          heading: "3. Campaign Verification & Tax Receipts",
          body: [
            "Section 80G tax-deduction receipts are issued only when [LEGAL ENTITY NAME] holds a valid, active 80G approval. Otherwise, verified payment acknowledgment receipts are provided.",
          ],
        },
      ]}
    />
  );
}
