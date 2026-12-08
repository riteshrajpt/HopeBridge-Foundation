import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function PATCH(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "FINANCE_ADMIN"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  if (!body?.id) {
    return NextResponse.json({ error: "Organization id required" }, { status: 400 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const allowedFields = {
    legal_name: body.legal_name,
    display_name: body.display_name,
    registration_number: body.registration_number,
    organization_type: body.organization_type,
    pan_number: body.pan_number,
    registered_address: body.registered_address,
    city: body.city,
    state: body.state,
    pincode: body.pincode,
    authorized_representative: body.authorized_representative,
    email: body.email,
    phone: body.phone,
    whatsapp_number: body.whatsapp_number,
    darpan_id: body.darpan_id,
    fcra_number: body.fcra_number,
    section_12a_number: body.section_12a_number,
    section_80g_number: body.section_80g_number,
    tax_deduction_enabled: Boolean(body.tax_deduction_enabled),
    foreign_donations_enabled: Boolean(body.foreign_donations_enabled),
    merchant_verified: Boolean(body.merchant_verified),
    compliance_verified: Boolean(body.compliance_verified),
    last_financial_update: new Date().toISOString(),
  };

  const { data, error } = await supabaseAdmin
    .from("organizations")
    .update(allowedFields)
    .eq("id", body.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: "ORGANIZATION_COMPLIANCE_UPDATED",
    resourceType: "organization",
    resourceId: body.id,
    ip: getClientIp(request),
    newState: {
      merchant_verified: allowedFields.merchant_verified,
      compliance_verified: allowedFields.compliance_verified,
      foreign_donations_enabled: allowedFields.foreign_donations_enabled,
    },
  });

  return NextResponse.json({ organization: data });
}
