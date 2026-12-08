import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { CalendarHeart, ShieldCheck, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Monthly Giving Circle",
  description:
    "Sustain verified nutrition, education, and primary healthcare programs with predictable monthly contributions.",
};

export default function MonthlyGivingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="rounded-3xl bg-gradient-to-br from-emerald-900 to-emerald-700 p-8 text-white sm:p-12">
        <Badge variant="gold">Sustained Grassroots Impact</Badge>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          Monthly Giving Circle
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-50">
          Consistent monthly contributions allow verified community kitchens, learning centers, and elder-care clinics to procure supplies ahead of time. Manage or cancel anytime from your Donor Dashboard.
        </p>
        <Link
          href="/donate"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-emerald-950 hover:bg-amber-300"
        >
          Start Monthly Giving
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {[
          { amount: "₹500 / month", desc: "Supports steady nutrition or school stationery packs." },
          { amount: "₹1,000 / month", desc: "Contributes to preventive clinic screenings and community rations." },
          { amount: "₹2,500 / month", desc: "Helps sustain local learning fellowships and elder care kits." },
        ].map((tier) => (
          <Card key={tier.amount}>
            <CardContent className="space-y-3 p-6">
              <CalendarHeart className="h-6 w-6 text-emerald-700" />
              <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
                {tier.amount}
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-300">{tier.desc}</p>
              <Link
                href="/donate"
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 underline dark:text-emerald-300"
              >
                Select in Checkout
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
        <ShieldCheck className="h-4 w-4 text-emerald-700" />
        Powered by Razorpay Subscriptions • Cancel anytime with zero lock-in.
      </div>
    </div>
  );
}
