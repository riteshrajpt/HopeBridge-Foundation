import { NextResponse } from "next/server";
import { requireAdminProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { expenseSchema } from "@/lib/validation/schemas";
import { rupeesToPaise } from "@/lib/utils";
import { recordAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function GET() {
  const admin = await requireAdminProfile([
    "SUPER_ADMIN",
    "FINANCE_ADMIN",
    "AUDITOR",
  ]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const { data } = await supabaseAdmin
    .from("expenses")
    .select("*, campaign:campaigns(title)")
    .order("expense_date", { ascending: false });

  return NextResponse.json({ expenses: data ?? [] });
}

export async function POST(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "FINANCE_ADMIN"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = expenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid expense entry" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  const d = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("expenses")
    .insert({
      campaign_id: d.campaignId || null,
      fund_source: d.fundSource,
      category: d.category,
      title: d.title,
      description: d.description,
      vendor_name: d.vendorName || null,
      amount_paise: rupeesToPaise(d.amountInr),
      invoice_number: d.invoiceNumber || null,
      expense_date: d.expenseDate || new Date().toISOString().slice(0, 10),
      status: "PENDING_APPROVAL",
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
    action: "EXPENSE_CREATED",
    resourceType: "expense",
    resourceId: data.id,
    ip: getClientIp(request),
    newState: { amountPaise: data.amount_paise, category: data.category },
  });

  return NextResponse.json({ expense: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await requireAdminProfile(["SUPER_ADMIN", "FINANCE_ADMIN"]);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const expenseId = body?.expenseId as string | undefined;
  const decision = body?.decision as "APPROVED" | "REJECTED" | undefined;

  if (!expenseId || !decision) {
    return NextResponse.json(
      { error: "expenseId and decision are required" },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Backend not configured" }, { status: 503 });
  }

  await supabaseAdmin.from("expense_approvals").insert({
    expense_id: expenseId,
    approver_id: admin.id,
    decision,
    notes: body?.notes ? String(body.notes) : null,
  });

  const { data, error } = await supabaseAdmin
    .from("expenses")
    .update({ status: decision })
    .eq("id", expenseId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.roleName,
    action: `EXPENSE_${decision}`,
    resourceType: "expense",
    resourceId: expenseId,
    ip: getClientIp(request),
  });

  return NextResponse.json({ expense: data });
}
