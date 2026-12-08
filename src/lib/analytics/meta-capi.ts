import { sha256Hex } from "@/lib/utils";

/**
 * Meta Conversions API (CAPI) helper.
 * Rules enforced:
 * - Fires ONLY after payment is verified server-side.
 * - Requires user consent_granted === true.
 * - Uses event_id matching browser Pixel eventID to deduplicate.
 * - NEVER transmits medical info, beneficiary data, PAN, or sensitive PII.
 */
export async function sendMetaVerifiedDonationEvent(params: {
  eventId: string;
  amountInr: number;
  email: string;
  phone?: string | null;
  fbclid?: string | null;
  sourceUrl?: string;
  consentGranted: boolean;
}): Promise<{ sent: boolean }> {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const token = process.env.META_CONVERSIONS_API_TOKEN;

  if (!pixelId || !token || !params.consentGranted) {
    return { sent: false };
  }

  const userData: Record<string, unknown> = {
    em: [sha256Hex(params.email.trim().toLowerCase())],
    country: [sha256Hex("in")],
  };

  if (params.phone) {
    const cleanPhone = params.phone.replace(/\D/g, "");
    if (cleanPhone.length >= 10) {
      userData.ph = [sha256Hex(`91${cleanPhone.slice(-10)}`)];
    }
  }

  if (params.fbclid) {
    userData.fbc = `fb.1.${Date.now()}.${params.fbclid}`;
  }

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: "Donate",
        event_time: Math.floor(Date.now() / 1000),
        event_id: params.eventId,
        action_source: "website",
        event_source_url: params.sourceUrl,
        user_data: userData,
        custom_data: {
          currency: "INR",
          value: params.amountInr,
        },
      },
    ],
  };

  if (process.env.META_TEST_EVENT_CODE) {
    payload.test_event_code = process.env.META_TEST_EVENT_CODE;
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}
