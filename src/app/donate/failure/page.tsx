import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Payment Not Completed",
  robots: { index: false, follow: false },
};

export default async function DonateFailurePage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; donationId?: string }>;
}) {
  const { reason, donationId } = await searchParams;

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <Card>
        <CardContent className="space-y-5 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-gray-100">
            Payment Could Not Be Verified
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {reason ||
              "Your payment was cancelled or declined by your bank/UPI provider. No amount has been added to campaign totals."}
          </p>
          {donationId && (
            <p className="text-xs text-gray-500">
              Reference ID: <span className="font-mono">{donationId}</span>
            </p>
          )}
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
            <Link
              href="/donate"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900"
            >
              <RefreshCcw className="h-4 w-4" />
              Try Again Safely
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-2xl border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200"
            >
              Contact Support
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
