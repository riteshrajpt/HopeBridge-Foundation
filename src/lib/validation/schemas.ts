import { z } from "zod";
import {
  INDIAN_PHONE_REGEX,
  PAN_REGEX,
  marketingAttributionSchema,
  createDonationOrderSchema,
  verifyDonationPaymentSchema,
  createRecurringDonationSchema,
  cancelRecurringDonationSchema,
} from "@/lib/validation/donation-schemas";

export * from "@/lib/validation/donation-schemas";

// Backwards-compatible aliases used across API routes & tests
export const attributionSchema = marketingAttributionSchema;
export const createOrderSchema = createDonationOrderSchema;
export const verifyPaymentSchema = verifyDonationPaymentSchema;
export const createSubscriptionSchema = createRecurringDonationSchema;
export const cancelSubscriptionSchema = cancelRecurringDonationSchema;
export { INDIAN_PHONE_REGEX, PAN_REGEX };

export const campaignCreateSchema = z.object({
  title: z.string().trim().min(5).max(180),
  titleHi: z.string().trim().max(220).optional(),
  subtitle: z.string().trim().max(240).optional(),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  causeId: z.string().uuid().nullable().optional(),
  summary: z.string().trim().min(20).max(500),
  description: z.string().trim().min(40).max(8000),
  beneficiarySummary: z.string().trim().max(400).optional(),
  location: z.string().trim().max(150).optional(),
  coverImageUrl: z.string().trim().max(500).optional(),
  imageIsIllustrative: z.boolean().default(true),
  goalAmountInr: z.number().min(1000).max(100_000_000),
  allowRecurring: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

export const volunteerApplicationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => INDIAN_PHONE_REGEX.test(val.replace(/^\+91/, "")),
      "Enter a valid 10-digit Indian mobile number"
    ),
  city: z.string().trim().min(2).max(100),
  areasOfInterest: z
    .array(z.string().min(2))
    .min(1, "Select at least one area of interest"),
  availability: z.string().trim().min(2).max(120),
  skills: z.string().trim().min(2).max(500),
  message: z.string().trim().max(1000).optional(),
  websiteHp: z.string().max(0).optional(),
});

export const contactMessageSchema = z.object({
  inquiryType: z
    .enum(["GENERAL", "GRIEVANCE", "CORPORATE_PARTNERSHIP", "DONOR_QUERY"])
    .default("GENERAL"),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(20).optional(),
  organizationName: z.string().trim().max(160).optional(),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(3000),
  websiteHp: z.string().max(0).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email().max(180),
  preferredLanguage: z.enum(["en", "hi"]).default("en"),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: "Explicit consent is required to subscribe" }),
  }),
  websiteHp: z.string().max(0).optional(),
});

export const expenseSchema = z.object({
  campaignId: z.string().uuid().nullable().optional(),
  fundSource: z.enum(["CAMPAIGN_RESTRICTED", "UNRESTRICTED"]),
  category: z.enum([
    "PROGRAM",
    "ADMINISTRATIVE",
    "SALARY",
    "MARKETING",
    "OPERATING",
  ]),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(1000),
  vendorName: z.string().trim().max(140).optional(),
  amountInr: z.number().min(1).max(100_000_000),
  invoiceNumber: z.string().trim().max(80).optional(),
  expenseDate: z.string().optional(),
});
