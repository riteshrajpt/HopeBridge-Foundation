import { describe, expect, it } from "vitest";
import {
  calculateProgressPercent,
  formatInrFromPaise,
  getIndianFinancialYear,
  maskPan,
} from "@/lib/utils";
import { generateDonationReceiptPdf } from "@/lib/receipts/pdf";

describe("Financial Utilities & PDF Receipt Generation", () => {
  it("formats INR accurately from integer paise", () => {
    expect(formatInrFromPaise(100000)).toBe("₹1,000");
    expect(formatInrFromPaise(50000)).toBe("₹500");
  });

  it("computes Indian financial year correctly", () => {
    expect(getIndianFinancialYear(new Date("2026-04-15"))).toBe("2026-27");
    expect(getIndianFinancialYear(new Date("2026-02-10"))).toBe("2025-26");
  });

  it("masks PAN numbers safely", () => {
    expect(maskPan("abcde1234f")).toBe("AB******4F");
    expect(maskPan("invalid")).toBeNull();
  });

  it("clamps campaign progress percentage between 0 and 100", () => {
    expect(calculateProgressPercent(25000, 100000)).toBe(25);
    expect(calculateProgressPercent(150000, 100000)).toBe(100);
    expect(calculateProgressPercent(0, 0)).toBe(0);
  });

  it("generates a valid PDF donation acknowledgment", async () => {
    const pdfBytes = await generateDonationReceiptPdf({
      receiptNumber: "RCPT-2026-AB12CD",
      financialYear: "2026-27",
      issuedAt: "2026-12-07T09:00:00Z",
      organizationName: "HopeBridge Foundation",
      organizationAddress: "New Delhi, India",
      taxDeductionEligible: false,
      donorName: "Priya Menon",
      donorEmail: "priya@example.com",
      campaignTitle: "Nourish Communities",
      amountPaise: 100000,
      paymentId: "pay_Test123",
      paymentMethod: "upi",
      receiptReference: "HBF-2026-AB12CD",
    });

    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("utf8");
    expect(header).toBe("%PDF-");
    expect(pdfBytes.length).toBeGreaterThan(1000);
  });
});
