import { NextResponse } from "next/server";
import { volunteerApplicationSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit({
    key: `volunteer:${ip}`,
    limit: 10,
    windowMs: 60_000,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait before trying again." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = volunteerApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid volunteer application" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured yet. Configure environment variables to save volunteer applications.",
      },
      { status: 503 }
    );
  }

  const d = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("volunteer_applications")
    .insert({
      full_name: d.fullName,
      email: d.email.toLowerCase(),
      phone: d.phone,
      city: d.city,
      areas_of_interest: d.areasOfInterest,
      availability: d.availability,
      skills: d.skills,
      message: d.message || null,
      status: "NEW",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to save volunteer application." },
      { status: 500 }
    );
  }

  return NextResponse.json({ submitted: true, applicationId: data.id }, { status: 201 });
}
