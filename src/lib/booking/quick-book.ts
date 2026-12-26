import type { EventCategory, EventRecord } from "@/types/database";
import { getEventSeatAvailability } from "@/lib/events/weekend";
import { formatEventDate } from "@/lib/utils/format";

export interface QuickBookTarget {
  eventId: string;
  title: string;
  slug: string;
  category: EventCategory;
  dateLabel: string;
  location: string;
  price: number | null;
  isVolunteer: boolean;
  isOpenForRegistration: boolean;
  statusLabel: string;
  remainingSeats: number | null;
  seatLabel: string | null;
  registrationInstructions?: string | null;
}

/**
 * Converts a database EventRecord into a plain serializable QuickBookTarget
 * safe to compute in Server Components and pass across client boundaries.
 */
export function eventToQuickBookTarget(event: EventRecord): QuickBookTarget {
  const seats = getEventSeatAvailability(event);
  return {
    eventId: event.id,
    title: event.title,
    slug: event.slug,
    category: event.category,
    dateLabel: formatEventDate(event.start_date, event.end_date),
    location: event.location.replace(/,([^\s])/g, ", $1"),
    price: event.price,
    isVolunteer: event.category === "volunteer",
    isOpenForRegistration: event.status === "published",
    statusLabel: event.status.replace(/_/g, " "),
    remainingSeats: seats.remainingSeats,
    seatLabel: seats.label,
    registrationInstructions: event.registration_instructions,
  };
}
