import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminRoleName =
  | "SUPER_ADMIN"
  | "FINANCE_ADMIN"
  | "CAMPAIGN_MANAGER"
  | "VOLUNTEER_COORDINATOR"
  | "AUDITOR";

export const ADMIN_ROLES: AdminRoleName[] = [
  "SUPER_ADMIN",
  "FINANCE_ADMIN",
  "CAMPAIGN_MANAGER",
  "VOLUNTEER_COORDINATOR",
  "AUDITOR",
];

export interface AuthenticatedProfile {
  id: string;
  email: string;
  fullName: string | null;
  roleName: string;
  mfaEnabled: boolean;
}

export async function getAuthenticatedProfile(): Promise<AuthenticatedProfile | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createSupabaseAdminClient();
  const client = admin ?? supabase;

  const { data: profile } = await client
    .from("profiles")
    .select("id, email, full_name, mfa_enabled, roles(name)")
    .eq("id", user.id)
    .maybeSingle();

  const roleObj = Array.isArray(profile?.roles)
    ? (profile?.roles[0] as { name?: string } | undefined)
    : (profile?.roles as unknown as { name?: string } | null | undefined);

  return {
    id: user.id,
    email: profile?.email || user.email || "",
    fullName: profile?.full_name || null,
    roleName: roleObj?.name || "DONOR",
    mfaEnabled: Boolean(profile?.mfa_enabled),
  };
}

export async function requireAdminProfile(
  allowedRoles: AdminRoleName[] = ADMIN_ROLES
): Promise<AuthenticatedProfile | null> {
  const profile = await getAuthenticatedProfile();
  if (!profile) return null;
  if (!allowedRoles.includes(profile.roleName as AdminRoleName)) {
    return null;
  }
  return profile;
}
