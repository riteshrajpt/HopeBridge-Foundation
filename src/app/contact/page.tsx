"use client";

import React, { useState } from "react";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle, Mail, Building2 } from "lucide-react";

export default function ContactPage() {
  const [inquiryType, setInquiryType] = useState<
    "GENERAL" | "DONOR_QUERY" | "GRIEVANCE" | "CORPORATE_PARTNERSHIP"
  >("GENERAL");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [loading, setLoading] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryType,
          fullName,
          email,
          phone: phone || undefined,
          organizationName: organizationName || undefined,
          subject,
          message,
          websiteHp,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to send message.");
      } else {
        setTicketId(json.ticketId);
      }
    } catch {
      setError("Network error while sending message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Badge variant="emerald">Support, CSR &amp; Grievances</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Contact Us &amp; Corporate Partnerships
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Reach our donor support team, submit CSR partnership inquiries, or log an official grievance.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <CardContent className="p-6 sm:p-8">
              {ticketId ? (
                <div className="flex flex-col items-center gap-3 py-8 text-center">
                  <CheckCircle2 className="h-12 w-12 text-emerald-700" />
                  <h2 className="text-xl font-extrabold">Message Logged</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    Reference Ticket ID: <span className="font-mono font-bold">{ticketId}</span>
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <input type="text" className="hidden" tabIndex={-1} value={websiteHp} onChange={(e) => setWebsiteHp(e.target.value)} />
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Inquiry Category</label>
                    <select
                      value={inquiryType}
                      onChange={(e) =>
                        setInquiryType(
                          e.target.value as
                            | "GENERAL"
                            | "DONOR_QUERY"
                            | "GRIEVANCE"
                            | "CORPORATE_PARTNERSHIP"
                        )
                      }
                      className="h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm dark:border-emerald-800/60 dark:bg-[#0d1915]"
                    >
                      <option value="GENERAL">General Inquiry</option>
                      <option value="DONOR_QUERY">Donor Receipt / Payment Query</option>
                      <option value="CORPORATE_PARTNERSHIP">Corporate CSR Partnership</option>
                      <option value="GRIEVANCE">Donor Grievance Redressal</option>
                    </select>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Full Name *</label>
                      <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Email *</label>
                      <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Phone (Optional)</label>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    {inquiryType === "CORPORATE_PARTNERSHIP" && (
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Company / CSR Entity</label>
                        <Input value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Subject *</label>
                    <Input required value={subject} onChange={(e) => setSubject(e.target.value)} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Message *</label>
                    <Textarea required value={message} onChange={(e) => setMessage(e.target.value)} />
                  </div>

                  {error && (
                    <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <Button type="submit" disabled={loading}>
                    {loading ? "Sending..." : "Send Message"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="bg-[#faf8f2] dark:bg-[#111f1a]">
            <CardContent className="space-y-4 p-6 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-emerald-700" />
                <div>
                  <p className="font-bold">Official Email</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">
                    care@hopebridgefoundation.org
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-5 w-5 text-emerald-700" />
                <div>
                  <p className="font-bold">Registered Office</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">
                    [Configure Registered Office Address in Admin Dashboard]
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
