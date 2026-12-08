import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(request: Request) {
  const admin = await requireAdminProfile([
    "SUPER_ADMIN",
    "VOLUNTEER_COORDINATOR",
  ]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const id = body?.id as string | undefined;
  const status = body?.status as string | undefined;

  if (!id || !status) {
    return NextResponse.json({ error: "id and status are required" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data, error } = await supabaseAdmin
    .from("volunteer_applications")
    .update({
      status,
      reviewed_by: admin.id,
      review_notes: body?.reviewNotes ? String(body.reviewNotes) : null,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (status === "APPROVED" && data) {
    await supabaseAdmin.from("volunteers").upsert(
      {
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        city: data.city,
        skills: data.areas_of_interest || [],
        availability: data.availability,
        status: "ACTIVE",
      },
      { onConflict: "email" }
    );
  }

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "VOLUNTEER_APPLICATION_UPDATED",
    resourceType: "volunteer_application",
    resourceId: id,
    ip: getClientIp(request),
    newState: { status },
  });

  return NextResponse.json({ application: data });
}
