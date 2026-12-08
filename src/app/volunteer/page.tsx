"use client";

import React, { useState } from "react";
import { Badge, Card, CardContent } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle } from "lucide-react";

const INTEREST_AREAS = [
  "Food Distribution",
  "Child Education & Tutoring",
  "Medical Camp Coordination",
  "Elder Care Visits",
  "Environmental Drives",
  "Digital & Fundraising Outreach",
];

export default function VolunteerPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [areas, setAreas] = useState<string[]>(["Food Distribution"]);
  const [availability, setAvailability] = useState("Weekends (4–6 hrs/week)");
  const [skills, setSkills] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHp, setWebsiteHp] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleArea(area: string) {
    setAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/volunteers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          city,
          areasOfInterest: areas,
          availability,
          skills,
          message,
          websiteHp,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to submit volunteer application.");
      } else {
        setDone(true);
      }
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <Badge variant="emerald">Community Action</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          Volunteer With HopeBridge Foundation
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Contribute your time and skills to verified grassroots programs. Applications are reviewed by our Volunteer Coordinator.
        </p>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          {done ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-700" />
              <h2 className="text-xl font-extrabold">Application Received!</h2>
              <p className="max-w-md text-sm text-gray-600 dark:text-gray-300">
                Thank you for stepping forward. Our Volunteer Coordinator will review your details and contact you soon.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <input type="text" className="hidden" tabIndex={-1} value={websiteHp} onChange={(e) => setWebsiteHp(e.target.value)} />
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
                  <label className="mb-1 block text-xs font-semibold">Mobile (10 digits) *</label>
                  <Input type="tel" required placeholder="9876543210" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">City *</label>
                  <Input required placeholder="Delhi / Mumbai / Bengaluru" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold">Areas of Interest *</p>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_AREAS.map((area) => {
                    const selected = areas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => toggleArea(area)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          selected
                            ? "bg-emerald-800 text-white"
                            : "border border-gray-300 text-gray-700 dark:border-emerald-800/60 dark:text-gray-200"
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Availability *</label>
                  <Input required value={availability} onChange={(e) => setAvailability(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Relevant Skills *</label>
                  <Input required placeholder="Teaching, Logistics, First Aid, Media..." value={skills} onChange={(e) => setSkills(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Optional Message</label>
                <Textarea value={message} onChange={(e) => setMessage(e.target.value)} />
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                {loading ? "Submitting..." : "Submit Volunteer Application"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
