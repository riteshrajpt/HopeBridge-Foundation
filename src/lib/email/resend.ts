import { Resend } from "resend";
import { formatInrFromPaise } from "@/lib/utils";
import { getAppUrl } from "@/lib/env";

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export async function sendDonationConfirmationEmail(params: {
  to: string;
  donorName: string;
  amountPaise: number;
  campaignTitle: string;
  receiptNumber: string;
  receiptDownloadUrl: string;
  taxDeductionEligible: boolean;
}): Promise<{ sent: boolean; id?: string }> {
  const resend = getResend();
  const from =
    process.env.EMAIL_FROM || "HopeBridge Foundation <donations@example.org>";

  if (!resend) {
    return { sent: false };
  }

  const amountLabel = formatInrFromPaise(params.amountPaise);
  const appUrl = getAppUrl();

  try {
    const { data, error } = await resend.emails.send({
      from,
      to: [params.to],
      subject: `Thank you for your verified donation of ${amountLabel} (${params.receiptNumber})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
          <div style="background: #065f46; padding: 24px; color: #ffffff; border-radius: 12px 12px 0 0;">
            <h1 style="margin: 0; font-size: 20px;">HopeBridge Foundation</h1>
            <p style="margin: 6px 0 0; font-size: 13px; color: #fde68a;">Verified Donation Acknowledgment</p>
          </div>
          <div style="padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
            <p>Dear ${params.donorName},</p>
            <p>Thank you for your generous contribution of <strong>${amountLabel}</strong> toward <strong>${params.campaignTitle}</strong>.</p>
            <p><strong>Receipt Number:</strong> ${params.receiptNumber}<br/>
            <strong>Status:</strong> Verified &amp; Reconciled</p>
            <p style="margin: 20px 0;">
              <a href="${params.receiptDownloadUrl}" style="background: #065f46; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">Download PDF Receipt</a>
            </p>
            <p style="font-size: 12px; color: #6b7280;">
              ${
                params.taxDeductionEligible
                  ? "This donation is eligible for Section 80G tax deduction as per applicable Indian Income Tax rules."
                  : "Note: This email confirms receipt of your contribution. Section 80G tax-deduction certificates are issued only when active organizational approval is verified."
              }
            </p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;"/>
            <p style="font-size: 12px; color: #6b7280;">
              View our <a href="${appUrl}/transparency">Public Financial Transparency Dashboard</a>.
            </p>
          </div>
        </div>
      `,
    });

    if (error) return { sent: false };
    return { sent: true, id: data?.id };
  } catch {
    return { sent: false };
  }
}
