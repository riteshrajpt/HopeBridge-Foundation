"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatInrFromPaise } from "@/lib/utils";
import { Download, LogOut, Trash2, CheckCircle2 } from "lucide-react";

interface DonorDonationRow {
  id: string;
  receipt_reference: string;
  amount_paise: number;
  status: string;
  frequency: string;
  created_at: string;
  campaign?: { title: string } | null;
  receipt?: { receipt_number: string } | null;
}

interface DonorRecurringRow {
  id: string;
  razorpay_subscription_id: string;
  amount_paise: number;
  status: string;
  created_at: string;
}

export function DonorDashboardClient({
  profile,
  donations,
  recurring,
}: {
  profile: {
    id: string;
    email: string;
    full_name: string | null;
    phone: string | null;
    communication_opt_in: boolean;
    preferred_language: string;
    deletion_requested_at: string | null;
  };
  donations: DonorDonationRow[];
  recurring: DonorRecurringRow[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [commOptIn, setCommOptIn] = useState(profile.communication_opt_in);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/donor/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        phone,
        communicationOptIn: commOptIn,
      }),
    });
    if (res.ok) {
      setStatusMsg("Profile and communication preferences updated.");
      router.refresh();
    }
  }

  async function handleCancelSubscription(subscriptionId: string) {
    const res = await fetch("/api/subscriptions/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId, reason: "Cancelled from Donor Portal" }),
    });
    if (res.ok) {
      setStatusMsg("Monthly contribution cancelled.");
      router.refresh();
    }
  }

  async function handleDeletionRequest() {
    const res = await fetch("/api/donor/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestDeletion: true }),
    });
    if (res.ok) {
      setStatusMsg(
        "Account deletion request logged. Statutory financial records are retained only as required by Indian law."
      );
      router.refresh();
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase?.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="emerald">Donor Portal</Badge>
          <h1 className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-emerald-50">
            Welcome, {profile.full_name || profile.email}
          </h1>
          <p className="text-xs text-gray-500">Signed in as {profile.email}</p>
        </div>
        <Button variant="outline" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMsg}
        </div>
      )}

      {/* Donation History */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
            Personal Donation History &amp; Receipts
          </h2>
          {donations.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs uppercase text-gray-500 dark:border-emerald-900/40">
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Reference</th>
                    <th className="py-3 pr-4">Campaign</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {donations.map((d) => (
                    <tr
                      key={d.id}
                      className="border-b border-gray-100 last:border-0 dark:border-emerald-900/30"
                    >
                      <td className="py-3 pr-4 text-xs">
                        {new Date(d.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {d.receipt_reference}
                      </td>
                      <td className="py-3 pr-4">
                        {d.campaign?.title || "General Organization Fund"}
                      </td>
                      <td className="py-3 pr-4 font-bold">
                        {formatInrFromPaise(d.amount_paise)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            d.status === "VERIFIED"
                              ? "emerald"
                              : d.status === "FAILED"
                              ? "danger"
                              : "neutral"
                          }
                        >
                          {d.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {d.status === "VERIFIED" && d.receipt?.receipt_number ? (
                          <a
                            href={`/api/donations/receipt?receiptNumber=${encodeURIComponent(
                              d.receipt.receipt_number
                            )}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline dark:text-emerald-300"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-500">
              No donations linked to your account yet.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Recurring Donations & Profile Settings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
              Monthly Contributions
            </h2>
            {recurring.length > 0 ? (
              <ul className="space-y-3">
                {recurring.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between rounded-2xl border border-gray-200 p-4 dark:border-emerald-900/40"
                  >
                    <div>
                      <p className="font-bold">{formatInrFromPaise(r.amount_paise)} / month</p>
                      <p className="text-xs text-gray-500">
                        {r.razorpay_subscription_id} • {r.status}
                      </p>
                    </div>
                    {r.status !== "CANCELLED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCancelSubscription(r.razorpay_subscription_id)}
                      >
                        Cancel
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">No active monthly recurring donations.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-6">
            <h2 className="text-xl font-extrabold text-emerald-950 dark:text-emerald-50">
              Profile &amp; Communication Preferences
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Phone</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={commOptIn}
                  onChange={(e) => setCommOptIn(e.target.checked)}
                />
                Receive campaign progress updates by email
              </label>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button type="submit">Save Preferences</Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDeletionRequest}
                  disabled={Boolean(profile.deletion_requested_at)}
                >
                  <Trash2 className="h-4 w-4" />
                  {profile.deletion_requested_at
                    ? "Deletion Requested"
                    : "Request Account Deletion"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
