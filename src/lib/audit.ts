import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { hashIp } from "@/lib/utils";

export async function recordAuditLog(params: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  previousState?: unknown;
  newState?: unknown;
}) {
  const admin = createSupabaseAdminClient();
  if (!admin) return;

  try {
    await admin.from("audit_logs").insert({
      actor_id: params.actorId ?? null,
      actor_role: params.actorRole ?? "SYSTEM",
      action: params.action,
      resource_type: params.resourceType,
      resource_id: params.resourceId ?? null,
      ip_hash: params.ip ? hashIp(params.ip) : null,
      user_agent: params.userAgent ? params.userAgent.slice(0, 240) : null,
      previous_state: params.previousState ?? null,
      new_state: params.newState ?? null,
    });
  } catch {
    // Audit log persistence failure should not mask client validation responses
  }
}
