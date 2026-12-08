import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Cookie and consent-aware analytics policy.",
};

export default function CookiePolicyPage() {
  return (
    <LegalDocument
      title="Cookie Policy"
      sections={[
        {
          heading: "1. Essential Cookies",
          body: [
            "Essential cookies maintain secure authentication sessions (Supabase Auth), language preferences, and Razorpay checkout integrity. These cannot be disabled while using authenticated portals.",
          ],
        },
        {
          heading: "2. Consent-Gated Analytics & Attribution",
          body: [
            "Optional analytics scripts (Google Analytics 4 and Meta Pixel) remain strictly inactive unless you explicitly click 'Accept All' on our cookie consent banner. You may clear browser storage anytime to withdraw consent.",
          ],
        },
      ]}
    />
  );
}
