import crypto from "crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const fromMock = vi.fn();
const paymentsFetchMock = vi.fn();
const ordersCreateMock = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseAdminClient: () => ({
    from: fromMock,
    rpc: rpcMock,
  }),
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: null } }) },
  }),
}));

vi.mock("@/lib/razorpay/server", async () => {
  const actual = await vi.importActual<typeof import("@/lib/razorpay/server")>(
    "@/lib/razorpay/server"
  );
  return {
    ...actual,
    getRazorpayClient: () => ({
      orders: { create: ordersCreateMock },
      payments: { fetch: paymentsFetchMock },
    }),
  };
});

vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth/session")>(
    "@/lib/auth/session"
  );
  return {
    ...actual,
    getAuthenticatedProfile: async () => null,
    requireAdminProfile: async () => null,
  };
});

import { POST as verifyDonation } from "@/app/api/donations/verify/route";
import { POST as razorpayWebhook } from "@/app/api/webhooks/razorpay/route";
import { GET as exportDonors } from "@/app/api/admin/donors/export/route";

describe("Payment Verification, Webhook Idempotency & Authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RAZORPAY_KEY_SECRET = "secret_unit_test";
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_unit_test";
  });

  it("rejects invalid payment signature in POST /api/donations/verify", async () => {
    const req = new Request("http://localhost:3000/api/donations/verify", {
      method: "POST",
      body: JSON.stringify({
        donationId: "11111111-1111-4111-8111-111111111111",
        razorpay_order_id: "order_ABC123",
        razorpay_payment_id: "pay_XYZ789",
        razorpay_signature: "invalid_signature_value_123456",
      }),
    });

    const res = await verifyDonation(req);
    expect(res.status).toBe(400);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejects payment amount mismatches against Razorpay payment fetch", async () => {
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ789";
    const sig = crypto
      .createHmac("sha256", "secret_unit_test")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    fromMock.mockImplementation((table: string) => {
      if (table === "donations") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "11111111-1111-4111-8111-111111111111",
                  amount_paise: 100000,
                  receipt_reference: "HBF-2026-111111",
                },
              }),
            }),
          }),
        };
      }
      if (table === "payment_orders") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { razorpay_order_id: orderId, amount_paise: 100000 },
                }),
              }),
            }),
          }),
        };
      }
      return { insert: async () => ({}) };
    });

    paymentsFetchMock.mockResolvedValue({
      id: paymentId,
      order_id: orderId,
      currency: "INR",
      amount: 50000, // tampered mismatch
      status: "captured",
    });

    const req = new Request("http://localhost:3000/api/donations/verify", {
      method: "POST",
      body: JSON.stringify({
        donationId: "11111111-1111-4111-8111-111111111111",
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig,
      }),
    });

    const res = await verifyDonation(req);
    expect(res.status).toBe(400);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("ignores duplicate processed webhooks idempotently", async () => {
    const rawBody = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: "pay_1", order_id: "order_1", amount: 50000 } } },
    });
    const sig = crypto
      .createHmac("sha256", "whsec_unit_test")
      .update(rawBody, "utf8")
      .digest("hex");

    fromMock.mockImplementation((table: string) => {
      if (table === "webhook_events") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: "w1", processing_status: "PROCESSED" },
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": "evt_duplicate_1",
      },
      body: rawBody,
    });

    const res = await razorpayWebhook(req);
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.status).toBe("already_processed");
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("blocks unauthorized donor CSV exports (403)", async () => {
    const req = new Request("http://localhost:3000/api/admin/donors/export");
    const res = await exportDonors(req);
    expect(res.status).toBe(403);
  });
});
