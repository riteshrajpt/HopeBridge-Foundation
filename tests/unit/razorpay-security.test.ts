import crypto from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  evaluateForeignDonationEligibility,
  evaluatePaymentActivationSafeguard,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay/server";

describe("Razorpay Cryptographic Verification & Compliance Safeguards", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("verifies valid Razorpay payment signatures via HMAC SHA-256", () => {
    const secret = "test_secret_key_123";
    const orderId = "order_Test12345";
    const paymentId = "pay_Test98765";
    const signature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({ orderId, paymentId, signature, secret })
    ).toBe(true);
  });

  it("rejects tampered or mismatched Razorpay payment signatures", () => {
    const secret = "test_secret_key_123";
    expect(
      verifyRazorpayPaymentSignature({
        orderId: "order_Test12345",
        paymentId: "pay_Test98765",
        signature: "0".repeat(64),
        secret,
      })
    ).toBe(false);
  });

  it("verifies raw-body Razorpay webhook signatures", () => {
    const webhookSecret = "whsec_test_123";
    const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });
    const sig = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody, "utf8")
      .digest("hex");

    expect(
      verifyRazorpayWebhookSignature({
        rawBody,
        signature: sig,
        webhookSecret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayWebhookSignature({
        rawBody: rawBody + " ",
        signature: sig,
        webhookSecret,
      })
    ).toBe(false);
  });

  it("blocks foreign-source contributions when FCRA is disabled or unverified", () => {
    process.env.FOREIGN_DONATIONS_ENABLED = "false";
    const blocked = evaluateForeignDonationEligibility({
      isIndianCitizen: false,
      citizenshipCountry: "US",
      orgForeignDonationsEnabled: false,
      orgFcraNumber: null,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.code).toBe("FOREIGN_CONTRIBUTION_BLOCKED");

    const domestic = evaluateForeignDonationEligibility({
      isIndianCitizen: true,
      citizenshipCountry: "IN",
      orgForeignDonationsEnabled: false,
      orgFcraNumber: null,
    });
    expect(domestic.allowed).toBe(true);
  });

  it("allows configured live or test payments when PAYMENTS_ENABLED=true and blocks when disabled", () => {
    process.env.PAYMENTS_ENABLED = "false";
    const disabled = evaluatePaymentActivationSafeguard({
      keyId: "rzp_live_examplekey",
    });
    expect(disabled.allowed).toBe(false);
    expect(disabled.code).toBe("PAYMENTS_DISABLED");

    process.env.PAYMENTS_ENABLED = "true";
    process.env.PAYMENT_MODE = "live";
    const allowedLive = evaluatePaymentActivationSafeguard({
      orgMerchantVerified: false,
      orgComplianceVerified: false,
      keyId: "rzp_live_examplekey",
    });
    expect(allowedLive.allowed).toBe(true);

    process.env.PAYMENT_MODE = "test";
    const allowedTest = evaluatePaymentActivationSafeguard({
      keyId: "rzp_test_examplekey",
    });
    expect(allowedTest.allowed).toBe(true);
  });
});
