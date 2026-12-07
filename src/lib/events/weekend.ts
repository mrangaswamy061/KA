import type { EventCategory, EventRecord, EventStatus } from "@/types/database";

const ACTIVE_UPCOMING_STATUSES: ReadonlySet<EventStatus> = new Set([
  "published",
  "fully_booked",
  "registration_closed",
]);

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  trek: "Trek",
  trip: "Trip",
  camping: "Camping",
  kids: "Kids Program",
  volunteer: "Volunteer",
  special: "Special Event",
};

const EVENT_COVER_FALLBACKS: Record<EventCategory, string> = {
  trek: "/images/category-treks.jpg",
  trip: "/images/category-trips.jpg",
  camping: "/images/category-camping.jpg",
  kids: "/images/category-kids.jpg",
  volunteer: "/images/volunteer-cleanup.jpg",
  special: "/images/hero-western-ghats.jpg",
};

/**
 * Resolves the cover image URL for an event, falling back to its category artwork.
 */
export function getEventCoverImageUrl(
  category: EventCategory,
  coverImageUrl?: string | null
): string {
  const trimmed = coverImageUrl?.trim();
  return trimmed || EVENT_COVER_FALLBACKS[category] || "/images/category-treks.jpg";
}

function parseUtcDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Returns true when an event date span overlaps a Saturday (6) or Sunday (0).
 */
export function isWeekendEvent(
  startDate: string,
  endDate?: string | null
): boolean {
  const start = parseUtcDate(startDate);
  if (!start) return false;
  const endCandidate = parseUtcDate(endDate);
  const end =
    endCandidate && endCandidate.getTime() >= start.getTime()
      ? endCandidate
      : start;

  const cursor = new Date(start.getTime());
  for (let i = 0; i < 14 && cursor.getTime() <= end.getTime(); i++) {
    const day = cursor.getUTCDay();
    if (day === 0 || day === 6) return true;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return false;
}

/**
 * Selects up to `limit` upcoming events for the Hero weekend showcase,
 * prioritizing open weekend events sorted chronologically by start date.
 */
export function pickUpcomingWeekendEvents(
  events: EventRecord[],
  today: string,
  limit = 3
): EventRecord[] {
  const upcoming = events
    .filter((ev) => {
      if (!ACTIVE_UPCOMING_STATUSES.has(ev.status)) return false;
      const effectiveEnd = ev.end_date || ev.start_date;
      return effectiveEnd >= today;
    })
    .sort((a, b) => {
      const aWeekend = isWeekendEvent(a.start_date, a.end_date) ? 0 : 1;
      const bWeekend = isWeekendEvent(b.start_date, b.end_date) ? 0 : 1;
      if (aWeekend !== bWeekend) return aWeekend - bWeekend;

      const aOpen = a.status === "published" ? 0 : 1;
      const bOpen = b.status === "published" ? 0 : 1;
      if (aOpen !== bOpen) return aOpen - bOpen;

      return a.start_date.localeCompare(b.start_date);
    });

  return upcoming.slice(0, limit);
}

/**
 * Returns the next upcoming Saturday and Sunday dates (YYYY-MM-DD) from `today`.
 */
export function getNextWeekendRange(today: string): {
  start_date: string;
  end_date: string;
} {
  const base = parseUtcDate(today) ?? new Date();
  const day = base.getUTCDay();
  const daysUntilSaturday = day === 6 ? 0 : (6 - day + 7) % 7;

  const saturday = new Date(base.getTime());
  saturday.setUTCDate(saturday.getUTCDate() + daysUntilSaturday);

  const sunday = new Date(saturday.getTime());
  sunday.setUTCDate(sunday.getUTCDate() + 1);

  return {
    start_date: formatUtcDate(saturday),
    end_date: formatUtcDate(sunday),
  };
}
