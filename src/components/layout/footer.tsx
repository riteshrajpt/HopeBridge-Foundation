"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShieldCheck, Mail, ArrowRight } from "lucide-react";

export function Footer() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      setStatus("error");
      setFeedback("Please check the consent box before subscribing.");
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consentGiven: true, preferredLanguage: "en" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus("error");
        setFeedback(json.error || "Unable to subscribe right now.");
      } else {
        setStatus("done");
        setFeedback("Thank you! You are subscribed to verified campaign updates.");
        setEmail("");
        setConsent(false);
      }
    } catch {
      setStatus("error");
      setFeedback("Network error. Please try again.");
    }
  }

  return (
    <footer className="border-t border-emerald-950/10 bg-[#faf8f2] pb-24 pt-16 text-gray-700 md:pb-12 dark:border-emerald-100/10 dark:bg-[#08100d] dark:text-gray-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-800 text-amber-300">
                <Heart className="h-5 w-5 fill-current" />
              </span>
              <span className="text-lg font-extrabold text-emerald-950 dark:text-emerald-50">
                HopeBridge Foundation
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
              A transparent charitable fundraising platform connecting Indian donors with verified grassroots programs. Every rupee is reconciled against auditable records.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-100/70 px-3 py-2 text-xs font-semibold text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Zero fabricated data • Razorpay verified
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-emerald-950 dark:text-emerald-100">
              Organization
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-emerald-800">About Us</Link></li>
              <li><Link href="/mission" className="hover:text-emerald-800">Mission &amp; Vision</Link></li>
              <li><Link href="/team" className="hover:text-emerald-800">Governance &amp; Team</Link></li>
              <li><Link href="/causes" className="hover:text-emerald-800">Our Causes &amp; Campaigns</Link></li>
              <li><Link href="/monthly-giving" className="hover:text-emerald-800">Monthly Giving</Link></li>
              <li><Link href="/impact" className="hover:text-emerald-800">Verified Impact</Link></li>
              <li><Link href="/volunteer" className="hover:text-emerald-800">Volunteer With Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-emerald-950 dark:text-emerald-100">
              Transparency &amp; Legal
            </h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/transparency" className="hover:text-emerald-800">Financial Transparency</Link></li>
              <li><Link href="/reports" className="hover:text-emerald-800">Annual Reports</Link></li>
              <li><Link href="/faq" className="hover:text-emerald-800">Frequently Asked Questions</Link></li>
              <li><Link href="/legal/privacy" className="hover:text-emerald-800">Privacy Policy</Link></li>
              <li><Link href="/legal/terms" className="hover:text-emerald-800">Terms &amp; Conditions</Link></li>
              <li><Link href="/legal/refund-policy" className="hover:text-emerald-800">Refund &amp; Cancellation Policy</Link></li>
              <li><Link href="/legal/fund-utilization" className="hover:text-emerald-800">Fund Utilization Policy</Link></li>
              <li><Link href="/legal/grievance" className="hover:text-emerald-800">Grievance Redressal</Link></li>
              <li><Link href="/legal/cookies" className="hover:text-emerald-800">Cookie Policy</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-emerald-950 dark:text-emerald-100">
              Verified Updates Newsletter
            </h3>
            <p className="mb-3 text-xs text-gray-600 dark:text-gray-400">
              Receive quarterly impact audits and verified campaign progress. Unsubscribe anytime.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Newsletter email address"
                    className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm focus:border-emerald-700 focus:outline-none dark:border-emerald-800/60 dark:bg-[#111f1a]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={status === "loading"}
                  aria-label="Subscribe to newsletter"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-emerald-800 px-3.5 text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded border-gray-300 text-emerald-700"
                />
                <span>I explicitly consent to receive nonprofit updates by email.</span>
              </label>
              {feedback && (
                <p
                  className={`text-xs font-medium ${
                    status === "error" ? "text-red-600" : "text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {feedback}
                </p>
              )}
            </form>
            <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium">
              <Link href="/contact" className="underline hover:text-emerald-800">
                Contact &amp; Corporate CSR
              </Link>
              <Link href="/donor" className="underline hover:text-emerald-800">
                Donor Portal
              </Link>
              <Link href="/admin" className="underline hover:text-emerald-800">
                Admin Console
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-emerald-950/10 pt-6 text-xs text-gray-500 dark:border-emerald-100/10 dark:text-gray-400 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} HopeBridge Foundation. Temporary platform name &amp; draft policies require legal verification prior to live fundraising.
          </p>
          <p>
            Built for Indian donors • INR (₹) • SSL &amp; Razorpay Secured
          </p>
        </div>
      </div>
    </footer>
  );
}
