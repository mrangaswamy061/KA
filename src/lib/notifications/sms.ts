import { formatBatchSerial } from "../utils/format.ts";
import { normalizeIndianMobile } from "../validation/schemas.ts";

export const PRIMARY_BOOKING_ALERT_NUMBER = "7760013106" as const;
export const SECONDARY_BOOKING_ALERT_NUMBER = "9353772729" as const;
export const BOOKING_ALERT_NUMBERS = [
  PRIMARY_BOOKING_ALERT_NUMBER,
  SECONDARY_BOOKING_ALERT_NUMBER,
] as const;
export const DEFAULT_ADMIN_SMS_NUMBERS = [
  PRIMARY_BOOKING_ALERT_NUMBER,
  SECONDARY_BOOKING_ALERT_NUMBER,
] as const;

export type SmsProvider = "fast2sms" | "msg91" | "twilio" | "webhook";

export type AdminAlertCategory =
  | "booking"
  | "volunteer"
  | "enquiry"
  | "collaboration";

export interface SmsNotificationStatus {
  configured: boolean;
  provider: SmsProvider | null;
  recipients: string[];
}

export interface AdminSmsAlertInput {
  category: AdminAlertCategory;
  message: string;
  metadata?: Record<string, string | number | undefined>;
  recipientsOverride?: string | null;
}

export interface SmsSendResult {
  sent: boolean;
  provider: SmsProvider | null;
  recipients: string[];
  reason?: string;
}

function sanitizeSmsSegment(value: string | null | undefined, maxLen = 90): string {
  const clean = String(value || "")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(0, maxLen - 3)).trim()}...`;
}

/**
 * Resolves valid 10-digit Indian admin SMS numbers from `ADMIN_SMS_NUMBERS` (or override),
 * defaulting cleanly to Kaggadu Adventures team numbers 7760013106 and 9353772729.
 */
export function resolveAdminSmsRecipients(customRaw?: string | null): string[] {
  const raw =
    customRaw !== undefined ? customRaw : process.env.ADMIN_SMS_NUMBERS;
  if (!raw || !raw.trim()) {
    return [...DEFAULT_ADMIN_SMS_NUMBERS];
  }

  const parsed: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(/[,;\r\n]+/)) {
    if (!part) continue;
    const normalized = normalizeIndianMobile(part);
    if (/^[6-9]\d{9}$/.test(normalized) && !seen.has(normalized)) {
      seen.add(normalized);
      parsed.push(normalized);
    }
  }

  return parsed.length > 0 ? parsed : [...DEFAULT_ADMIN_SMS_NUMBERS];
}

/**
 * Ensures both booking alert numbers (7760013106 and 9353772729) are always included
 * whenever a new booking or volunteer registration notification is sent.
 */
export function resolveBookingSmsRecipients(customRaw?: string | null): string[] {
  const base = resolveAdminSmsRecipients(customRaw);
  const missing = BOOKING_ALERT_NUMBERS.filter((num) => !base.includes(num));
  if (missing.length === 0) {
    return base;
  }
  return [...missing, ...base];
}

/**
 * Detects which SMS gateway credentials are configured on the server without exposing secrets.
 */
export function getSmsNotificationStatus(): SmsNotificationStatus {
  const recipients = resolveAdminSmsRecipients();

  if (process.env.FAST2SMS_API_KEY?.trim()) {
    return { configured: true, provider: "fast2sms", recipients };
  }
  if (
    process.env.MSG91_AUTH_KEY?.trim() &&
    process.env.MSG91_TEMPLATE_ID?.trim()
  ) {
    return { configured: true, provider: "msg91", recipients };
  }
  if (
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
    process.env.TWILIO_AUTH_TOKEN?.trim() &&
    process.env.TWILIO_FROM_NUMBER?.trim()
  ) {
    return { configured: true, provider: "twilio", recipients };
  }
  if (process.env.SMS_WEBHOOK_URL?.trim()) {
    return { configured: true, provider: "webhook", recipients };
  }

  return { configured: false, provider: null, recipients };
}

/** Formats a concise SMS summary for an event or volunteer booking. */
export function formatBookingSmsText(params: {
  referenceCode: string;
  batchSerialNumber?: number | null;
  eventTitle: string;
  eventDate: string;
  fullName: string;
  mobile: string;
  participantsCount: number;
  isVolunteer?: boolean;
  totalAmount?: number | null;
  advanceAmount?: number | null;
  balanceAmount?: number | null;
}): string {
  const label = params.isVolunteer ? "Volunteer" : "Booking";
  const paxLabel = params.participantsCount === 1 ? "1 pax" : `${params.participantsCount} pax`;
  const batchSerial = formatBatchSerial(params.batchSerialNumber);
  const codeTag = batchSerial
    ? `${batchSerial} | ${params.referenceCode}`
    : params.referenceCode;
  const paymentSummary =
    !params.isVolunteer &&
    typeof params.advanceAmount === "number" &&
    typeof params.balanceAmount === "number"
      ? ` | 40% Adv Rs.${params.advanceAmount}, Pickup Rs.${params.balanceAmount}`
      : "";
  const text = `Kaggadu ${label} [${codeTag}]: ${sanitizeSmsSegment(
    params.fullName,
    40
  )} (${params.mobile}), ${paxLabel} for ${sanitizeSmsSegment(
    params.eventTitle,
    50
  )} (${params.eventDate})${paymentSummary}.`;
  return sanitizeSmsSegment(text, 300);
}

/** Formats a concise SMS summary for a website contact or collaboration enquiry. */
export function formatEnquirySmsText(params: {
  kind: "enquiry" | "collaboration";
  fullName: string;
  mobile: string;
  subjectOrType: string;
  organisation?: string;
  message: string;
}): string {
  const header =
    params.kind === "collaboration"
      ? `Kaggadu Collab: ${sanitizeSmsSegment(params.fullName, 30)} / ${sanitizeSmsSegment(
          params.organisation || "",
          35
        )} (${sanitizeSmsSegment(params.subjectOrType, 30)}, ${params.mobile})`
      : `Kaggadu Enquiry: ${sanitizeSmsSegment(params.fullName, 35)} (${
          params.mobile
        }) - ${sanitizeSmsSegment(params.subjectOrType, 45)}`;
  const snippet = sanitizeSmsSegment(params.message, 90);
  return sanitizeSmsSegment(`${header}: ${snippet}`, 300);
}

async function sendViaFast2Sms(
  recipients: string[],
  input: AdminSmsAlertInput
): Promise<SmsSendResult> {
  const apiKey = process.env.FAST2SMS_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, provider: "fast2sms", recipients, reason: "Missing FAST2SMS_API_KEY." };
  }

  const route = (process.env.FAST2SMS_ROUTE || "q").trim();
  const payload: Record<string, unknown> =
    route === "dlt" &&
    process.env.FAST2SMS_SENDER_ID?.trim() &&
    process.env.FAST2SMS_TEMPLATE_ID?.trim()
      ? {
          sender_id: process.env.FAST2SMS_SENDER_ID.trim(),
          message: process.env.FAST2SMS_TEMPLATE_ID.trim(),
          variables_values: [
            input.category.toUpperCase(),
            input.metadata?.referenceCode || input.metadata?.subject || "",
            input.metadata?.name || "",
            input.metadata?.mobile || "",
          ].join("|"),
          route: "dlt",
          numbers: recipients.join(","),
        }
      : {
          route,
          message: input.message,
          language: "english",
          flash: 0,
          numbers: recipients.join(","),
        };

  try {
    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.text();
      return { sent: false, provider: "fast2sms", recipients, reason: body };
    }
    return { sent: true, provider: "fast2sms", recipients };
  } catch (err) {
    return {
      sent: false,
      provider: "fast2sms",
      recipients,
      reason: err instanceof Error ? err.message : "Fast2SMS request failed",
    };
  }
}

async function sendViaMsg91(
  recipients: string[],
  input: AdminSmsAlertInput
): Promise<SmsSendResult> {
  const authKey = process.env.MSG91_AUTH_KEY?.trim();
  const templateId = process.env.MSG91_TEMPLATE_ID?.trim();
  if (!authKey || !templateId) {
    return { sent: false, provider: "msg91", recipients, reason: "Missing MSG91 credentials." };
  }

  try {
    const res = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers: {
        authkey: authKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: templateId,
        short_url: "0",
        recipients: recipients.map((num) => ({
          mobiles: `91${num}`,
          category: input.category,
          message: input.message,
          ...(input.metadata || {}),
        })),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { sent: false, provider: "msg91", recipients, reason: body };
    }
    return { sent: true, provider: "msg91", recipients };
  } catch (err) {
    return {
      sent: false,
      provider: "msg91",
      recipients,
      reason: err instanceof Error ? err.message : "MSG91 request failed",
    };
  }
}

async function sendViaTwilio(
  recipients: string[],
  input: AdminSmsAlertInput
): Promise<SmsSendResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!sid || !token || !from) {
    return { sent: false, provider: "twilio", recipients, reason: "Missing Twilio credentials." };
  }

  const authHeader = `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`;
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
    sid
  )}/Messages.json`;

  try {
    const results = await Promise.allSettled(
      recipients.map(async (num) => {
        const body = new URLSearchParams({
          To: `+91${num}`,
          From: from,
          Body: input.message,
        });
        const res = await fetch(endpoint, {
          method: "POST",
          signal: AbortSignal.timeout(4000),
          headers: {
            Authorization: authHeader,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        });
        if (!res.ok) {
          throw new Error(await res.text());
        }
      })
    );
    const anySucceeded = results.some((r) => r.status === "fulfilled");
    if (!anySucceeded) {
      const firstFail = results.find((r) => r.status === "rejected");
      return {
        sent: false,
        provider: "twilio",
        recipients,
        reason:
          firstFail && firstFail.status === "rejected"
            ? String(firstFail.reason)
            : "Twilio SMS delivery failed",
      };
    }
    return { sent: true, provider: "twilio", recipients };
  } catch (err) {
    return {
      sent: false,
      provider: "twilio",
      recipients,
      reason: err instanceof Error ? err.message : "Twilio request failed",
    };
  }
}

async function sendViaWebhook(
  recipients: string[],
  input: AdminSmsAlertInput
): Promise<SmsSendResult> {
  const webhookUrl = process.env.SMS_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return { sent: false, provider: "webhook", recipients, reason: "Missing SMS_WEBHOOK_URL." };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const secret = process.env.SMS_WEBHOOK_SECRET?.trim();
  if (secret) {
    headers.Authorization = `Bearer ${secret}`;
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(4000),
      headers,
      body: JSON.stringify({
        category: input.category,
        recipients,
        recipientsE164: recipients.map((n) => `+91${n}`),
        message: input.message,
        metadata: input.metadata || {},
        sentAt: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { sent: false, provider: "webhook", recipients, reason: body };
    }
    return { sent: true, provider: "webhook", recipients };
  } catch (err) {
    return {
      sent: false,
      provider: "webhook",
      recipients,
      reason: err instanceof Error ? err.message : "SMS webhook failed",
    };
  }
}

/**
 * Sends an admin SMS alert to configured recipients (defaults: 7760013106 and 9353772729)
 * using Fast2SMS, MSG91, Twilio, or a custom SMS webhook. Never throws or blocks user responses.
 */
export async function sendAdminSmsAlert(
  input: AdminSmsAlertInput
): Promise<SmsSendResult> {
  const status = getSmsNotificationStatus();
  const recipients = input.recipientsOverride
    ? resolveAdminSmsRecipients(input.recipientsOverride)
    : input.category === "booking" || input.category === "volunteer"
    ? resolveBookingSmsRecipients()
    : status.recipients;

  if (!status.configured || !status.provider) {
    console.warn(
      `[SMS Alert Skipped] No SMS provider configured for ${input.category} alert (targets: ${recipients.join(", ")}).`
    );
    return {
      sent: false,
      provider: null,
      recipients,
      reason:
        "SMS gateway API key is not configured (set FAST2SMS_API_KEY, MSG91_*, TWILIO_*, or SMS_WEBHOOK_URL).",
    };
  }

  let result: SmsSendResult;
  if (status.provider === "fast2sms") {
    result = await sendViaFast2Sms(recipients, input);
  } else if (status.provider === "msg91") {
    result = await sendViaMsg91(recipients, input);
  } else if (status.provider === "twilio") {
    result = await sendViaTwilio(recipients, input);
  } else {
    result = await sendViaWebhook(recipients, input);
  }

  if (result.sent) {
    console.info(
      `[SMS Alert Sent] provider=${result.provider} category=${input.category} recipients=${recipients.join(",")}`
    );
  } else {
    console.warn(
      `[SMS Alert Failed] provider=${result.provider} category=${input.category} reason=${result.reason || "unknown"}`
    );
  }

  return result;
}
