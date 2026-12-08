import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { campaignCreateSchema } from "@/lib/validation/schemas";
import { rupeesToPaise } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const admin = await requireAdminProfile();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data } = await supabaseAdmin
    .from("campaigns")
    .select("*, cause:causes(title)")
    .order("created_at", { ascending: false });

  return NextResponse.json({ campaigns: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "CAMPAIGN_MANAGER"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = campaignCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid campaign fields" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const d = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("campaigns")
    .insert({
      title: d.title,
      title_hi: d.titleHi || null,
      subtitle: d.subtitle || null,
      slug: d.slug,
      cause_id: d.causeId || null,
      summary: d.summary,
      description: d.description,
      beneficiary_summary: d.beneficiarySummary || null,
      location: d.location || null,
      cover_image_url: d.coverImageUrl || "/images/cause-food.svg",
      image_is_illustrative: d.imageIsIllustrative,
      goal_amount_paise: rupeesToPaise(d.goalAmountInr),
      status: "PENDING_VERIFICATION",
      verification_status: "UNVERIFIED",
      allow_recurring: d.allowRecurring,
      is_featured: d.isFeatured,
      is_demo_data: false,
      created_by: admin.id,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "CAMPAIGN_CREATED",
    resourceType: "campaign",
    resourceId: data.id,
    ip: getClientIp(request),
    newState: { slug: data.slug, status: data.status },
  });

  return NextResponse.json({ campaign: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "CAMPAIGN_MANAGER"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const id = body?.id as string | undefined;
  const action = body?.action as string | undefined;

  if (!id || !action) {
    return NextResponse.json({ error: "id and action are required" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const updates: Record<string, unknown> = {};
  if (action === "VERIFY_AND_PUBLISH") {
    updates.verification_status = "VERIFIED";
    updates.verified_by = admin.id;
    updates.verified_at = new Date().toISOString();
    updates.status = "ACTIVE";
    updates.published_at = new Date().toISOString();
  } else if (action === "PAUSE") {
    updates.status = "PAUSED";
  } else if (action === "COMPLETE") {
    updates.status = "COMPLETED";
    if (body.completionReportSummary) {
      updates.completion_report_summary = String(body.completionReportSummary);
    }
  } else if (action === "ARCHIVE") {
    updates.status = "ARCHIVED";
  } else {
    return NextResponse.json({ error: "Unsupported campaign action" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("campaigns")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: `CAMPAIGN_${action}`,
    resourceType: "campaign",
    resourceId: id,
    ip: getClientIp(request),
    newState: updates,
  });

  return NextResponse.json({ campaign: data });
}
