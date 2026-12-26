export interface WhatsAppEnquiryParams {
  whatsappNumber?: string | null;
  eventName?: string;
  participantName?: string;
  participantsCount?: number;
  eventDate?: string;
  customMessage?: string;
}

const DEFAULT_WHATSAPP_NUMBER = "917760013106";

function normalizeWhatsAppDigits(source: string): string {
  const digits = source.replace(/\D/g, "");
  // Prepend India country code when a 10-digit Indian mobile number is provided without +91.
  const indianLocalMatch = digits.match(/^0?([6-9]\d{9})$/);
  if (indianLocalMatch) {
    return `91${indianLocalMatch[1]}`;
  }
  return digits;
}

/**
 * Formats a WhatsApp number for wa.me links (digits only).
 */
export function sanitizeWhatsAppNumber(raw?: string | null): string {
  const source = raw?.trim() || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  if (source.startsWith("http://") || source.startsWith("https://")) {
    return "";
  }
  return normalizeWhatsAppDigits(source);
}

/**
 * Builds a WhatsApp click-to-chat URL.
 * Supports both full wa.me links and phone numbers with prefilled messages.
 */
export function buildWhatsAppEnquiryUrl(params: WhatsAppEnquiryParams): string | null {
  const raw =
    params.whatsappNumber?.trim() ||
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() ||
    DEFAULT_WHATSAPP_NUMBER;

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }

  const cleanNumber = normalizeWhatsAppDigits(raw) || DEFAULT_WHATSAPP_NUMBER;

  let message: string;
  if (params.customMessage) {
    message = params.customMessage;
  } else if (params.eventName) {
    message = [
      "Hello Kaggadu Adventures!",
      "",
      `I am interested in joining ${params.eventName}.`,
      "",
      `Name: ${params.participantName?.trim() || ""}`,
      `Participants: ${params.participantsCount ?? ""}`,
      `Event Date: ${params.eventDate || ""}`,
      "Please share the booking details.",
    ].join("\n");
  } else {
    message =
      "Hello Kaggadu Adventures! I would like to enquire about your upcoming adventures.";
  }

  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

/**
 * Server-side WhatsApp Business Cloud API readiness adapter.
 * Safely no-ops if API credentials are not configured.
 */
export async function sendWhatsAppCloudNotification(payload: {
  toPhone: string;
  templateName: string;
  bodyParameters: string[];
}): Promise<{ sent: boolean; reason?: string }> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;

  if (!phoneNumberId || !accessToken) {
    return {
      sent: false,
      reason: "WhatsApp Business Cloud API credentials are not configured.",
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: payload.toPhone.replace(/\D/g, ""),
          type: "template",
          template: {
            name: payload.templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: payload.bodyParameters.map((text) => ({
                  type: "text",
                  text,
                })),
              },
            ],
          },
        }),
      }
    );

    if (!res.ok) {
      const errorText = await res.text();
      return { sent: false, reason: `WhatsApp API error: ${errorText}` };
    }

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Unknown WhatsApp API error",
    };
  }
}

/**
 * Sends a booking alert via WhatsApp Business Cloud API to the primary booking alert
 * number (defaults to 917760013106) when WhatsApp Cloud API credentials are configured.
 */
export async function sendWhatsAppAdminBookingAlert(params: {
  toPhone?: string | null;
  message: string;
  templateParams?: string[];
}): Promise<{ sent: boolean; recipient: string; reason?: string }> {
  const recipient =
    normalizeWhatsAppDigits(
      params.toPhone?.trim() ||
        process.env.ADMIN_WHATSAPP_NUMBER?.trim() ||
        DEFAULT_WHATSAPP_NUMBER
    ) || DEFAULT_WHATSAPP_NUMBER;

  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  if (!phoneNumberId || !accessToken) {
    return {
      sent: false,
      recipient,
      reason: "WhatsApp Business Cloud API credentials are not configured.",
    };
  }

  const templateName = process.env.WHATSAPP_BOOKING_TEMPLATE_NAME?.trim();
  const payload =
    templateName && params.templateParams && params.templateParams.length > 0
      ? {
          messaging_product: "whatsapp",
          to: recipient,
          type: "template",
          template: {
            name: templateName,
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: params.templateParams.map((text) => ({
                  type: "text",
                  text,
                })),
              },
            ],
          },
        }
      : {
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: {
            preview_url: false,
            body: params.message,
          },
        };

  try {
    const res = await fetch(
      `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        signal: AbortSignal.timeout(4000),
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      return {
        sent: false,
        recipient,
        reason: `WhatsApp API error: ${await res.text()}`,
      };
    }

    return { sent: true, recipient };
  } catch (err) {
    return {
      sent: false,
      recipient,
      reason: err instanceof Error ? err.message : "Unknown WhatsApp API error",
    };
  }
}
