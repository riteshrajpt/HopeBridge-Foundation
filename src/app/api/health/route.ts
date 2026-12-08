import { NextResponse } from "next/server";
import {
  getPaymentMode,
  hasRazorpayConfig,
  hasSupabaseConfig,
  isForeignDonationsEnabled,
  isPaymentsEnabled,
  isTaxDeductionReceiptsEnabled,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    supabaseConfigured: hasSupabaseConfig(),
    razorpayConfigured: hasRazorpayConfig(),
    paymentsEnabled: isPaymentsEnabled(),
    paymentMode: getPaymentMode(),
    foreignDonationsEnabled: isForeignDonationsEnabled(),
    taxDeductionReceiptsEnabled: isTaxDeductionReceiptsEnabled(),
  });
}
