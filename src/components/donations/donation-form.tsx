"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  ShieldCheck,
  Lock,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { PublicCampaign, PublicOrganization } from "@/lib/data/public-queries";
import { useApp } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { formatInr } from "@/lib/utils";
import {
  PRESET_DONATION_AMOUNTS_INR,
  createDonationOrderSchema,
  createRecurringDonationSchema,
} from "@/lib/validation/donation-schemas";

const PRESET_AMOUNTS = PRESET_DONATION_AMOUNTS_INR;

interface RazorpayCheckoutResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

export function DonationForm({
  campaigns,
  organization,
  defaultCampaignSlug,
  paymentsEnabled,
  paymentMode,
}: {
  campaigns: PublicCampaign[];
  organization: PublicOrganization;
  defaultCampaignSlug?: string;
  paymentsEnabled: boolean;
  paymentMode: "test" | "live";
}) {
  const router = useRouter();
  const { attribution, analyticsConsent, trackBrowserEvent, t } = useApp();

  const initialCampaign =
    campaigns.find((c) => c.slug === defaultCampaignSlug) || campaigns[0] || null;

  const [fundType, setFundType] = useState<"CAMPAIGN" | "GENERAL_FUND">(
    initialCampaign ? "CAMPAIGN" : "GENERAL_FUND"
  );
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    initialCampaign?.id || ""
  );
  const [frequency, setFrequency] = useState<"ONE_TIME" | "MONTHLY">("ONE_TIME");
  const [amountInr, setAmountInr] = useState<number>(500);
  const [customAmount, setCustomAmount] = useState<string>("");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isIndianCitizen, setIsIndianCitizen] = useState(true);
  const [citizenshipCountry, setCitizenshipCountry] = useState("IN");
  const [sourceOfFunds, setSourceOfFunds] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [isAnonymousPublic, setIsAnonymousPublic] = useState(false);

  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [adminFeePolicyAccepted, setAdminFeePolicyAccepted] = useState(false);
  // NEVER preselect marketing consent
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [websiteHp, setWebsiteHp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  const selectedCampaign = campaigns.find((c) => c.id === selectedCampaignId);
  const activeAmount = customAmount ? Number(customAmount) : amountInr;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!Number.isFinite(activeAmount) || activeAmount < 1) {
      setError("Please choose or enter a donation amount of at least ₹1.");
      return;
    }

    if (!privacyConsent || !adminFeePolicyAccepted) {
      setError(
        "Please review and accept the Privacy Policy and Fund Utilization disclosure."
      );
      return;
    }

    if (frequency === "MONTHLY") {
      const clientCheck = createRecurringDonationSchema.safeParse({
        campaignId: fundType === "CAMPAIGN" ? selectedCampaignId || null : null,
        amountInr: activeAmount,
        fullName,
        email,
        phone,
        isIndianCitizen,
        citizenshipCountry: isIndianCitizen ? "IN" : citizenshipCountry,
        sourceOfFundsDeclared: sourceOfFunds || undefined,
        panNumber: panNumber || undefined,
        address: address || undefined,
        privacyConsent: true,
        adminFeePolicyAccepted: true,
        marketingConsent,
        websiteHp,
      });
      if (!clientCheck.success) {
        setError(
          clientCheck.error.issues[0]?.message ||
            "Please check the highlighted donation details."
        );
        return;
      }
    } else {
      const clientCheck = createDonationOrderSchema.safeParse({
        campaignId: fundType === "CAMPAIGN" ? selectedCampaignId || null : null,
        fundType,
        frequency: "ONE_TIME",
        amountInr: activeAmount,
        fullName,
        email,
        phone: phone || undefined,
        isIndianCitizen,
        citizenshipCountry: isIndianCitizen ? "IN" : citizenshipCountry,
        sourceOfFundsDeclared: sourceOfFunds || undefined,
        panNumber: panNumber || undefined,
        address: address || undefined,
        message: message || undefined,
        isAnonymousPublic,
        privacyConsent: true,
        marketingConsent,
        adminFeePolicyAccepted: true,
        websiteHp,
      });
      if (!clientCheck.success) {
        setError(
          clientCheck.error.issues[0]?.message ||
            "Please check the highlighted donation details."
        );
        return;
      }
    }

    const browserEventId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? `donate_${crypto.randomUUID()}`
        : `donate_${Date.now()}`;

    trackBrowserEvent("InitiateCheckout", {
      value: activeAmount,
      currency: "INR",
      contentName:
        fundType === "CAMPAIGN"
          ? selectedCampaign?.title || "Campaign"
          : "General Organization Fund",
    });

    setLoading(true);

    try {
      if (frequency === "MONTHLY") {
        const subRes = await fetch("/api/subscriptions/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId: fundType === "CAMPAIGN" ? selectedCampaignId : null,
            amountInr: activeAmount,
            fullName,
            email,
            phone,
            isIndianCitizen,
            citizenshipCountry: isIndianCitizen ? "IN" : citizenshipCountry,
            privacyConsent: true,
            adminFeePolicyAccepted: true,
            marketingConsent,
          }),
        });
        const subJson = await subRes.json();
        if (!subRes.ok) {
          setError(subJson.error || "Unable to initiate monthly giving.");
          setLoading(false);
          return;
        }

        if (!window.Razorpay) {
          setError("Razorpay Checkout script did not load. Please refresh and retry.");
          setLoading(false);
          return;
        }

        const rzpSub = new window.Razorpay({
          key: subJson.keyId,
          subscription_id: subJson.subscriptionId,
          name: organization.display_name,
          description: "Monthly Recurring Donation",
          prefill: { name: fullName, email, contact: phone },
          theme: { color: "#065f46" },
          handler: () => {
            router.push(
              `/donate/success?subscriptionId=${encodeURIComponent(subJson.subscriptionId)}`
            );
          },
        });
        rzpSub.open();
        setLoading(false);
        return;
      }

      const res = await fetch("/api/donations/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: fundType === "CAMPAIGN" ? selectedCampaignId : null,
          fundType,
          frequency: "ONE_TIME",
          amountInr: activeAmount,
          fullName,
          email,
          phone: phone || undefined,
          isIndianCitizen,
          citizenshipCountry: isIndianCitizen ? "IN" : citizenshipCountry,
          sourceOfFundsDeclared: sourceOfFunds || undefined,
          panNumber: panNumber || undefined,
          address: address || undefined,
          message: message || undefined,
          isAnonymousPublic,
          privacyConsent: true,
          marketingConsent,
          adminFeePolicyAccepted: true,
          websiteHp,
          attribution: {
            ...attribution,
            consent_granted: Boolean(analyticsConsent),
            browser_event_id: browserEventId,
          },
        }),
      });

      const orderData = await res.json();
      if (!res.ok) {
        setError(orderData.error || "Unable to start donation checkout.");
        setLoading(false);
        return;
      }

      if (!window.Razorpay) {
        setError("Razorpay Checkout is still loading. Please try again in a moment.");
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency,
        name: organization.display_name,
        description: orderData.campaignTitle,
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        notes: {
          receipt_reference: orderData.receiptReference,
        },
        theme: { color: "#065f46" },
        handler: async (response: RazorpayCheckoutResponse) => {
          const verifyRes = await fetch("/api/donations/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              donationId: orderData.donationId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyJson = await verifyRes.json();
          if (!verifyRes.ok || !verifyJson.verified) {
            router.push(
              `/donate/failure?reason=${encodeURIComponent(
                verifyJson.error || "Verification pending"
              )}&donationId=${encodeURIComponent(orderData.donationId)}`
            );
            return;
          }

          trackBrowserEvent("Donate", {
            value: activeAmount,
            currency: "INR",
            contentName: orderData.campaignTitle,
            eventId: browserEventId,
          });

          router.push(
            `/donate/success?donationId=${encodeURIComponent(
              orderData.donationId
            )}&receiptNumber=${encodeURIComponent(
              verifyJson.receiptNumber
            )}&token=${encodeURIComponent(verifyJson.receiptToken)}`
          );
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
      });

      rzp.on("payment.failed", (failedResp) => {
        const desc = failedResp?.error?.description || "Payment declined at gateway";
        router.push(
          `/donate/failure?reason=${encodeURIComponent(desc)}&donationId=${encodeURIComponent(
            orderData.donationId
          )}`
        );
      });

      rzp.open();
    } catch {
      setError("Network error while communicating with payment server.");
      setLoading(false);
    }
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayLoaded(true)}
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-lg sm:p-8 dark:border-emerald-100/10 dark:bg-[#111f1a]"
      >
        {!paymentsEnabled && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div>
              <p className="font-bold">Compliance Preview Mode Active</p>
              <p className="mt-0.5 leading-relaxed">
                {t.donation.previewNotice} Administrators can activate Razorpay{" "}
                <code>test</code> or verified <code>live</code> mode after completing merchant onboarding.
              </p>
            </div>
          </div>
        )}

        {paymentsEnabled && paymentMode === "test" && (
          <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Razorpay Test Mode Active — No real money will be charged during verification.
          </div>
        )}

        {/* Honeypot anti-bot field */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="websiteHp">Leave blank</label>
          <input
            id="websiteHp"
            name="websiteHp"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHp}
            onChange={(e) => setWebsiteHp(e.target.value)}
          />
        </div>

        {/* Frequency Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#faf8f2] p-1.5 dark:bg-[#0b1411]">
          <button
            type="button"
            onClick={() => setFrequency("ONE_TIME")}
            className={`rounded-xl py-2.5 text-sm font-bold transition ${
              frequency === "ONE_TIME"
                ? "bg-emerald-800 text-white shadow-sm"
                : "text-gray-700 hover:text-emerald-900 dark:text-gray-300"
            }`}
          >
            {t.donation.oneTime}
          </button>
          <button
            type="button"
            onClick={() => setFrequency("MONTHLY")}
            disabled={fundType === "CAMPAIGN" && selectedCampaign && !selectedCampaign.allow_recurring}
            className={`rounded-xl py-2.5 text-sm font-bold transition disabled:opacity-45 ${
              frequency === "MONTHLY"
                ? "bg-emerald-800 text-white shadow-sm"
                : "text-gray-700 hover:text-emerald-900 dark:text-gray-300"
            }`}
          >
            {t.donation.monthly}
          </button>
        </div>

        {/* Fund / Campaign Selection */}
        <div className="space-y-2.5">
          <label className="block text-sm font-bold text-gray-900 dark:text-gray-100">
            Where should your contribution go?
          </label>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setFundType("CAMPAIGN")}
              className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                fundType === "CAMPAIGN"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-950 dark:bg-emerald-900/40 dark:text-emerald-100"
                  : "border-gray-200 text-gray-700 dark:border-emerald-800/40 dark:text-gray-300"
              }`}
            >
              Specific Verified Campaign
            </button>
            <button
              type="button"
              onClick={() => setFundType("GENERAL_FUND")}
              className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                fundType === "GENERAL_FUND"
                  ? "border-emerald-700 bg-emerald-50 text-emerald-950 dark:bg-emerald-900/40 dark:text-emerald-100"
                  : "border-gray-200 text-gray-700 dark:border-emerald-800/40 dark:text-gray-300"
              }`}
            >
              General Organization Fund
            </button>
          </div>

          {fundType === "CAMPAIGN" && (
            <select
              aria-label="Select verified campaign"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="mt-2 flex h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-sm text-gray-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800/60 dark:bg-[#0d1915] dark:text-gray-100"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Preset Amounts */}
        <div className="space-y-3">
          <label className="block text-sm font-bold text-gray-900 dark:text-gray-100">
            {t.donation.selectAmount}
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {PRESET_AMOUNTS.map((amt) => {
              const active = !customAmount && amountInr === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInr(amt);
                    setCustomAmount("");
                  }}
                  className={`flex h-12 items-center justify-center rounded-xl border text-sm font-bold transition ${
                    active
                      ? "border-emerald-800 bg-emerald-800 text-white shadow-sm"
                      : "border-gray-200 bg-[#faf8f2] text-gray-900 hover:border-emerald-700 dark:border-emerald-800/50 dark:bg-[#0d1915] dark:text-gray-100"
                  }`}
                >
                  {formatInr(amt)}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <IndianRupee className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
            <Input
              type="number"
              min={1}
              max={10000000}
              step={1}
              placeholder={t.donation.customAmount}
              aria-label="Custom donation amount in INR"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Donor Details */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="donorFullName" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Full Name *
            </label>
            <Input
              id="donorFullName"
              required
              placeholder="Aarav Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="donorEmail" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Email Address (for Receipt) *
            </label>
            <Input
              id="donorEmail"
              type="email"
              required
              placeholder="aarav@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="donorPhone" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Mobile Number (10 digits, optional for one-time)
            </label>
            <Input
              id="donorPhone"
              type="tel"
              placeholder="9876543210"
              required={frequency === "MONTHLY"}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="donorPan" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              PAN (Only if legally required / 80G enabled)
            </label>
            <Input
              id="donorPan"
              placeholder="ABCDE1234F (optional)"
              maxLength={10}
              value={panNumber}
              onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
            />
          </div>
        </div>

        {/* Citizenship / FCRA Eligibility Check */}
        <div className="space-y-3 rounded-2xl bg-[#faf8f2] p-4 dark:bg-[#0b1411]">
          <p className="text-xs font-bold text-gray-900 dark:text-gray-100">
            Regulatory Eligibility Declaration (India Compliance)
          </p>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="radio"
                name="citizenship"
                checked={isIndianCitizen}
                onChange={() => {
                  setIsIndianCitizen(true);
                  setCitizenshipCountry("IN");
                }}
              />
              Indian Citizen / Domestic Indian Source
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="radio"
                name="citizenship"
                checked={!isIndianCitizen}
                onChange={() => {
                  setIsIndianCitizen(false);
                  setCitizenshipCountry("US");
                }}
              />
              Foreign Citizen / Foreign Source
            </label>
          </div>

          {!isIndianCitizen && (
            <div className="grid gap-3 pt-1 sm:grid-cols-2">
              <Input
                placeholder="Country ISO Code (e.g. US, UK, SG)"
                value={citizenshipCountry}
                onChange={(e) => setCitizenshipCountry(e.target.value.toUpperCase())}
              />
              <Input
                placeholder="Declared source of funds"
                value={sourceOfFunds}
                onChange={(e) => setSourceOfFunds(e.target.value)}
              />
              {!organization.foreign_donations_enabled && (
                <p className="sm:col-span-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                  Note: Foreign-source contributions are currently disabled pending verified FCRA registration.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Optional Address & Message */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="donorAddress" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Billing Address (Optional unless required for receipt)
            </label>
            <Input
              id="donorAddress"
              placeholder="City / Street (optional)"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="donorMessage" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Message of Encouragement (Optional)
            </label>
            <Textarea
              id="donorMessage"
              placeholder="Wishing strength to the community..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[44px]"
            />
          </div>
        </div>

        {/* Disclosed Fee Policy & Explicit Consents */}
        <div className="space-y-3 rounded-2xl border border-emerald-950/10 bg-emerald-50/40 p-4 text-xs dark:border-emerald-100/10 dark:bg-emerald-950/20">
          <p className="font-semibold text-emerald-950 dark:text-emerald-100">
            Fund Utilization &amp; Payment Fee Disclosure
          </p>
          <p className="leading-relaxed text-gray-600 dark:text-gray-300">
            {organization.admin_fee_policy}
          </p>
          {!organization.tax_deduction_enabled && (
            <p className="font-medium text-gray-700 dark:text-gray-300">
              Tax Notice: Receipts issued are verified donation acknowledgments. Section 80G tax certificates are issued only once valid 80G approval is verified.
            </p>
          )}

          <label className="flex items-start gap-2 pt-1 text-gray-700 dark:text-gray-200">
            <input
              type="checkbox"
              checked={isAnonymousPublic}
              onChange={(e) => setIsAnonymousPublic(e.target.checked)}
              className="mt-0.5 rounded border-gray-300"
            />
            <span>{t.donation.anonymous}</span>
          </label>

          <label className="flex items-start gap-2 text-gray-700 dark:text-gray-200">
            <input
              type="checkbox"
              required
              checked={adminFeePolicyAccepted}
              onChange={(e) => setAdminFeePolicyAccepted(e.target.checked)}
              className="mt-0.5 rounded border-gray-300"
            />
            <span>
              I acknowledge the fund utilization &amp; payment processing disclosure above. *
            </span>
          </label>

          <label className="flex items-start gap-2 text-gray-700 dark:text-gray-200">
            <input
              type="checkbox"
              required
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
              className="mt-0.5 rounded border-gray-300"
            />
            <span>
              I agree to the{" "}
              <a href="/legal/privacy" target="_blank" className="font-semibold underline">
                Privacy Policy
              </a>{" "}
              and{" "}
              <a href="/legal/refund-policy" target="_blank" className="font-semibold underline">
                Refund Policy
              </a>
              . *
            </span>
          </label>

          <label className="flex items-start gap-2 text-gray-600 dark:text-gray-300">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="mt-0.5 rounded border-gray-300"
            />
            <span>
              (Optional) Send me verified campaign impact reports and updates by email.
            </span>
          </label>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={loading}
          className="w-full justify-center text-base font-bold"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Preparing Secure Razorpay Checkout...
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              Donate {Number.isFinite(activeAmount) ? formatInr(activeAmount) : ""} via Razorpay
            </>
          )}
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            UPI, Cards &amp; NetBanking
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            256-bit SSL &amp; HMAC Verified
          </span>
          <span>No account required</span>
          {razorpayLoaded && <span>Gateway Ready</span>}
        </div>
      </form>
    </>
  );
}
