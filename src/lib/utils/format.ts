import crypto from "node:crypto";

export const BOOKING_ADVANCE_PERCENT = 40;
export const BOOKING_BALANCE_PERCENT = 60;

export interface BookingPaymentSplit {
  unitPrice: number;
  participantsCount: number;
  totalAmount: number;
  advancePercent: number;
  balancePercent: number;
  advanceAmount: number;
  balanceAmount: number;
}

/**
 * Calculates the 40% advance confirmation payment and 60% pickup-point balance
 * for a paid booking so UI, API, and notifications stay consistent.
 */
export function calculateBookingPaymentSplit(
  unitPrice: number | null | undefined,
  participantsCount = 1
): BookingPaymentSplit | null {
  if (typeof unitPrice !== "number" || !Number.isFinite(unitPrice) || unitPrice <= 0) {
    return null;
  }
  const count =
    Number.isInteger(participantsCount) && participantsCount >= 1
      ? participantsCount
      : 1;
  const totalAmount = Math.round(unitPrice * count);
  const advanceAmount = Math.round((totalAmount * BOOKING_ADVANCE_PERCENT) / 100);
  const balanceAmount = totalAmount - advanceAmount;

  return {
    unitPrice,
    participantsCount: count,
    totalAmount,
    advancePercent: BOOKING_ADVANCE_PERCENT,
    balancePercent: BOOKING_BALANCE_PERCENT,
    advanceAmount,
    balanceAmount,
  };
}

/**
 * Formats a batch-wise serial number (1 -> "#01", 12 -> "#12").
 */
export function formatBatchSerial(serial: number | null | undefined): string | null {
  if (typeof serial !== "number" || !Number.isInteger(serial) || serial < 1) {
    return null;
  }
  return `#${String(serial).padStart(2, "0")}`;
}

/**
 * Assigns deterministic per-event batch serial numbers to registration rows
 * while preserving any `batch_serial_number` already persisted in the database.
 */
export function attachBatchSerialNumbers<
  T extends {
    id: string;
    event_id: string;
    created_at: string;
    batch_serial_number?: number | null;
  },
>(rows: T[]): Array<T & { batch_serial_number: number }> {
  const byEvent = new Map<string, T[]>();
  for (const row of rows) {
    const list = byEvent.get(row.event_id);
    if (list) list.push(row);
    else byEvent.set(row.event_id, [row]);
  }

  const serialById = new Map<string, number>();
  for (const eventRows of byEvent.values()) {
    const ordered = [...eventRows].sort((a, b) => {
      const cmp = a.created_at.localeCompare(b.created_at);
      return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
    });
    const used = new Set<number>();
    for (const r of ordered) {
      if (
        typeof r.batch_serial_number === "number" &&
        Number.isInteger(r.batch_serial_number) &&
        r.batch_serial_number >= 1
      ) {
        used.add(r.batch_serial_number);
        serialById.set(r.id, r.batch_serial_number);
      }
    }
    let nextSerial = 1;
    for (const r of ordered) {
      if (serialById.has(r.id)) continue;
      while (used.has(nextSerial)) nextSerial += 1;
      serialById.set(r.id, nextSerial);
      used.add(nextSerial);
      nextSerial += 1;
    }
  }

  return rows.map((row) => ({
    ...row,
    batch_serial_number: serialById.get(row.id) ?? 1,
  }));
}

/**
 * Cleans punctuation/spacing artifacts and parses an itinerary day description
 * into crisp, point-wise lines.
 */
export function parseItineraryPoints(
  description: string | null | undefined
): string[] {
  if (!description) return [];
  const raw = description.trim();
  if (!raw) return [];

  const cleanLine = (line: string) =>
    line
      .replace(/^\s*(?:[-*•–—]+|\d+[.)])\s*/, "")
      .replace(/^\s*&\s+/, "")
      .replace(/\s+/g, " ")
      .replace(/\.\s*\(\s*/g, " (")
      .replace(/\s+([.,!?)])/g, "$1")
      .replace(/\(\s+/g, "(")
      .replace(/^\(([^()]+)\)\.?$/, "$1")
      .replace(/[;,\s.]+$/, "")
      .trim();

  const formatPoint = (point: string) => {
    const cleaned = cleanLine(point);
    if (!cleaned) return "";
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  const lines = raw
    .split(/\r?\n+/)
    .map(cleanLine)
    .filter(Boolean);

  if (lines.length > 1) {
    return lines.map(formatPoint).filter(Boolean);
  }

  const single = lines[0] || raw;
  const semiParts = single
    .split(/\s*;\s*/)
    .map(cleanLine)
    .filter(Boolean);
  if (semiParts.length > 1) {
    return semiParts.map(formatPoint).filter(Boolean);
  }

  const commaParts = single
    .replace(/\.$/, "")
    .split(/,\s+(?![^()]*\))/)
    .map(cleanLine)
    .filter((p) => p.length > 2);
  if (commaParts.length > 1) {
    return commaParts.map(formatPoint).filter(Boolean);
  }

  const sentenceParts = single
    .split(/\.\s+(?=[A-Z0-9])/)
    .map((s) => cleanLine(s.replace(/\.$/, "")))
    .filter(Boolean);
  if (sentenceParts.length > 1) {
    return sentenceParts.map(formatPoint).filter(Boolean);
  }

  return [formatPoint(single)].filter(Boolean);
}

/**
 * Splits a formatted itinerary point into a bold primary statement and an optional
 * clarifying note (e.g. parenthetical detail or colon-separated detail) for clear reading.
 */
export function splitItineraryPointClarity(point: string): {
  primary: string;
  note: string | null;
} {
  const trimmed = point.trim();
  if (!trimmed) return { primary: "", note: null };

  const colonMatch = trimmed.match(/^([^:]{3,45}):\s+(.+)$/);
  if (colonMatch) {
    return {
      primary: colonMatch[1].trim(),
      note: colonMatch[2].trim(),
    };
  }

  const parenMatch = trimmed.match(/^(.+?)\s*(\([^()]+\))\.?$/);
  if (parenMatch && parenMatch[1].trim().length >= 6) {
    return {
      primary: parenMatch[1].trim(),
      note: parenMatch[2].trim(),
    };
  }

  return { primary: trimmed, note: null };
}

/**
 * Extracts structured day-by-day itinerary items from a free-text event description
 * containing headings like "day 0:", "Day 1 - Title", or "Morning:".
 */
export function extractItineraryFromDescription(
  description: string | null | undefined
): {
  introDescription: string;
  itinerary: Array<{ day: string; title: string; description: string }>;
} {
  const raw = (description || "").trim();
  if (!raw) return { introDescription: "", itinerary: [] };

  const dayHeaderRe =
    /^\s*(day\s*\d+|(?:morning|afternoon|evening|night)(?=\s*(?::|-|–|—)))\s*(?::|-|–|—)?\s*(.*)$/i;

  const lines = raw.split(/\r?\n/);
  const introLines: string[] = [];
  const days: Array<{ day: string; title: string; lines: string[] }> = [];
  let current: { day: string; title: string; lines: string[] } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const match = trimmed.match(dayHeaderRe);
    if (match) {
      const normalizedDay = match[1]
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^([a-z])/i, (c) => c.toUpperCase());
      const inlineTitle = match[2].replace(/^[:\s-]+/, "").trim();
      current = {
        day: normalizedDay,
        title: inlineTitle,
        lines: [],
      };
      days.push(current);
      continue;
    }

    if (current) {
      current.lines.push(trimmed);
    } else {
      introLines.push(trimmed);
    }
  }

  const itinerary = days
    .map((d) => ({
      day: d.day,
      title: d.title,
      description: parseItineraryPoints(d.lines.join("\n")).join("\n"),
    }))
    .filter((d) => d.title.length > 0 || d.description.length > 0);

  if (itinerary.length === 0) {
    return { introDescription: raw, itinerary: [] };
  }

  return {
    introDescription: introLines.join("\n"),
    itinerary,
  };
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return "Contact for pricing";
  }
  if (amount === 0) {
    return "Free / Community Initiative";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEventDate(
  startDate: string,
  endDate?: string | null
): string {
  const start = new Date(`${startDate}T00:00:00`);
  const fmt = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (!endDate || endDate === startDate) {
    return fmt.format(start);
  }
  const end = new Date(`${endDate}T00:00:00`);
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Produces a non-empty URL slug even for non-ASCII or punctuation-only titles.
 */
export function safeSlug(slugInput: unknown, fallbackTitle: string): string {
  const raw = typeof slugInput === "string" && slugInput.trim() ? slugInput : fallbackTitle;
  return slugify(raw) || `item-${Date.now().toString(36)}`;
}

/**
 * Returns today's date (YYYY-MM-DD) in Asia/Kolkata (IST).
 */
export function getIstTodayDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Checks whether an event registration deadline has passed.
 * Date-only deadlines (YYYY-MM-DD) remain open until 23:59:59 IST on that date.
 */
export function isDeadlinePassed(deadline: string | null | undefined): boolean {
  if (!deadline) return false;
  const trimmed = deadline.trim();
  if (!trimmed) return false;
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T23:59:59+05:30`
    : trimmed;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return false;
  return ts < Date.now();
}

export function parseOptionalNumber(val: unknown): number | null {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

/**
 * Normalizes human time input ("6 AM", "06:30 pm", "18:00", "18:00:00") into HH:MM:SS
 * compatible with PostgreSQL TIME columns. Returns `{ ok: false }` on invalid non-empty text.
 */
export function normalizeOptionalTime(
  val: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (val === null || val === undefined) return { ok: true, value: null };
  const raw = String(val).trim();
  if (!raw) return { ok: true, value: null };

  const m = raw.match(
    /^(\d{1,2})(?:[:.](\d{2})(?:[:.](\d{2}))?)?\s*(am|pm)?$/i
  );
  if (!m) {
    return {
      ok: false,
      error: `Invalid time "${raw}". Use format like 06:00 AM or 18:00.`,
    };
  }

  let hours = Number(m[1]);
  const minutes = m[2] ? Number(m[2]) : 0;
  const seconds = m[3] ? Number(m[3]) : 0;
  const meridiem = m[4]?.toLowerCase();

  if (minutes > 59 || seconds > 59) {
    return {
      ok: false,
      error: `Invalid time "${raw}". Minutes and seconds must be 00–59.`,
    };
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) {
      return {
        ok: false,
        error: `Invalid 12-hour time "${raw}". Hours must be 1–12 with AM/PM.`,
      };
    }
    if (meridiem === "pm" && hours < 12) hours += 12;
    if (meridiem === "am" && hours === 12) hours = 0;
  } else if (hours > 23) {
    return {
      ok: false,
      error: `Invalid 24-hour time "${raw}". Hours must be 0–23.`,
    };
  }

  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return { ok: true, value: `${hh}:${mm}:${ss}` };
}

/**
 * Expands date-only deadlines (YYYY-MM-DD) to end-of-day IST (23:59:59+05:30)
 * so Postgres TIMESTAMPTZ does not close registrations early at 05:30 AM IST.
 */
export function normalizeOptionalDeadline(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const raw = String(val).trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return `${raw}T23:59:59+05:30`;
  }
  return raw;
}

/**
 * Converts a stored ISO/TIMESTAMPTZ deadline into YYYY-MM-DD in Asia/Kolkata (IST)
 * for `<input type="date">` fields.
 */
export function toIstDateInputValue(val: string | null | undefined): string {
  if (!val) return "";
  const raw = val.trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dt);
}

/**
 * Formats stored PostgreSQL TIME (`HH:MM:SS`) cleanly for text inputs (`HH:MM` when `:00` seconds).
 */
export function formatTimeInputValue(val: string | null | undefined): string {
  if (!val) return "";
  const raw = val.trim();
  const match = raw.match(/^(\d{2}:\d{2}):00$/);
  return match ? match[1] : raw;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function generateReferenceCode(prefix = "KGD"): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const escape = (val: string | number | boolean | null | undefined) => {
    const str = val === null || val === undefined ? "" : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [
    headers.map(escape).join(","),
    ...rows.map((row) => row.map(escape).join(",")),
  ].join("\r\n");
}
