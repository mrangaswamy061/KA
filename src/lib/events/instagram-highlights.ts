import type { Adventure, EventRecord } from "@/types/database";

export const IG_HIGHLIGHTS_MARKER_PREFIX = "__ig_highlights_url__:";

const ALLOWED_INSTAGRAM_HOSTS = new Set([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am",
  "ig.me",
]);

function isAllowedInstagramHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  return ALLOWED_INSTAGRAM_HOSTS.has(host) || host.endsWith(".instagram.com");
}

/**
 * Normalizes and validates an Instagram Highlights / Reel / Story URL entered by an admin.
 * Returns null when blank, or rejects non-Instagram / unsafe URLs cleanly.
 */
export function normalizeInstagramHighlightsUrl(
  raw: unknown
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }
  const trimmed = String(raw).trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  const candidate =
    !/^[a-z][a-z0-9+.-]*:/i.test(trimmed) &&
    /^(?:www\.)?(?:m\.)?(?:instagram\.com|instagr\.am|ig\.me)(?:\/|$)/i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: "Please enter a valid Instagram Highlights URL (e.g., https://www.instagram.com/s/...).",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      ok: false,
      error: "Instagram Highlights link must use https://.",
    };
  }

  if (!isAllowedInstagramHost(parsed.hostname)) {
    return {
      ok: false,
      error:
        "Please enter an Instagram link (instagram.com, instagr.am, or ig.me).",
    };
  }

  parsed.protocol = "https:";
  return { ok: true, value: parsed.toString() };
}

/**
 * Strips any internal marker entries from a highlights array while preserving real bullet strings.
 * When `explicitUrl` is absent, falls back cleanly to an embedded marker URL if present.
 */
export function splitHighlightsAndInstagramUrl(
  rawHighlights: unknown,
  explicitUrl?: unknown
): { highlights: string[]; instagramHighlightsUrl: string | null } {
  const highlights: string[] = [];
  let embeddedUrl: string | null = null;

  if (Array.isArray(rawHighlights)) {
    for (const entry of rawHighlights) {
      if (typeof entry !== "string") continue;
      if (entry.startsWith(IG_HIGHLIGHTS_MARKER_PREFIX)) {
        const candidate = entry.slice(IG_HIGHLIGHTS_MARKER_PREFIX.length).trim();
        const checked = normalizeInstagramHighlightsUrl(candidate);
        if (checked.ok && checked.value) {
          embeddedUrl = checked.value;
        }
        continue;
      }
      const trimmed = entry.trim();
      if (trimmed) highlights.push(trimmed);
    }
  }

  const parsedExplicit = normalizeInstagramHighlightsUrl(explicitUrl);
  const resolvedUrl =
    parsedExplicit.ok && parsedExplicit.value ? parsedExplicit.value : embeddedUrl;

  return { highlights, instagramHighlightsUrl: resolvedUrl };
}

/**
 * Strips prior markers and optionally encodes the Instagram Highlights URL into highlights JSONB
 * when Postgres has not yet received the dedicated `instagram_highlights_url` column migration.
 */
export function encodeHighlightsWithInstagramFallback(
  cleanHighlights: string[],
  instagramUrl: string | null
): string[] {
  const stripped = cleanHighlights
    .map((h) => h.trim())
    .filter((h) => Boolean(h) && !h.startsWith(IG_HIGHLIGHTS_MARKER_PREFIX));

  if (instagramUrl) {
    stripped.push(`${IG_HIGHLIGHTS_MARKER_PREFIX}${instagramUrl}`);
  }
  return stripped;
}

/** Returns a normalized Adventure with clean `highlights` and resolved `instagram_highlights_url`. */
export function normalizeAdventureRecord(adventure: Adventure): Adventure {
  const { highlights, instagramHighlightsUrl } = splitHighlightsAndInstagramUrl(
    adventure.highlights,
    adventure.instagram_highlights_url
  );
  return {
    ...adventure,
    highlights,
    instagram_highlights_url: instagramHighlightsUrl,
  };
}

/** Returns a normalized EventRecord (and linked adventure) with clean highlights and resolved Instagram link. */
export function normalizeEventRecord(event: EventRecord): EventRecord {
  const { highlights, instagramHighlightsUrl } = splitHighlightsAndInstagramUrl(
    event.highlights,
    event.instagram_highlights_url
  );
  return {
    ...event,
    highlights,
    instagram_highlights_url: instagramHighlightsUrl,
    adventure: event.adventure
      ? normalizeAdventureRecord(event.adventure)
      : event.adventure,
  };
}
