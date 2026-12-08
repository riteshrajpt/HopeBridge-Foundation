import { NextResponse } from "next/server";
import { cancelSubscriptionSchema } from "@/lib/validation/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getRazorpayClient } from "@/lib/razorpay/server";
import { getAuthenticatedProfile, ADMIN_ROLES, AdminRoleName } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = cancelSubscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cancellation request" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const razorpay = getRazorpayClient();

  if (!supabaseAdmin || !razorpay) {
    return NextResponse.json(
      { error: "Backend or payment gateway unavailable" },
      { status: 503 }
    );
  }

  const { data: sub } = await supabaseAdmin
    .from("recurring_donations")
    .select("*")
    .eq("razorpay_subscription_id", parsed.data.subscriptionId)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
  }

  const isAdmin = ADMIN_ROLES.includes(profile.roleName as AdminRoleName);
  if (sub.user_id !== profile.id && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await razorpay.subscriptions.cancel(parsed.data.subscriptionId, false);

  await supabaseAdmin
    .from("recurring_donations")
    .update({
      status: "CANCELLED",
      cancelled_at: new Date().toISOString(),
    })
    .eq("id", sub.id);

  await recordAuditLog({
    actorId: profile.id,
    actorRole: profile.roleName,
    action: "SUBSCRIPTION_CANCELLED",
    resourceType: "recurring_donation",
    resourceId: sub.id,
    ip: getClientIp(request),
    newState: { reason: parsed.data.reason || "Cancelled by user" },
  });

  return NextResponse.json({ cancelled: true, subscriptionId: parsed.data.subscriptionId });
}
