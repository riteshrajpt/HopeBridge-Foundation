import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "CAMPAIGN_MANAGER"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.id) {
    return NextResponse.json({ error: "Metric id is required" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data, error } = await supabaseAdmin
    .from("impact_metrics")
    .update({
      value_number: Math.max(0, Number(body.value_number || 0)),
      is_configured: Boolean(body.is_configured),
      is_verified: Boolean(body.is_verified),
      last_verified_at: body.is_verified ? new Date().toISOString() : null,
      updated_by: admin.id,
    })
    .eq("id", body.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "IMPACT_METRIC_UPDATED",
    resourceType: "impact_metric",
    resourceId: body.id,
    ip: getClientIp(request),
    newState: data,
  });

  return NextResponse.json({ metric: data });
}
