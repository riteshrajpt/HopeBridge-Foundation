import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Fund Utilization Policy",
  description: "Draft Fund Utilization and Fee Disclosure Policy.",
};

export default function FundUtilizationPage() {
  return (
    <LegalDocument
      title="Fund Utilization Policy"
      sections={[
        {
          heading: "1. Campaign-Restricted vs. Unrestricted Funds",
          body: [
            "Donations directed to a specific campaign are treated as campaign-restricted funds and allocated toward that campaign's published budget breakdown. Donations to the General Organization Fund support urgent program needs, operational compliance, and independent audits.",
          ],
        },
        {
          heading: "2. Payment Gateway & Administrative Costs",
          body: [
            "Standard Razorpay payment gateway charges and applicable GST are transparently tracked per transaction. [PERCENTAGE OR POLICY, e.g., 100% of net settled campaign funds go to program delivery unless explicitly disclosed].",
          ],
        },
        {
          heading: "3. Reallocation in Case of Surplus or Force Majeure",
          body: [
            "If a verified campaign exceeds its goal or cannot proceed due to external circumstances, unutilized restricted funds are reallocated to the closest aligned charitable program with public disclosure in the campaign completion report.",
          ],
        },
      ]}
    />
  );
}
