import { describe, expect, it } from "vitest";
import {
  createOrderSchema,
  createRecurringDonationSchema,
  donationReceiptQuerySchema,
  donationStatusQuerySchema,
  initiateRefundSchema,
  normalizeIndianPhone,
  razorpayWebhookEnvelopeSchema,
  verifyPaymentSchema,
  volunteerApplicationSchema,
  newsletterSchema,
} from "@/lib/validation/schemas";

describe("Donation Form & Compliance Zod Validation", () => {
  const validPayload = {
    campaignId: "22222222-2222-4222-8222-222222222201",
    fundType: "CAMPAIGN" as const,
    frequency: "ONE_TIME" as const,
    amountInr: 1000,
    fullName: "Ananya Verma",
    email: "ananya@example.com",
    phone: "+91 98765 43210",
    pincode: "110001",
    isIndianCitizen: true,
    citizenshipCountry: "IN",
    isAnonymousPublic: false,
    privacyConsent: true as const,
    marketingConsent: false,
    adminFeePolicyAccepted: true as const,
  };

  it("normalizes and accepts valid domestic INR donation payloads", () => {
    const res = createOrderSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.phone).toBe("9876543210");
      expect(res.data.email).toBe("ananya@example.com");
    }
  });

  it("normalizes Indian phone numbers across formats", () => {
    expect(normalizeIndianPhone("+91 98765-43210")).toBe("9876543210");
    expect(normalizeIndianPhone("09876543210")).toBe("9876543210");
  });

  it("accepts ₹1 minimum donation and rejects amounts below ₹1", () => {
    expect(createOrderSchema.safeParse({ ...validPayload, amountInr: 1 }).success).toBe(true);
    expect(createOrderSchema.safeParse({ ...validPayload, amountInr: 0 }).success).toBe(false);
  });

  it("rejects invalid Indian PAN numbers and invalid pincodes", () => {
    expect(
      createOrderSchema.safeParse({ ...validPayload, panNumber: "INVALID123" })
        .success
    ).toBe(false);
    expect(
      createOrderSchema.safeParse({ ...validPayload, pincode: "012345" }).success
    ).toBe(false);
  });

  it("accepts valid 10-character PAN numbers", () => {
    const res = createOrderSchema.safeParse({
      ...validPayload,
      panNumber: "abcde1234f",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.panNumber).toBe("ABCDE1234F");
    }
  });

  it("requires country and source of funds for non-Indian citizens", () => {
    const missingSource = createOrderSchema.safeParse({
      ...validPayload,
      isIndianCitizen: false,
      citizenshipCountry: "US",
    });
    expect(missingSource.success).toBe(false);

    const completeForeign = createOrderSchema.safeParse({
      ...validPayload,
      isIndianCitizen: false,
      citizenshipCountry: "US",
      sourceOfFundsDeclared: "Personal Savings",
    });
    expect(completeForeign.success).toBe(true);
  });

  it("rejects missing privacy or fee disclosure consent", () => {
    const res = createOrderSchema.safeParse({
      ...validPayload,
      privacyConsent: false,
    });
    expect(res.success).toBe(false);
  });

  it("blocks bot submissions filling the honeypot field", () => {
    const res = createOrderSchema.safeParse({
      ...validPayload,
      websiteHp: "http://spam.example",
    });
    expect(res.success).toBe(false);
  });

  it("validates recurring donations, verification, status, receipt, refund, and webhook schemas", () => {
    expect(
      createRecurringDonationSchema.safeParse({
        amountInr: 500,
        fullName: "Kabir Singh",
        email: "kabir@example.com",
        phone: "9876543210",
        privacyConsent: true,
        adminFeePolicyAccepted: true,
      }).success
    ).toBe(true);

    expect(
      verifyPaymentSchema.safeParse({
        donationId: "22222222-2222-4222-8222-222222222201",
        razorpay_order_id: "order_Test1234",
        razorpay_payment_id: "pay_Test5678",
        razorpay_signature: "a".repeat(64),
      }).success
    ).toBe(true);

    expect(
      donationStatusQuerySchema.safeParse({ reference: "HBF-2026-AB12CD" })
        .success
    ).toBe(true);
    expect(donationStatusQuerySchema.safeParse({}).success).toBe(false);

    expect(
      donationReceiptQuerySchema.safeParse({ receiptNumber: "RCPT-2026-AB12CD" })
        .success
    ).toBe(true);

    expect(
      initiateRefundSchema.safeParse({
        donationId: "22222222-2222-4222-8222-222222222201",
        reason: "Duplicate payment",
      }).success
    ).toBe(true);

    expect(
      razorpayWebhookEnvelopeSchema.safeParse({
        event: "payment.captured",
        payload: { payment: {} },
      }).success
    ).toBe(true);
  });

  it("requires explicit consent for newsletter subscription", () => {
    const invalid = newsletterSchema.safeParse({
      email: "reader@example.com",
      consentGiven: false,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates volunteer application fields", () => {
    const valid = volunteerApplicationSchema.safeParse({
      fullName: "Rohan Nair",
      email: "rohan@example.com",
      phone: "9811122233",
      city: "Mumbai",
      areasOfInterest: ["Food Distribution"],
      availability: "Weekends",
      skills: "Logistics",
    });
    expect(valid.success).toBe(true);
  });
});
