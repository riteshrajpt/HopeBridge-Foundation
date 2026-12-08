import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Draft Privacy Policy for HopeBridge Foundation donor data protection.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalDocument
      title="Privacy Policy"
      sections={[
        {
          heading: "1. Data Controller",
          body: [
            "This Privacy Policy governs personal data collected by [LEGAL ENTITY NAME, currently HopeBridge Foundation], registered at [REGISTERED OFFICE ADDRESS, INDIA], under applicable Indian data protection law including the Digital Personal Data Protection Act, 2023 (DPDPA).",
          ],
        },
        {
          heading: "2. Information We Collect",
          body: [
            "We collect only information strictly necessary to process charitable donations, issue verified receipts, satisfy Indian regulatory compliance (such as PAN when legally required), and coordinate volunteer applications.",
            "We NEVER store card numbers, CVV codes, UPI PINs, or net banking credentials. All payment processing occurs via Razorpay's PCI-DSS compliant checkout.",
          ],
        },
        {
          heading: "3. Beneficiary & Advertising Data Safeguards",
          body: [
            "We never transmit donor PAN numbers, sensitive medical information, or beneficiary personal details to Meta, Google, or any advertising platform. Analytics events fire only with your explicit cookie consent.",
          ],
        },
        {
          heading: "4. Data Retention & Deletion Rights",
          body: [
            "Authenticated donors may request account deletion from the Donor Dashboard or by contacting [PRIVACY EMAIL]. Statutory financial transaction records are retained solely for legally mandated audit periods.",
          ],
        },
      ]}
    />
  );
}
