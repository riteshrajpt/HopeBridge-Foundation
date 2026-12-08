import crypto from "crypto";
import Razorpay from "razorpay";
import {
  isForeignDonationsEnabled,
  isPaymentsEnabled,
} from "@/lib/env";

let razorpayInstance: Razorpay | null = null;

export function getRazorpayClient(): Razorpay | null {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return null;
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  return razorpayInstance;
}

/**
 * Constant-time HMAC SHA-256 verification for Razorpay Checkout payment signature:
 * expected = HMAC_SHA256(order_id + "|" + payment_id, RAZORPAY_KEY_SECRET)
 */
export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret?: string;
}): boolean {
  const secret = params.secret ?? process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !params.orderId || !params.paymentId || !params.signature) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(params.signature.trim(), "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Constant-time HMAC SHA-256 verification for Razorpay Webhooks over the
 * unmodified raw request body.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret = params.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !params.rawBody || !params.signature) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(params.rawBody, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const providedBuf = Buffer.from(params.signature.trim(), "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export interface EligibilityCheckResult {
  allowed: boolean;
  reason?: string;
  code?: string;
}

/**
 * Enforces India FCRA compliance:
 * Foreign-source donations remain blocked unless BOTH environment configuration
 * and organization FCRA compliance flags are verified.
 * Relies on explicit donor citizenship/source eligibility rather than IP/currency alone.
 */
export function evaluateForeignDonationEligibility(params: {
  isIndianCitizen: boolean;
  citizenshipCountry: string;
  orgForeignDonationsEnabled: boolean;
  orgFcraNumber?: string | null;
  orgFcraValidUntil?: string | null;
}): EligibilityCheckResult {
  const country = params.citizenshipCountry.trim().toUpperCase();
  const isForeignSource = !params.isIndianCitizen || country !== "IN";

  if (!isForeignSource) {
    return { allowed: true };
  }

  const envEnabled = isForeignDonationsEnabled();
  const hasFcraNumber = Boolean(params.orgFcraNumber && params.orgFcraNumber.trim().length > 3);
  const fcraNotExpired =
    !params.orgFcraValidUntil || new Date(params.orgFcraValidUntil) > new Date();

  if (!envEnabled || !params.orgForeignDonationsEnabled || !hasFcraNumber || !fcraNotExpired) {
    return {
      allowed: false,
      code: "FOREIGN_CONTRIBUTION_BLOCKED",
      reason:
        "Foreign-source contributions are currently disabled pending verified FCRA registration and designated FCRA banking setup.",
    };
  }

  return { allowed: true };
}

/**
 * Checks whether payments are enabled and gateway credentials are configured.
 */
export function evaluatePaymentActivationSafeguard(params: {
  orgMerchantVerified?: boolean;
  orgComplianceVerified?: boolean;
  keyId?: string;
}): EligibilityCheckResult {
  if (!isPaymentsEnabled()) {
    return {
      allowed: false,
      code: "PAYMENTS_DISABLED",
      reason:
        "Online donation collection is currently in compliance preview mode (PAYMENTS_ENABLED=false).",
    };
  }

  const keyId = params.keyId ?? process.env.RAZORPAY_KEY_ID ?? "";

  if (!keyId) {
    return {
      allowed: false,
      code: "GATEWAY_NOT_CONFIGURED",
      reason: "Razorpay gateway credentials are not configured on the server.",
    };
  }

  return { allowed: true };
}
