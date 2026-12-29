import type { OfferRecord } from "@/types/database";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Allows only relative app paths (excluding protocol-relative `//`) or http(s) URLs.
 */
export function sanitizeOfferCtaUrl(raw: unknown): {
  ok: true;
  value: string | null;
} | {
  ok: false;
  error: string;
} {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { ok: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { ok: true, value: parsed.toString() };
    }
  } catch {
    // Fall through to error.
  }
  return {
    ok: false,
    error: "CTA link must be a relative path (e.g., /events) or a valid https:// URL.",
  };
}

/**
 * Allows relative paths, http(s) URLs, or safe raster data URLs for local inline uploads.
 */
export function sanitizeOfferImageUrl(raw: unknown): {
  ok: true;
  value: string | null;
} | {
  ok: false;
  error: string;
} {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return { ok: true, value: null };
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { ok: true, value: trimmed };
  }
  if (/^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,/i.test(trimmed)) {
    return { ok: true, value: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { ok: true, value: parsed.toString() };
    }
  } catch {
    // Fall through to error.
  }
  return {
    ok: false,
    error: "Cover image URL must be a relative path or valid https:// image URL.",
  };
}

function parseNonNegativeNumber(raw: unknown): {
  ok: true;
  value: number | null;
} | {
  ok: false;
  error: string;
} {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return { ok: true, value: null };
  }
  const num = Number(String(raw).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, error: "Prices must be valid non-negative numbers." };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

function parseSortOrder(raw: unknown): number {
  if (raw === null || raw === undefined || String(raw).trim() === "") return 0;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  return Math.max(-999, Math.min(9999, Math.trunc(num)));
}

function optionalTrimmed(raw: unknown, maxLen: number): string | null {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  return value.slice(0, maxLen);
}

/**
 * Returns true if an offer has passed its valid_until date (inclusive in IST).
 */
export function isOfferExpired(
  offer: Pick<OfferRecord, "valid_until">,
  today: string
): boolean {
  if (!offer.valid_until) return false;
  return offer.valid_until < today;
}

/**
 * Returns true when an offer should be displayed publicly.
 */
export function isOfferActive(
  offer: Pick<OfferRecord, "is_published" | "valid_until">,
  today: string
): boolean {
  return offer.is_published && !isOfferExpired(offer, today);
}

/**
 * Orders offers by sort_order ascending, then newest created_at first.
 */
export function sortOffers(offers: OfferRecord[]): OfferRecord[] {
  return [...offers].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return b.created_at.localeCompare(a.created_at);
  });
}

/**
 * Filters published, non-expired offers sorted for display.
 */
export function filterActiveOffers(
  offers: OfferRecord[],
  today: string
): OfferRecord[] {
  return sortOffers(offers.filter((offer) => isOfferActive(offer, today)));
}

export interface NormalizedOfferFields {
  title: string;
  badge: string | null;
  description: string;
  coupon_code: string | null;
  discount_text: string | null;
  original_price: number | null;
  offer_price: number | null;
  valid_until: string | null;
  cta_label: string | null;
  cta_url: string | null;
  cover_image_url: string | null;
  is_published: boolean;
  sort_order: number;
}

/**
 * Validates and normalizes create payloads (or full-update payloads) for Offer Zone.
 */
export function validateOfferCreatePayload(body: Record<string, unknown>):
  | { ok: true; data: NormalizedOfferFields }
  | { ok: false; error: string } {
  const title = String(body.title ?? "").trim().slice(0, 120);
  if (!title) {
    return { ok: false, error: "Offer title is required." };
  }

  const validUntilRaw = String(body.valid_until ?? "").trim();
  if (validUntilRaw && !DATE_RE.test(validUntilRaw)) {
    return { ok: false, error: "Valid until date must be in YYYY-MM-DD format." };
  }

  const originalPrice = parseNonNegativeNumber(body.original_price);
  if (!originalPrice.ok) return originalPrice;

  const offerPrice = parseNonNegativeNumber(body.offer_price);
  if (!offerPrice.ok) return offerPrice;

  const ctaUrl = sanitizeOfferCtaUrl(body.cta_url);
  if (!ctaUrl.ok) return ctaUrl;

  const coverImage = sanitizeOfferImageUrl(body.cover_image_url);
  if (!coverImage.ok) return coverImage;

  const couponRaw = String(body.coupon_code ?? "").trim().toUpperCase();
  const couponCode = couponRaw ? couponRaw.replace(/\s+/g, "").slice(0, 32) : null;

  return {
    ok: true,
    data: {
      title,
      badge: optionalTrimmed(body.badge, 40),
      description: String(body.description ?? "").trim().slice(0, 600),
      coupon_code: couponCode,
      discount_text: optionalTrimmed(body.discount_text, 40),
      original_price: originalPrice.value,
      offer_price: offerPrice.value,
      valid_until: validUntilRaw || null,
      cta_label: optionalTrimmed(body.cta_label, 40),
      cta_url: ctaUrl.value,
      cover_image_url: coverImage.value,
      is_published:
        typeof body.is_published === "boolean" ? body.is_published : true,
      sort_order: parseSortOrder(body.sort_order),
    },
  };
}

/**
 * Validates and normalizes partial PATCH payloads for Offer Zone.
 */
export function validateOfferPatchPayload(body: Record<string, unknown>):
  | { ok: true; data: Partial<NormalizedOfferFields> }
  | { ok: false; error: string } {
  const updates: Partial<NormalizedOfferFields> = {};

  if ("title" in body) {
    const title = String(body.title ?? "").trim().slice(0, 120);
    if (!title) return { ok: false, error: "Offer title is required." };
    updates.title = title;
  }
  if ("badge" in body) updates.badge = optionalTrimmed(body.badge, 40);
  if ("description" in body) {
    updates.description = String(body.description ?? "").trim().slice(0, 600);
  }
  if ("coupon_code" in body) {
    const raw = String(body.coupon_code ?? "").trim().toUpperCase();
    updates.coupon_code = raw ? raw.replace(/\s+/g, "").slice(0, 32) : null;
  }
  if ("discount_text" in body) {
    updates.discount_text = optionalTrimmed(body.discount_text, 40);
  }
  if ("original_price" in body) {
    const parsed = parseNonNegativeNumber(body.original_price);
    if (!parsed.ok) return parsed;
    updates.original_price = parsed.value;
  }
  if ("offer_price" in body) {
    const parsed = parseNonNegativeNumber(body.offer_price);
    if (!parsed.ok) return parsed;
    updates.offer_price = parsed.value;
  }
  if ("valid_until" in body) {
    const raw = String(body.valid_until ?? "").trim();
    if (raw && !DATE_RE.test(raw)) {
      return { ok: false, error: "Valid until date must be in YYYY-MM-DD format." };
    }
    updates.valid_until = raw || null;
  }
  if ("cta_label" in body) updates.cta_label = optionalTrimmed(body.cta_label, 40);
  if ("cta_url" in body) {
    const parsed = sanitizeOfferCtaUrl(body.cta_url);
    if (!parsed.ok) return parsed;
    updates.cta_url = parsed.value;
  }
  if ("cover_image_url" in body) {
    const parsed = sanitizeOfferImageUrl(body.cover_image_url);
    if (!parsed.ok) return parsed;
    updates.cover_image_url = parsed.value;
  }
  if ("is_published" in body) {
    updates.is_published = Boolean(body.is_published);
  }
  if ("sort_order" in body) {
    updates.sort_order = parseSortOrder(body.sort_order);
  }

  return { ok: true, data: updates };
}

/**
 * Formats an optional offer valid-until ISO date (YYYY-MM-DD) for concise display.
 */
export function formatOfferValidUntil(dateStr: string | null | undefined): string | null {
  if (!dateStr || !DATE_RE.test(dateStr)) return null;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
