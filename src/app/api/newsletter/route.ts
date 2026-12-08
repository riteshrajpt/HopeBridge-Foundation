import { NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit({
    key: `newsletter:${ip}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid newsletter subscription" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Backend not configured yet." },
      { status: 503 }
    );
  }

  const { error } = await supabaseAdmin.from("newsletter_subscribers").upsert(
    {
      email: parsed.data.email.toLowerCase(),
      preferred_language: parsed.data.preferredLanguage,
      consent_given: true,
      consent_at: new Date().toISOString(),
      unsubscribed_at: null,
    },
    { onConflict: "email" }
  );

  if (error) {
    return NextResponse.json(
      { error: "Unable to subscribe right now." },
      { status: 500 }
    );
  }

  return NextResponse.json({ subscribed: true }, { status: 201 });
}
