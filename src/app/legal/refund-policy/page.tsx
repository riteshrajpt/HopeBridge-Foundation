import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Donation Refund and Cancellation Policy",
  description: "Draft Refund and Cancellation Policy for charitable donations.",
};

export default function RefundPolicyPage() {
  return (
    <LegalDocument
      title="Donation Refund & Cancellation Policy"
      sections={[
        {
          heading: "1. Genuine Errors & Duplicate Charges",
          body: [
            "Charitable donations made to verified campaigns are generally non-refundable once disbursed to grassroots programs. However, if a duplicate charge or erroneous amount occurred due to a technical error, please notify [SUPPORT EMAIL] within [7 / 14] calendar days with your receipt reference.",
          ],
        },
        {
          heading: "2. Refund Processing Timeline",
          body: [
            "Approved refunds are initiated directly through Razorpay back to the original payment instrument and typically settle within 5–7 business days depending on the issuing bank. Refunded donations are automatically deducted from campaign totals.",
          ],
        },
        {
          heading: "3. Recurring Monthly Donations",
          body: [
            "Donors may cancel upcoming monthly recurring donations anytime from the Donor Dashboard prior to the next billing date, or by writing to [SUPPORT EMAIL].",
          ],
        },
      ]}
    />
  );
}
