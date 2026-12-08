import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function formatPdfInr(paise: number): string {
  const rupees = Number(paise) / 100;
  return `INR ${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees)}`;
}

export interface ReceiptPdfInput {
  receiptNumber: string;
  financialYear: string;
  issuedAt: string;
  organizationName: string;
  organizationAddress: string;
  registrationNumber?: string | null;
  panNumber?: string | null;
  section80gNumber?: string | null;
  taxDeductionEligible: boolean;
  donorName: string;
  donorEmail: string;
  donorPanMasked?: string | null;
  campaignTitle: string;
  amountPaise: number;
  paymentId: string;
  paymentMethod?: string | null;
  receiptReference: string;
}

export async function generateDonationReceiptPdf(
  data: ReceiptPdfInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const emerald = rgb(0.024, 0.373, 0.275); // #065f46
  const cream = rgb(0.988, 0.976, 0.945);
  const slate = rgb(0.2, 0.24, 0.29);
  const muted = rgb(0.45, 0.49, 0.54);
  const border = rgb(0.84, 0.87, 0.85);

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: height - 125,
    width,
    height: 125,
    color: emerald,
  });

  page.drawText(data.organizationName, {
    x: 48,
    y: height - 55,
    size: 20,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(
    data.taxDeductionEligible
      ? "DONATION RECEIPT & SECTION 80G ACKNOWLEDGMENT"
      : "VERIFIED DONATION ACKNOWLEDGMENT RECEIPT",
    {
      x: 48,
      y: height - 80,
      size: 10.5,
      font: fontBold,
      color: rgb(0.93, 0.84, 0.55),
    }
  );

  page.drawText(data.organizationAddress, {
    x: 48,
    y: height - 102,
    size: 9,
    font: fontRegular,
    color: rgb(0.88, 0.94, 0.91),
  });

  // Receipt Meta Box
  page.drawRectangle({
    x: 48,
    y: height - 210,
    width: width - 96,
    height: 64,
    color: cream,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText(`Receipt No: ${data.receiptNumber}`, {
    x: 64,
    y: height - 170,
    size: 10.5,
    font: fontBold,
    color: slate,
  });
  page.drawText(`Financial Year: ${data.financialYear}`, {
    x: 64,
    y: height - 190,
    size: 9.5,
    font: fontRegular,
    color: muted,
  });
  page.drawText(`Date: ${new Date(data.issuedAt).toLocaleDateString("en-IN")}`, {
    x: 340,
    y: height - 170,
    size: 10,
    font: fontBold,
    color: slate,
  });
  page.drawText(`Reference: ${data.receiptReference}`, {
    x: 340,
    y: height - 190,
    size: 9.5,
    font: fontRegular,
    color: muted,
  });

  // Details Table
  const rows: [string, string][] = [
    ["Donor Name", data.donorName],
    ["Donor Email", data.donorEmail],
    ...(data.donorPanMasked ? [["Donor PAN (Masked)", data.donorPanMasked] as [string, string]] : []),
    ["Cause / Campaign Supported", data.campaignTitle],
    ["Contribution Amount (INR)", formatPdfInr(data.amountPaise)],
    ["Payment Gateway Reference", data.paymentId],
    ["Payment Method", (data.paymentMethod || "Online (Razorpay)").toUpperCase()],
    ["Verification Status", "Verified & Reconciled"],
  ];

  let y = height - 250;
  page.drawText("Contribution Details", {
    x: 48,
    y,
    size: 13,
    font: fontBold,
    color: emerald,
  });

  y -= 24;
  for (const [label, value] of rows) {
    page.drawLine({
      start: { x: 48, y: y - 8 },
      end: { x: width - 48, y: y - 8 },
      thickness: 0.7,
      color: border,
    });
    page.drawText(label, {
      x: 48,
      y,
      size: 10,
      font: fontBold,
      color: muted,
    });
    page.drawText(value.slice(0, 68), {
      x: 235,
      y,
      size: 10,
      font: fontRegular,
      color: slate,
    });
    y -= 28;
  }

  // Organization & Regulatory Disclosure Box
  y -= 16;
  page.drawRectangle({
    x: 48,
    y: y - 105,
    width: width - 96,
    height: 105,
    color: rgb(0.97, 0.98, 0.97),
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText("Regulatory & Tax Disclosure", {
    x: 64,
    y: y - 22,
    size: 10.5,
    font: fontBold,
    color: emerald,
  });

  const regText = `Registration: ${data.registrationNumber || "Pending Configuration"}  |  Organization PAN: ${data.panNumber || "Pending Configuration"}`;
  page.drawText(regText, {
    x: 64,
    y: y - 42,
    size: 9,
    font: fontRegular,
    color: slate,
  });

  const taxNotice = data.taxDeductionEligible && data.section80gNumber
    ? `Eligible under Section 80G (${data.section80gNumber}). Retain this receipt for your Income Tax filings.`
    : "Notice: This document is a verified payment acknowledgment. Section 80G tax-deduction certificates are issued only once valid approval is active and verified.";

  page.drawText(taxNotice.slice(0, 95), {
    x: 64,
    y: y - 62,
    size: 8.5,
    font: fontRegular,
    color: muted,
  });
  if (taxNotice.length > 95) {
    page.drawText(taxNotice.slice(95, 190), {
      x: 64,
      y: y - 76,
      size: 8.5,
      font: fontRegular,
      color: muted,
    });
  }

  // Footer
  page.drawText(
    "Generated electronically by HopeBridge Foundation. No signature required.",
    {
      x: 48,
      y: 48,
      size: 8.5,
      font: fontRegular,
      color: muted,
    }
  );

  return await pdfDoc.save();
}
