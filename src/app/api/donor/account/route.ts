import { NextResponse } from "next/server";
import { getAuthenticatedProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  if (body?.requestDeletion === true) {
    await supabaseAdmin
      .from("profiles")
      .update({ deletion_requested_at: new Date().toISOString() })
      .eq("id", profile.id);

    await recordAuditLog({
      actorId: profile.id,
      actorRole: profile.roleName,
      action: "ACCOUNT_DELETION_REQUESTED",
      resourceType: "profile",
      resourceId: profile.id,
      ip: getClientIp(request),
    });

    return NextResponse.json({ deletionRequested: true });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body?.fullName === "string") updates.full_name = body.fullName.trim();
  if (typeof body?.phone === "string") updates.phone = body.phone.trim();
  if (typeof body?.communicationOptIn === "boolean") {
    updates.communication_opt_in = body.communicationOptIn;
  }
  if (body?.preferredLanguage === "en" || body?.preferredLanguage === "hi") {
    updates.preferred_language = body.preferredLanguage;
  }

  await supabaseAdmin.from("profiles").update(updates).eq("id", profile.id);
  return NextResponse.json({ updated: true });
}
