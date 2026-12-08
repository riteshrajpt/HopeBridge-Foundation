import { NextResponse } from "next/server";
import { contactMessageSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit({
    key: `contact:${ip}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please try again shortly." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = contactMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid inquiry" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "Supabase backend not configured yet." },
      { status: 503 }
    );
  }

  const d = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("contact_messages")
    .insert({
      inquiry_type: d.inquiryType,
      full_name: d.fullName,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      organization_name: d.organizationName || null,
      subject: d.subject,
      message: d.message,
      status: "OPEN",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Unable to submit message." },
      { status: 500 }
    );
  }

  return NextResponse.json({ submitted: true, ticketId: data.id }, { status: 201 });
}
