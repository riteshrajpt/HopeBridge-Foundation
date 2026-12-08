import { Badge, Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export function LegalDocument({
  title,
  lastUpdated = "Draft Template — Legal Review Required",
  sections,
}: {
  title: string;
  lastUpdated?: string;
  sections: { heading: string; body: string[] }[];
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-3">
        <Badge variant="gold">Draft Policy — Requires Legal Counsel Review</Badge>
        <h1 className="text-3xl font-extrabold text-emerald-950 sm:text-4xl dark:text-emerald-50">
          {title}
        </h1>
        <p className="text-xs text-gray-500">{lastUpdated}</p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/40 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Important Notice:</strong> Bracketed placeholders (e.g.,{" "}
          <code>[LEGAL ENTITY NAME]</code>, <code>[REGISTERED ADDRESS]</code>,{" "}
          <code>[GRIEVANCE OFFICER]</code>) must be populated with verified organizational details and reviewed by qualified Indian legal counsel prior to live fundraising.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-6 p-6 sm:p-8">
          {sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="text-lg font-extrabold text-emerald-950 dark:text-emerald-100">
                {sec.heading}
              </h2>
              {sec.body.map((para, idx) => (
                <p
                  key={idx}
                  className="text-sm leading-relaxed text-gray-700 dark:text-gray-300"
                >
                  {para}
                </p>
              ))}
            </section>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
