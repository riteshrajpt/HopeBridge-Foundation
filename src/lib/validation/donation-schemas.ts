import { z } from "zod";

// =============================================================================
// HopeBridge Foundation — Comprehensive Donation Schemas (Zod + TypeScript)
// Covers donor identity, Indian regulatory compliance (PAN / FCRA / 80G),
// Razorpay order creation, payment verification, webhooks, refunds, receipts,
// recurring subscriptions, and Supabase PostgreSQL entity shapes.
// =============================================================================

export const MIN_DONATION_INR = 1;
export const MAX_ONE_TIME_DONATION_INR = 10_000_000; // ₹1 Crore
export const MAX_MONTHLY_DONATION_INR = 500_000; // ₹5 Lakh
export const PRESET_DONATION_AMOUNTS_INR = [
  100, 250, 500, 1000, 2500, 5000,
] as const;

export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export const FUND_TYPES = ["CAMPAIGN", "GENERAL_FUND"] as const;
export const DONATION_FREQUENCIES = ["ONE_TIME", "MONTHLY"] as const;
export const DONATION_STATUSES = [
  "PENDING",
  "AUTHORIZED",
  "VERIFIED",
  "FAILED",
  "REFUNDED",
  "DISPUTED",
] as const;
export const PAYMENT_ORDER_STATUSES = [
  "CREATED",
  "ATTEMPTED",
  "PAID",
  "EXPIRED",
  "FAILED",
] as const;
export const PAYMENT_STATUSES = [
  "CREATED",
  "AUTHORIZED",
  "CAPTURED",
  "FAILED",
  "REFUNDED",
] as const;
export const RECURRING_STATUSES = [
  "CREATED",
  "AUTHENTICATED",
  "ACTIVE",
  "PAUSED",
  "CANCELLED",
  "COMPLETED",
  "HALTED",
] as const;

export function normalizeIndianPhone(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[\s()-]/g, "").trim();
  if (!cleaned) return undefined;
  return cleaned.replace(/^(\+91|91(?=9|8|7|6\d{9})|0(?=\d{10}))/, "");
}

// -----------------------------------------------------------------------------
// 1. Sub-schemas (Attribution, Donor Identity, Compliance, Consent)
// -----------------------------------------------------------------------------
export const marketingAttributionSchema = z
  .object({
    utm_source: z.string().max(120).optional(),
    utm_medium: z.string().max(120).optional(),
    utm_campaign: z.string().max(160).optional(),
    utm_content: z.string().max(160).optional(),
    utm_term: z.string().max(160).optional(),
    fbclid: z.string().max(255).optional(),
    gclid: z.string().max(255).optional(),
    landing_path: z.string().max(300).optional(),
    referrer: z.string().max(500).optional(),
    consent_granted: z.boolean().default(false),
    browser_event_id: z.string().max(128).optional(),
  })
  .optional();

export const donorIdentitySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(120, "Full name must not exceed 120 characters"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(180),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((val) => normalizeIndianPhone(val))
    .refine(
      (val) => !val || INDIAN_PHONE_REGEX.test(val),
      "Enter a valid 10-digit Indian mobile number starting with 6–9"
    ),
  panNumber: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .transform((val) => (val === "" ? undefined : val))
    .refine(
      (val) => !val || PAN_REGEX.test(val),
      "Enter a valid 10-character PAN (e.g. ABCDE1234F)"
    ),
  address: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  city: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  state: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  pincode: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === "" ? undefined : val))
    .refine(
      (val) => !val || INDIAN_PINCODE_REGEX.test(val),
      "Enter a valid 6-digit Indian PIN code"
    ),
});

export const regulatoryDeclarationSchema = z.object({
  isIndianCitizen: z.boolean().default(true),
  citizenshipCountry: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Country code must be at least 2 characters")
    .max(4)
    .default("IN"),
  sourceOfFundsDeclared: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
});

export const consentAndDisclosureSchema = z.object({
  isAnonymousPublic: z.boolean().default(false),
  privacyConsent: z.literal(true, {
    errorMap: () => ({
      message: "You must accept the Privacy Policy to proceed",
    }),
  }),
  marketingConsent: z.boolean().default(false),
  adminFeePolicyAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please acknowledge the fund utilization & fee disclosure",
    }),
  }),
  websiteHp: z.string().max(0, "Bot check failed").optional(),
});

// -----------------------------------------------------------------------------
// 2. Primary Donation Checkout & Order Creation Schema
// -----------------------------------------------------------------------------
export const createDonationOrderSchema = donorIdentitySchema
  .merge(regulatoryDeclarationSchema)
  .merge(consentAndDisclosureSchema)
  .extend({
    campaignId: z.string().uuid("Invalid campaign identifier").nullable().optional(),
    fundType: z.enum(FUND_TYPES).default("CAMPAIGN"),
    frequency: z.enum(DONATION_FREQUENCIES).default("ONE_TIME"),
    amountInr: z
      .number({ invalid_type_error: "Enter a valid donation amount in INR" })
      .min(MIN_DONATION_INR, `Minimum donation amount is ₹${MIN_DONATION_INR}`)
      .max(
        MAX_ONE_TIME_DONATION_INR,
        "Single online donation limit is ₹1,00,00,000"
      ),
    message: z
      .string()
      .trim()
      .max(500, "Message must not exceed 500 characters")
      .optional()
      .transform((val) => (val === "" ? undefined : val)),
    attribution: marketingAttributionSchema,
  })
  .superRefine((data, ctx) => {
    if (data.fundType === "CAMPAIGN" && !data.campaignId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["campaignId"],
        message: "Select a verified campaign or choose General Organization Fund",
      });
    }
    if (!data.isIndianCitizen && data.citizenshipCountry === "IN") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["citizenshipCountry"],
        message: "Specify your country of citizenship (ISO code, e.g. US, UK)",
      });
    }
    if (!data.isIndianCitizen && !data.sourceOfFundsDeclared) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceOfFundsDeclared"],
        message: "Declare the source of funds for foreign-citizen compliance checks",
      });
    }
    if (data.frequency === "MONTHLY" && data.amountInr > MAX_MONTHLY_DONATION_INR) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountInr"],
        message: "Monthly recurring donation limit is ₹5,00,000",
      });
    }
  });

// -----------------------------------------------------------------------------
// 3. Payment Verification, Webhooks, Queries, Subscriptions & Refunds
// -----------------------------------------------------------------------------
export const verifyDonationPaymentSchema = z.object({
  donationId: z.string().uuid("Invalid donation ID"),
  razorpay_order_id: z
    .string()
    .trim()
    .regex(/^order_[A-Za-z0-9]+$/, "Invalid Razorpay order ID format")
    .or(z.string().min(6).max(100)),
  razorpay_payment_id: z
    .string()
    .trim()
    .regex(/^pay_[A-Za-z0-9]+$/, "Invalid Razorpay payment ID format")
    .or(z.string().min(6).max(100)),
  razorpay_signature: z.string().trim().min(16).max(256),
});

export const createRecurringDonationSchema = donorIdentitySchema
  .merge(regulatoryDeclarationSchema)
  .merge(consentAndDisclosureSchema)
  .extend({
    campaignId: z.string().uuid().nullable().optional(),
    amountInr: z
      .number({ invalid_type_error: "Enter a valid monthly amount in INR" })
      .min(MIN_DONATION_INR, `Minimum monthly contribution is ₹${MIN_DONATION_INR}`)
      .max(MAX_MONTHLY_DONATION_INR, "Monthly recurring limit is ₹5,00,000"),
    phone: z
      .string()
      .trim()
      .transform((val) => normalizeIndianPhone(val) || "")
      .refine(
        (val) => INDIAN_PHONE_REGEX.test(val),
        "A valid 10-digit Indian mobile number is required for recurring mandates"
      ),
  })
  .superRefine((data, ctx) => {
    if (!data.isIndianCitizen && data.citizenshipCountry === "IN") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["citizenshipCountry"],
        message: "Specify your country of citizenship",
      });
    }
  });

export const cancelRecurringDonationSchema = z.object({
  subscriptionId: z.string().trim().min(6).max(100),
  reason: z.string().trim().max(300).optional(),
});

export const donationStatusQuerySchema = z
  .object({
    donationId: z.string().uuid().optional(),
    reference: z
      .string()
      .trim()
      .regex(/^HBF-\d{4}-[A-Z0-9]+$/, "Invalid receipt reference format")
      .optional(),
  })
  .refine((d) => Boolean(d.donationId || d.reference), {
    message: "Provide donationId or reference",
  });

export const donationReceiptQuerySchema = z.object({
  receiptNumber: z.string().trim().min(4).max(60),
  token: z.string().trim().min(16).max(128).optional(),
});

export const initiateRefundSchema = z.object({
  donationId: z.string().uuid("Invalid donation ID"),
  reason: z
    .string()
    .trim()
    .min(5, "Provide a refund reason (at least 5 characters)")
    .max(300)
    .default("Donor refund request"),
});

export const razorpayWebhookEnvelopeSchema = z.object({
  event: z.string().min(3).max(100),
  account_id: z.string().optional(),
  created_at: z.number().optional(),
  payload: z.record(z.unknown()),
});

// -----------------------------------------------------------------------------
// 4. Database Entity Schemas (Aligned with Supabase PostgreSQL Tables)
// -----------------------------------------------------------------------------
export const donorRecordSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  full_name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  citizenship_country: z.string(),
  is_indian_citizen: z.boolean(),
  source_of_funds_declared: z.string().nullable(),
  pan_masked: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  pincode: z.string().nullable(),
  communication_opt_in: z.boolean(),
  is_deleted: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const donationRecordSchema = z.object({
  id: z.string().uuid(),
  receipt_reference: z.string(),
  campaign_id: z.string().uuid().nullable(),
  donor_id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  fund_type: z.enum(FUND_TYPES),
  frequency: z.enum(DONATION_FREQUENCIES),
  amount_paise: z.number().int().min(100),
  currency: z.literal("INR"),
  status: z.enum(DONATION_STATUSES),
  is_anonymous_public: z.boolean(),
  message: z.string().nullable(),
  privacy_consent_at: z.string(),
  marketing_consent: z.boolean(),
  is_foreign_source: z.boolean(),
  eligibility_checked: z.boolean(),
  admin_fee_policy_accepted: z.boolean(),
  is_demo_data: z.boolean(),
  verified_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const paymentOrderRecordSchema = z.object({
  id: z.string().uuid(),
  donation_id: z.string().uuid(),
  razorpay_order_id: z.string(),
  amount_paise: z.number().int().positive(),
  currency: z.string(),
  status: z.enum(PAYMENT_ORDER_STATUSES),
  payment_mode: z.enum(["test", "live"]),
  notes: z.record(z.unknown()),
  expires_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const paymentRecordSchema = z.object({
  id: z.string().uuid(),
  donation_id: z.string().uuid(),
  payment_order_id: z.string().uuid().nullable(),
  razorpay_payment_id: z.string(),
  razorpay_signature_verified: z.boolean(),
  method: z.string().nullable(),
  bank_or_vpa_masked: z.string().nullable(),
  gateway_fee_paise: z.number().int().nonnegative(),
  gateway_tax_paise: z.number().int().nonnegative(),
  net_amount_paise: z.number().int().nonnegative(),
  status: z.enum(PAYMENT_STATUSES),
  failure_code: z.string().nullable(),
  failure_description: z.string().nullable(),
  raw_status_verified_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const receiptRecordSchema = z.object({
  id: z.string().uuid(),
  donation_id: z.string().uuid(),
  receipt_number: z.string(),
  financial_year: z.string(),
  receipt_type: z.enum(["ACKNOWLEDGMENT", "80G_CERTIFICATE"]),
  storage_path: z.string().nullable(),
  tax_deduction_eligible: z.boolean(),
  issued_at: z.string(),
  created_at: z.string(),
});

// -----------------------------------------------------------------------------
// 5. Inferred TypeScript Types
// -----------------------------------------------------------------------------
export type CreateDonationOrderInput = z.infer<typeof createDonationOrderSchema>;
export type VerifyDonationPaymentInput = z.infer<typeof verifyDonationPaymentSchema>;
export type CreateRecurringDonationInput = z.infer<typeof createRecurringDonationSchema>;
export type CancelRecurringDonationInput = z.infer<typeof cancelRecurringDonationSchema>;
export type DonationStatusQueryInput = z.infer<typeof donationStatusQuerySchema>;
export type DonationReceiptQueryInput = z.infer<typeof donationReceiptQuerySchema>;
export type InitiateRefundInput = z.infer<typeof initiateRefundSchema>;
export type DonorRecord = z.infer<typeof donorRecordSchema>;
export type DonationRecord = z.infer<typeof donationRecordSchema>;
export type PaymentOrderRecord = z.infer<typeof paymentOrderRecordSchema>;
export type PaymentRecord = z.infer<typeof paymentRecordSchema>;
export type ReceiptRecord = z.infer<typeof receiptRecordSchema>;
