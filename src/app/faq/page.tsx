import type { Metadata } from "next";
import { Badge, Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Answers on Razorpay donations, receipts, Section 80G, FCRA compliance, and financial transparency.",
};

const FAQS = [
  {
    q: "How are campaign totals calculated?",
    a: "Campaign totals only increment after our server verifies the Razorpay HMAC SHA-256 signature and confirms payment capture directly with Razorpay or via verified webhooks. Pending, failed, or refunded transactions never inflate totals.",
  },
  {
    q: "Do you accept international cards or foreign donations?",
    a: "Foreign-source donations are disabled by default until verified FCRA registration and designated FCRA banking arrangements are confirmed by administrators.",
  },
  {
    q: "When will I receive my receipt?",
    a: "Immediately upon payment verification on the thank-you page and via confirmation email (when email provider is configured). Donors with an account can also re-download receipts anytime from the Donor Portal.",
  },
  {
    q: "What is the difference between a Payment Acknowledgment and an 80G Certificate?",
    a: "Every verified donation receives an official Payment Acknowledgment PDF. Section 80G tax-deduction certificates are only issued when the organization's valid 80G approval is configured and verified.",
  },
  {
    q: "How do I cancel a monthly recurring donation?",
    a: "Sign in to the Donor Portal using your email address and click Cancel next to your active subscription, or contact our donor support desk.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Badge variant="emerald">Help Center</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="space-y-4">
        {FAQS.map((item) => (
          <Card key={item.q}>
            <CardContent className="space-y-2 p-6">
              <h2 className="text-base font-extrabold text-emerald-950 dark:text-emerald-50">
                {item.q}
              </h2>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                {item.a}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
