"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  HeartHandshake,
  Users,
  Wallet,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Download,
  RefreshCw,
  CheckCircle2,
  XCircle,
  PauseCircle,
  Plus,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatInrFromPaise } from "@/lib/utils";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

type AdminTab =
  | "overview"
  | "campaigns"
  | "donors"
  | "finance"
  | "impact"
  | "volunteers"
  | "compliance";

export interface AdminDashboardProps {
  adminProfile: {
    id: string;
    email: string;
    fullName: string | null;
    roleName: string;
  };
  analytics: {
    totalVerifiedPaise: number;
    totalDonors: number;
    todayPaise: number;
    monthlyPaise: number;
    annualPaise: number;
    averagePaise: number;
    recurringActiveCount: number;
    successfulCount: number;
    pendingCount: number;
    failedCount: number;
    refundedCount: number;
    gatewayFeesPaise: number;
    settledNetPaise: number;
    programExpenditurePaise: number;
    chartData: { name: string; amountInr: number }[];
    instagramAttributionCount: number;
  };
  campaigns: Array<{
    id: string;
    slug: string;
    title: string;
    status: string;
    verification_status: string;
    goal_amount_paise: number;
    verified_raised_paise: number;
    verified_donor_count: number;
    is_demo_data: boolean;
  }>;
  causes: Array<{ id: string; title: string }>;
  donations: Array<{
    id: string;
    receipt_reference: string;
    amount_paise: number;
    status: string;
    frequency: string;
    created_at: string;
    donor_name: string;
    donor_email: string;
    campaign_title: string;
    receipt_number: string | null;
  }>;
  expenses: Array<{
    id: string;
    title: string;
    category: string;
    fund_source: string;
    amount_paise: number;
    status: string;
    expense_date: string;
    vendor_name: string | null;
  }>;
  impactMetrics: Array<{
    id: string;
    metric_key: string;
    label: string;
    value_number: number;
    is_configured: boolean;
    is_verified: boolean;
  }>;
  volunteerApps: Array<{
    id: string;
    full_name: string;
    email: string;
    phone: string;
    city: string;
    availability: string;
    areas_of_interest: string[];
    status: string;
    created_at: string;
  }>;
  organization: {
    id: string;
    legal_name: string;
    display_name: string;
    registration_number: string | null;
    organization_type: string | null;
    pan_number: string | null;
    registered_address: string | null;
    authorized_representative: string | null;
    darpan_id: string | null;
    section_12a_number: string | null;
    section_80g_number: string | null;
    fcra_number: string | null;
    tax_deduction_enabled: boolean;
    foreign_donations_enabled: boolean;
    merchant_verified: boolean;
    compliance_verified: boolean;
  };
}

export function AdminDashboardClient({
  adminProfile,
  analytics,
  campaigns,
  causes,
  donations,
  expenses,
  impactMetrics,
  volunteerApps,
  organization,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [donorQuery, setDonorQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Campaign creation form state
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newCauseId, setNewCauseId] = useState(causes[0]?.id || "");
  const [newGoalInr, setNewGoalInr] = useState("250000");
  const [newSummary, setNewSummary] = useState("");
  const [newDescription, setNewDescription] = useState("");

  // Expense form state
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("PROGRAM");
  const [expFundSource, setExpFundSource] = useState("CAMPAIGN_RESTRICTED");
  const [expAmountInr, setExpAmountInr] = useState("");
  const [expDescription, setExpDescription] = useState("");

  // Organization compliance form
  const [orgForm, setOrgForm] = useState(organization);

  // Supabase Realtime updates for admin dashboard
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const channel = supabase
      .channel("admin-live-donations")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "donations" },
        () => {
          router.refresh();
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 5000);
  }

  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        slug: newSlug,
        causeId: newCauseId || null,
        summary: newSummary,
        description: newDescription,
        goalAmountInr: Number(newGoalInr),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      notify("Campaign created in PENDING_VERIFICATION state.");
      setNewTitle("");
      setNewSlug("");
      setNewSummary("");
      setNewDescription("");
      router.refresh();
    } else {
      notify(json.error || "Failed to create campaign.");
    }
  }

  async function handleCampaignAction(id: string, action: string) {
    const res = await fetch("/api/admin/campaigns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      notify(`Campaign action ${action} applied.`);
      router.refresh();
    }
  }

  async function handleCreateExpense(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: expTitle,
        category: expCategory,
        fundSource: expFundSource,
        amountInr: Number(expAmountInr),
        description: expDescription,
      }),
    });
    if (res.ok) {
      notify("Expense submitted for approval.");
      setExpTitle("");
      setExpAmountInr("");
      setExpDescription("");
      router.refresh();
    }
  }

  async function handleExpenseDecision(expenseId: string, decision: "APPROVED" | "REJECTED") {
    const res = await fetch("/api/admin/expenses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expenseId, decision }),
    });
    if (res.ok) {
      notify(`Expense ${decision.toLowerCase()}.`);
      router.refresh();
    }
  }

  async function handleImpactToggle(metric: {
    id: string;
    value_number: number;
    is_configured: boolean;
    is_verified: boolean;
  }) {
    const res = await fetch("/api/admin/impact", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(metric),
    });
    if (res.ok) {
      notify("Impact metric updated.");
      router.refresh();
    }
  }

  async function handleVolunteerStatus(id: string, status: string) {
    const res = await fetch("/api/admin/volunteers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      notify(`Volunteer marked ${status}.`);
      router.refresh();
    }
  }

  async function handleSaveOrganization(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/organization", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orgForm),
    });
    if (res.ok) {
      notify("Organization & compliance credentials saved.");
      router.refresh();
    }
  }

  async function handleResendReceipt(donationId: string) {
    const res = await fetch("/api/admin/donations/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ donationId }),
    });
    if (res.ok) {
      notify("Receipt confirmation resent.");
    }
  }

  async function handleRefundDonation(donationId: string) {
    const res = await fetch("/api/admin/refunds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ donationId, reason: "Admin refund initiation" }),
    });
    const json = await res.json();
    if (res.ok) {
      notify(`Refund processed (${json.refundId}).`);
      router.refresh();
    } else {
      notify(json.error || "Unable to initiate refund.");
    }
  }

  const filteredDonations = donations.filter((d) => {
    const q = donorQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      d.donor_name.toLowerCase().includes(q) ||
      d.donor_email.toLowerCase().includes(q) ||
      d.receipt_reference.toLowerCase().includes(q)
    );
  });

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Analytics & Overview", icon: BarChart3 },
    { id: "campaigns", label: "Campaigns", icon: HeartHandshake },
    { id: "donors", label: "Donors & Receipts", icon: Users },
    { id: "finance", label: "Financial Accounting", icon: Wallet },
    { id: "impact", label: "Impact Metrics", icon: Sparkles },
    { id: "volunteers", label: "Volunteers", icon: UserPlus },
    { id: "compliance", label: "India Compliance", icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="space-y-4 lg:col-span-3">
          <Card className="p-4">
            <div className="border-b border-gray-100 pb-4 dark:border-emerald-900/40">
              <Badge variant="emerald">{adminProfile.roleName}</Badge>
              <p className="mt-2 truncate text-sm font-bold">{adminProfile.email}</p>
            </div>
            <nav className="mt-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                      tab === item.id
                        ? "bg-emerald-800 text-white"
                        : "text-gray-700 hover:bg-emerald-50 dark:text-gray-200 dark:hover:bg-emerald-900/40"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </Card>
        </aside>

        {/* Main Panel */}
        <div className="space-y-6 lg:col-span-9">
          {toast && (
            <div className="rounded-2xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white shadow">
              {toast}
            </div>
          )}

          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Total Verified Raised", value: formatInrFromPaise(analytics.totalVerifiedPaise) },
                  { label: "Verified Donors", value: String(analytics.totalDonors) },
                  { label: "Today's Donations", value: formatInrFromPaise(analytics.todayPaise) },
                  { label: "Monthly Donations", value: formatInrFromPaise(analytics.monthlyPaise) },
                  { label: "Annual Donations", value: formatInrFromPaise(analytics.annualPaise) },
                  { label: "Average Donation", value: formatInrFromPaise(analytics.averagePaise) },
                  { label: "Recurring Active", value: String(analytics.recurringActiveCount) },
                  { label: "Instagram UTM Hits", value: String(analytics.instagramAttributionCount) },
                ].map((stat) => (
                  <Card key={stat.label} className="bg-[#faf8f2] dark:bg-[#111f1a]">
                    <CardContent className="p-4">
                      <p className="text-[11px] font-semibold uppercase text-gray-500">
                        {stat.label}
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-emerald-900 dark:text-emerald-200">
                        {stat.value}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Successful</p><p className="text-xl font-bold text-emerald-700">{analytics.successfulCount}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Pending</p><p className="text-xl font-bold text-amber-600">{analytics.pendingCount}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Failed</p><p className="text-xl font-bold text-red-600">{analytics.failedCount}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Refunded</p><p className="text-xl font-bold text-gray-700 dark:text-gray-200">{analytics.refundedCount}</p></CardContent></Card>
              </div>

              <Card>
                <CardContent className="p-6">
                  <h2 className="mb-4 text-lg font-extrabold">Campaign Performance (INR Raised)</h2>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="amountInr" fill="#065f46" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {tab === "campaigns" && (
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold">
                    <Plus className="h-4 w-4 text-emerald-700" />
                    Create New Campaign (Enters Verification Workflow)
                  </h2>
                  <form onSubmit={handleCreateCampaign} className="grid gap-4 sm:grid-cols-2">
                    <Input required placeholder="Campaign Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
                    <Input required placeholder="url-slug-example" value={newSlug} onChange={(e) => setNewSlug(e.target.value.toLowerCase())} />
                    <select
                      value={newCauseId}
                      onChange={(e) => setNewCauseId(e.target.value)}
                      className="h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-emerald-800/60 dark:bg-[#0d1915]"
                    >
                      {causes.map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                    </select>
                    <Input type="number" required min={1000} placeholder="Target Goal (INR)" value={newGoalInr} onChange={(e) => setNewGoalInr(e.target.value)} />
                    <Input required placeholder="Short Summary (min 20 chars)" value={newSummary} onChange={(e) => setNewSummary(e.target.value)} className="sm:col-span-2" />
                    <Textarea required placeholder="Verified Background & Beneficiary Safeguards (min 40 chars)" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} className="sm:col-span-2" />
                    <Button type="submit" className="sm:col-span-2">Create Campaign for Verification</Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-6">
                  <h2 className="text-lg font-extrabold">Manage Campaigns</h2>
                  {campaigns.map((c) => (
                    <div key={c.id} className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 p-4 sm:flex-row sm:items-center dark:border-emerald-900/40">
                      <div>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={c.status === "ACTIVE" ? "emerald" : "neutral"}>{c.status}</Badge>
                          <Badge variant={c.verification_status === "VERIFIED" ? "emerald" : "gold"}>{c.verification_status}</Badge>
                        </div>
                        <p className="mt-1 font-bold">{c.title}</p>
                        <p className="text-xs text-gray-500">
                          Raised {formatInrFromPaise(c.verified_raised_paise)} of {formatInrFromPaise(c.goal_amount_paise)} • {c.verified_donor_count} donors
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {c.verification_status !== "VERIFIED" || c.status !== "ACTIVE" ? (
                          <Button size="sm" onClick={() => handleCampaignAction(c.id, "VERIFY_AND_PUBLISH")}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verify &amp; Publish
                          </Button>
                        ) : null}
                        {c.status === "ACTIVE" && (
                          <Button size="sm" variant="outline" onClick={() => handleCampaignAction(c.id, "PAUSE")}>
                            <PauseCircle className="h-3.5 w-3.5" /> Pause
                          </Button>
                        )}
                        {c.status !== "COMPLETED" && (
                          <Button size="sm" variant="outline" onClick={() => handleCampaignAction(c.id, "COMPLETE")}>
                            Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {tab === "donors" && (
            <Card>
              <CardContent className="space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold">Donor &amp; Transaction Ledger</h2>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Search name, email, ref..."
                      value={donorQuery}
                      onChange={(e) => setDonorQuery(e.target.value)}
                      className="h-9 w-56"
                    />
                    <a
                      href="/api/admin/donors/export"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-800 px-3 text-xs font-bold text-white"
                    >
                      <Download className="h-3.5 w-3.5" /> Export CSV
                    </a>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 uppercase text-gray-500">
                        <th className="py-2 pr-3">Ref</th>
                        <th className="py-2 pr-3">Donor</th>
                        <th className="py-2 pr-3">Campaign</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDonations.map((d) => (
                        <tr key={d.id} className="border-b border-gray-100 last:border-0">
                          <td className="py-2.5 pr-3 font-mono">{d.receipt_reference}</td>
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold">{d.donor_name}</p>
                            <p className="text-gray-500">{d.donor_email}</p>
                          </td>
                          <td className="py-2.5 pr-3">{d.campaign_title}</td>
                          <td className="py-2.5 pr-3 font-bold">{formatInrFromPaise(d.amount_paise)}</td>
                          <td className="py-2.5 pr-3">
                            <Badge variant={d.status === "VERIFIED" ? "emerald" : "neutral"}>{d.status}</Badge>
                          </td>
                          <td className="py-2.5 space-x-2">
                            {d.status === "VERIFIED" && (
                              <>
                                <button type="button" onClick={() => handleResendReceipt(d.id)} className="font-semibold text-emerald-800 underline">
                                  Resend
                                </button>
                                <button type="button" onClick={() => handleRefundDonation(d.id)} className="font-semibold text-red-700 underline">
                                  Refund
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {tab === "finance" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Gateway Deductions</p><p className="text-xl font-extrabold">{formatInrFromPaise(analytics.gatewayFeesPaise)}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Settled Net Bank Transfers</p><p className="text-xl font-extrabold text-emerald-800">{formatInrFromPaise(analytics.settledNetPaise)}</p></CardContent></Card>
                <Card><CardContent className="p-4"><p className="text-xs text-gray-500">Approved Program Spend</p><p className="text-xl font-extrabold">{formatInrFromPaise(analytics.programExpenditurePaise)}</p></CardContent></Card>
              </div>

              <Card>
                <CardContent className="p-6">
                  <h2 className="mb-4 text-lg font-extrabold">Record Expenditure (Requires Approval)</h2>
                  <form onSubmit={handleCreateExpense} className="grid gap-3 sm:grid-cols-2">
                    <Input required placeholder="Expense Title" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
                    <Input type="number" required min={1} placeholder="Amount (INR)" value={expAmountInr} onChange={(e) => setExpAmountInr(e.target.value)} />
                    <select value={expCategory} onChange={(e) => setExpCategory(e.target.value)} className="h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm dark:bg-[#0d1915]">
                      <option value="PROGRAM">Program Expenditure</option>
                      <option value="ADMINISTRATIVE">Administrative</option>
                      <option value="SALARY">Approved Staff Salary</option>
                      <option value="MARKETING">Marketing &amp; Ads</option>
                      <option value="OPERATING">Operating</option>
                    </select>
                    <select value={expFundSource} onChange={(e) => setExpFundSource(e.target.value)} className="h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm dark:bg-[#0d1915]">
                      <option value="CAMPAIGN_RESTRICTED">Campaign Restricted Fund</option>
                      <option value="UNRESTRICTED">Unrestricted Fund</option>
                    </select>
                    <Textarea required placeholder="Description & invoice reference" value={expDescription} onChange={(e) => setExpDescription(e.target.value)} className="sm:col-span-2" />
                    <Button type="submit" className="sm:col-span-2">Submit Expense for Approval</Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-6">
                  <h2 className="text-lg font-extrabold">Expense Approval Queue</h2>
                  {expenses.map((exp) => (
                    <div key={exp.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 p-4 dark:border-emerald-900/40">
                      <div>
                        <Badge variant={exp.status === "APPROVED" ? "emerald" : "gold"}>{exp.status}</Badge>
                        <p className="mt-1 font-bold">{exp.title}</p>
                        <p className="text-xs text-gray-500">
                          {exp.category} • {exp.fund_source} • {formatInrFromPaise(exp.amount_paise)}
                        </p>
                      </div>
                      {exp.status === "PENDING_APPROVAL" && (
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => handleExpenseDecision(exp.id, "APPROVED")}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => handleExpenseDecision(exp.id, "REJECTED")}>
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {tab === "impact" && (
            <Card>
              <CardContent className="space-y-4 p-6">
                <h2 className="text-lg font-extrabold">Verified Impact Metrics (Hidden Until Configured &amp; Verified)</h2>
                {impactMetrics.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 p-4">
                    <div>
                      <p className="font-bold">{m.label}</p>
                      <p className="text-xs text-gray-500">Key: {m.metric_key}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        defaultValue={m.value_number}
                        className="w-28"
                        onBlur={(e) =>
                          handleImpactToggle({
                            id: m.id,
                            value_number: Number(e.target.value),
                            is_configured: true,
                            is_verified: m.is_verified,
                          })
                        }
                      />
                      <Button
                        size="sm"
                        variant={m.is_verified ? "default" : "outline"}
                        onClick={() =>
                          handleImpactToggle({
                            id: m.id,
                            value_number: m.value_number,
                            is_configured: true,
                            is_verified: !m.is_verified,
                          })
                        }
                      >
                        {m.is_verified ? "Verified (Public)" : "Mark Verified"}
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {tab === "volunteers" && (
            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-lg font-extrabold">Volunteer Applications</h2>
                {volunteerApps.length === 0 ? (
                  <p className="text-sm text-gray-500">No volunteer applications submitted yet.</p>
                ) : (
                  volunteerApps.map((v) => (
                    <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 p-4">
                      <div>
                        <Badge variant={v.status === "APPROVED" ? "emerald" : "neutral"}>{v.status}</Badge>
                        <p className="mt-1 font-bold">{v.full_name} ({v.city})</p>
                        <p className="text-xs text-gray-500">{v.email} • {v.phone} • {v.availability}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleVolunteerStatus(v.id, "APPROVED")}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => handleVolunteerStatus(v.id, "WAITLISTED")}>Waitlist</Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {tab === "compliance" && (
            <Card>
              <CardContent className="p-6">
                <h2 className="mb-4 text-lg font-extrabold">India NGO Compliance &amp; Live-Payment Readiness Checklist</h2>
                <form onSubmit={handleSaveOrganization} className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Legal Entity Name</label>
                    <Input value={orgForm.legal_name} onChange={(e) => setOrgForm({ ...orgForm, legal_name: e.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Registration Number</label>
                    <Input value={orgForm.registration_number || ""} onChange={(e) => setOrgForm({ ...orgForm, registration_number: e.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Organization PAN</label>
                    <Input value={orgForm.pan_number || ""} onChange={(e) => setOrgForm({ ...orgForm, pan_number: e.target.value.toUpperCase() })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">NGO Darpan ID</label>
                    <Input value={orgForm.darpan_id || ""} onChange={(e) => setOrgForm({ ...orgForm, darpan_id: e.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Section 12A Number</label>
                    <Input value={orgForm.section_12a_number || ""} onChange={(e) => setOrgForm({ ...orgForm, section_12a_number: e.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Section 80G Number</label>
                    <Input value={orgForm.section_80g_number || ""} onChange={(e) => setOrgForm({ ...orgForm, section_80g_number: e.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">FCRA Number (If Applicable)</label>
                    <Input value={orgForm.fcra_number || ""} onChange={(e) => setOrgForm({ ...orgForm, fcra_number: e.target.value })} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Authorized Representative</label>
                    <Input value={orgForm.authorized_representative || ""} onChange={(e) => setOrgForm({ ...orgForm, authorized_representative: e.target.value })} />
                  </div>

                  <div className="sm:col-span-2 space-y-2 rounded-2xl bg-[#faf8f2] p-4 text-xs dark:bg-[#0b1411]">
                    <p className="font-bold">Activation Gates (Live Mode Safeguards)</p>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={orgForm.merchant_verified} onChange={(e) => setOrgForm({ ...orgForm, merchant_verified: e.target.checked })} />
                      Razorpay Merchant KYC &amp; NGO Bank Account Verified
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={orgForm.compliance_verified} onChange={(e) => setOrgForm({ ...orgForm, compliance_verified: e.target.checked })} />
                      Legal Registration, PAN &amp; Policy Review Completed
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={orgForm.tax_deduction_enabled} onChange={(e) => setOrgForm({ ...orgForm, tax_deduction_enabled: e.target.checked })} />
                      Enable Section 80G Tax Deduction Receipts (Only after valid approval)
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={orgForm.foreign_donations_enabled} onChange={(e) => setOrgForm({ ...orgForm, foreign_donations_enabled: e.target.checked })} />
                      Enable Foreign Contributions (Requires active FCRA &amp; FCRA Bank Account)
                    </label>
                  </div>

                  <Button type="submit" className="sm:col-span-2">
                    <RefreshCw className="h-4 w-4" /> Save Compliance Configuration
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
