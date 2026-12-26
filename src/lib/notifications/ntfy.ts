import { BOOKING_ALERT_NUMBERS } from "./sms.ts";

export interface NtfyNotificationStatus {
  configured: boolean;
  serverUrl: string;
  topics: string[];
  recipients: string[];
}

export interface NtfyAlertInput {
  title: string;
  message: string;
  priority?: "min" | "low" | "default" | "high" | "urgent";
  tags?: string[];
  clickUrl?: string;
}

export interface NtfySendResult {
  sent: boolean;
  serverUrl: string;
  topics: string[];
  recipients: string[];
  reason?: string;
}

/**
 * Resolves configured ntfy topics for booking/enquiry push alerts targeting
 * 7760013106 and 9353772729. Supports shared (NTFY_TOPIC), comma-separated
 * (NTFY_TOPICS), or per-number topics (NTFY_TOPIC_7760013106 / NTFY_TOPIC_9353772729).
 */
export function resolveNtfyTopics(): string[] {
  const candidates: string[] = [];

  const listRaw = process.env.NTFY_TOPICS?.trim();
  if (listRaw) {
    for (const part of listRaw.split(/[,;\r\n]+/)) {
      const clean = part.trim();
      if (clean) candidates.push(clean);
    }
  }

  const single = process.env.NTFY_TOPIC?.trim();
  if (single) candidates.push(single);

  for (const num of BOOKING_ALERT_NUMBERS) {
    const perNum = process.env[`NTFY_TOPIC_${num}`]?.trim();
    if (perNum) candidates.push(perNum);
  }

  return Array.from(new Set(candidates));
}

export function getNtfyNotificationStatus(): NtfyNotificationStatus {
  const serverUrl = (
    process.env.NTFY_SERVER_URL?.trim() || "https://ntfy.sh"
  ).replace(/\/+$/, "");
  const topics = resolveNtfyTopics();
  return {
    configured: topics.length > 0,
    serverUrl,
    topics,
    recipients: [...BOOKING_ALERT_NUMBERS],
  };
}

/**
 * Sanitizes header values so Node/Undici `fetch` never throws a ByteString error
 * when titles or tags contain Unicode punctuation (e.g., `•`, `—`, `₹`, emojis).
 */
function sanitizeNtfyHeaderValue(value: string, fallback = "Kaggadu Alert"): string {
  const normalized = value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[•·]/g, "-")
    .replace(/[—–]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/₹/g, "Rs.")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return normalized || fallback;
}

/**
 * Sends a push notification to all configured ntfy topics (subscribed on 7760013106 & 9353772729).
 * Never throws or blocks user requests.
 */
export async function sendAdminNtfyAlert(
  input: NtfyAlertInput
): Promise<NtfySendResult> {
  const status = getNtfyNotificationStatus();
  if (!status.configured) {
    return {
      sent: false,
      serverUrl: status.serverUrl,
      topics: [],
      recipients: status.recipients,
      reason:
        "No ntfy topic configured (set NTFY_TOPIC, NTFY_TOPICS, or NTFY_TOPIC_7760013106 / NTFY_TOPIC_9353772729).",
    };
  }

  const token = process.env.NTFY_TOKEN?.trim();
  const baseHeaders: Record<string, string> = {
    "Content-Type": "text/plain; charset=utf-8",
    Title: sanitizeNtfyHeaderValue(input.title),
    Priority: input.priority || "high",
  };
  if (input.tags && input.tags.length > 0) {
    const cleanTags = input.tags
      .map((tag) => sanitizeNtfyHeaderValue(tag, ""))
      .filter(Boolean);
    if (cleanTags.length > 0) {
      baseHeaders.Tags = cleanTags.join(",");
    }
  }
  if (input.clickUrl) {
    const cleanClickUrl = sanitizeNtfyHeaderValue(input.clickUrl, "");
    if (cleanClickUrl) {
      baseHeaders.Click = cleanClickUrl;
    }
  }
  if (token) {
    baseHeaders.Authorization = `Bearer ${sanitizeNtfyHeaderValue(token, "")}`;
  }

  try {
    const results = await Promise.allSettled(
      status.topics.map(async (topic) => {
        const endpoint = `${status.serverUrl}/${encodeURIComponent(topic)}`;
        const res = await fetch(endpoint, {
          method: "POST",
          signal: AbortSignal.timeout(4000),
          headers: baseHeaders,
          body: input.message,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${await res.text()}`);
        }
      })
    );

    const anySucceeded = results.some((r) => r.status === "fulfilled");
    if (!anySucceeded) {
      const firstErr = results.find((r) => r.status === "rejected");
      return {
        sent: false,
        serverUrl: status.serverUrl,
        topics: status.topics,
        recipients: status.recipients,
        reason:
          firstErr && firstErr.status === "rejected"
            ? String(firstErr.reason)
            : "ntfy request failed",
      };
    }

    console.info(
      `[ntfy Alert Sent] server=${status.serverUrl} topics=${status.topics.join(",")}`
    );
    return {
      sent: true,
      serverUrl: status.serverUrl,
      topics: status.topics,
      recipients: status.recipients,
    };
  } catch (err) {
    return {
      sent: false,
      serverUrl: status.serverUrl,
      topics: status.topics,
      recipients: status.recipients,
      reason: err instanceof Error ? err.message : "ntfy request failed",
    };
  }
}
