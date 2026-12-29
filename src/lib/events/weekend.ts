import type {
  Adventure,
  EventCategory,
  EventRecord,
  EventStatus,
  ItineraryDay,
} from "@/types/database";
import { extractItineraryFromDescription } from "../utils/format.ts";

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
 * Returns true if an event has ended or is no longer active for upcoming public listings.
 */
export function isEventExpired(
  event: Pick<EventRecord, "start_date" | "end_date" | "status">,
  today: string
): boolean {
  if (!ACTIVE_UPCOMING_STATUSES.has(event.status)) return true;
  const effectiveEnd = event.end_date || event.start_date;
  return !effectiveEnd || effectiveEnd < today;
}

/**
 * Filters active non-expired upcoming events sorted chronologically by start date.
 */
export function filterUpcomingEvents(
  events: EventRecord[],
  today: string
): EventRecord[] {
  return events
    .filter((ev) => !isEventExpired(ev, today))
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
}

export interface SeatAvailabilityInfo {
  hasCapacityLimit: boolean;
  maxParticipants: number | null;
  bookedCount: number | null;
  remainingSeats: number | null;
  isFull: boolean;
  label: string | null;
}

/**
 * Computes real remaining seats solely from configured max_participants and server-counted bookings.
 * Returns null label when no capacity limit exists so UI never displays fabricated availability.
 */
export function getEventSeatAvailability(
  event: Pick<EventRecord, "max_participants" | "registered_count" | "status">
): SeatAvailabilityInfo {
  const maxParticipants =
    typeof event.max_participants === "number" && event.max_participants > 0
      ? event.max_participants
      : null;
  const bookedCount =
    typeof event.registered_count === "number" && event.registered_count >= 0
      ? event.registered_count
      : null;

  if (event.status === "fully_booked") {
    return {
      hasCapacityLimit: maxParticipants !== null,
      maxParticipants,
      bookedCount,
      remainingSeats: 0,
      isFull: true,
      label: "Fully Booked",
    };
  }

  if (maxParticipants !== null && bookedCount !== null) {
    const remaining = Math.max(0, maxParticipants - bookedCount);
    const isFull = remaining === 0;
    return {
      hasCapacityLimit: true,
      maxParticipants,
      bookedCount,
      remainingSeats: remaining,
      isFull,
      label: isFull
        ? "Fully Booked"
        : `${remaining} of ${maxParticipants} seat${remaining === 1 ? "" : "s"} left`,
    };
  }

  if (maxParticipants !== null) {
    return {
      hasCapacityLimit: true,
      maxParticipants,
      bookedCount: null,
      remainingSeats: null,
      isFull: false,
      label: `Max ${maxParticipants} seats`,
    };
  }

  return {
    hasCapacityLimit: false,
    maxParticipants: null,
    bookedCount,
    remainingSeats: null,
    isFull: false,
    label: null,
  };
}

export interface ResolvedEventBookingDetails {
  difficulty: string | null;
  duration: string | null;
  fitnessRequirements: string | null;
  ageRequirement: string | null;
  safetyGuidelines: string | null;
  highlights: string[];
  instagramHighlightsUrl: string | null;
  inclusions: string[];
  exclusions: string[];
  itinerary: ItineraryDay[];
  introDescription: string;
}

/**
 * Resolves event booking metadata, inheriting missing fields cleanly from its linked Adventure
 * and extracting day-by-day itinerary points when written in the event description.
 */
export function resolveEventBookingDetails(
  event: EventRecord,
  linkedAdventure?: Adventure | null
): ResolvedEventBookingDetails {
  const adv = linkedAdventure ?? event.adventure ?? null;
  const structuredItinerary =
    event.itinerary && event.itinerary.length > 0
      ? event.itinerary
      : adv?.itinerary || [];
  const extracted =
    structuredItinerary.length === 0
      ? extractItineraryFromDescription(event.description || adv?.description)
      : null;

  return {
    difficulty: event.difficulty || adv?.difficulty || null,
    duration: event.duration || adv?.duration || null,
    fitnessRequirements:
      event.fitness_requirements || adv?.fitness_requirements || null,
    ageRequirement: adv?.age_requirement || null,
    safetyGuidelines: adv?.safety_guidelines || null,
    highlights:
      event.highlights && event.highlights.length > 0
        ? event.highlights
        : adv?.highlights || [],
    instagramHighlightsUrl:
      event.instagram_highlights_url || adv?.instagram_highlights_url || null,
    inclusions:
      event.inclusions && event.inclusions.length > 0
        ? event.inclusions
        : adv?.inclusions || [],
    exclusions:
      event.exclusions && event.exclusions.length > 0
        ? event.exclusions
        : adv?.exclusions || [],
    itinerary:
      structuredItinerary.length > 0
        ? structuredItinerary
        : extracted?.itinerary || [],
    introDescription:
      extracted && extracted.itinerary.length > 0
        ? extracted.introDescription
        : event.description || event.short_description || "",
  };
}

/**
 * Builds a lookup map from adventure_id to its earliest upcoming non-expired event.
 */
export function getNextUpcomingEventByAdventureId(
  events: EventRecord[],
  today: string
): Map<string, EventRecord> {
  const upcoming = filterUpcomingEvents(events, today);
  const map = new Map<string, EventRecord>();
  for (const ev of upcoming) {
    if (ev.adventure_id && !map.has(ev.adventure_id)) {
      map.set(ev.adventure_id, ev);
    }
  }
  return map;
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
    .filter((ev) => !isEventExpired(ev, today))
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
 * Returns the Saturday–Sunday date range (YYYY-MM-DD) `weeksAhead` weekends from `today`.
 * `0` = upcoming weekend, `1` = next weekend after that.
 */
export function getNextWeekendRange(
  today: string,
  weeksAhead = 0
): {
  start_date: string;
  end_date: string;
} {
  const base = parseUtcDate(today) ?? new Date();
  const day = base.getUTCDay();
  const daysUntilSaturday = day === 6 ? 0 : (6 - day + 7) % 7;

  const saturday = new Date(base.getTime());
  saturday.setUTCDate(saturday.getUTCDate() + daysUntilSaturday + weeksAhead * 7);

  const sunday = new Date(saturday.getTime());
  sunday.setUTCDate(sunday.getUTCDate() + 1);

  return {
    start_date: formatUtcDate(saturday),
    end_date: formatUtcDate(sunday),
  };
}
