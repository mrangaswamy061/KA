import {
  formatTimeInputValue,
  toIstDateInputValue,
} from "@/lib/utils/format";
import type {
  Adventure,
  AdventureCategory,
  EventCategory,
  EventRecord,
  EventStatus,
  ItineraryDay,
  OfferRecord,
  TrekLeader,
} from "@/types/database";

export type TabId =
  | "overview"
  | "adventures"
  | "events"
  | "offers"
  | "volunteers"
  | "leaders"
  | "registrations"
  | "enquiries"
  | "media"
  | "settings";

export interface EventFormDraft {
  category: EventCategory;
  adventure_id: string;
  title: string;
  slug: string;
  location: string;
  map_url: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  price: string;
  max_participants: string;
  short_description: string;
  description: string;
  registration_instructions: string;
  cover_image_url: string;
  cover_image_alt: string;
  difficulty: string;
  duration: string;
  fitness_requirements: string;
  instagram_highlights_url: string;
  status: EventStatus;
}

export interface LeaderFormDraft {
  full_name: string;
  slug: string;
  specialisation: string;
  experience: string;
  bio: string;
  avatar_url: string;
  avatar_alt: string;
  sort_order: string;
  is_published: boolean;
}

export interface AdventureFormDraft {
  category: AdventureCategory;
  title: string;
  slug: string;
  location: string;
  duration: string;
  difficulty: string;
  distance: string;
  elevation: string;
  price: string;
  age_requirement: string;
  fitness_requirements: string;
  short_description: string;
  description: string;
  safety_guidelines: string;
  facilities: string;
  accommodation_info: string;
  travel_arrangements: string;
  supervision_info: string;
  highlightsText: string;
  instagram_highlights_url: string;
  inclusionsText: string;
  exclusionsText: string;
  itinerary: ItineraryDay[];
  cover_image_url: string;
  cover_image_alt: string;
  is_published: boolean;
  // Optional inline departure batch fields for single-step trek + event creation.
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  max_participants: string;
  registration_deadline: string;
  map_url: string;
  registration_instructions: string;
}

export interface MediaItem {
  name: string;
  path: string;
  publicUrl: string;
}

export type UploadCoverHandler = (
  file: File,
  folder: string,
  fieldKey: string,
  onSuccess: (publicUrl: string) => void
) => void;

export function createEmptyEventDraft(
  defaultStatus: EventStatus = "published"
): EventFormDraft {
  return {
    category: "trek",
    adventure_id: "",
    title: "",
    slug: "",
    location: "",
    map_url: "",
    start_date: "",
    end_date: "",
    start_time: "",
    end_time: "",
    registration_deadline: "",
    price: "",
    max_participants: "",
    short_description: "",
    description: "",
    registration_instructions: "",
    cover_image_url: "",
    cover_image_alt: "",
    difficulty: "",
    duration: "",
    fitness_requirements: "",
    instagram_highlights_url: "",
    status: defaultStatus,
  };
}

export function eventRecordToDraft(ev: EventRecord): EventFormDraft {
  return {
    category: ev.category,
    adventure_id: ev.adventure_id || "",
    title: ev.title,
    slug: ev.slug || "",
    location: ev.location || "",
    map_url: ev.map_url || "",
    start_date: ev.start_date || "",
    end_date: ev.end_date || "",
    start_time: formatTimeInputValue(ev.start_time),
    end_time: formatTimeInputValue(ev.end_time),
    registration_deadline: toIstDateInputValue(ev.registration_deadline),
    price: ev.price === null || ev.price === undefined ? "" : String(ev.price),
    max_participants:
      ev.max_participants === null || ev.max_participants === undefined
        ? ""
        : String(ev.max_participants),
    short_description: ev.short_description || "",
    description: ev.description || "",
    registration_instructions: ev.registration_instructions || "",
    cover_image_url: ev.cover_image_url || "",
    cover_image_alt: ev.cover_image_alt || "",
    difficulty: ev.difficulty || "",
    duration: ev.duration || "",
    fitness_requirements: ev.fitness_requirements || "",
    instagram_highlights_url: ev.instagram_highlights_url || "",
    status: ev.status,
  };
}

export function applyAdventureToEventDraft(
  prev: EventFormDraft,
  adv: Adventure,
  overwriteExisting: boolean
): EventFormDraft {
  const pick = (current: string, fallback: string | null | undefined) => {
    const next = fallback ?? "";
    if (!next) return current;
    return overwriteExisting || !current.trim() ? next : current;
  };
  const advPrice =
    adv.price === null || adv.price === undefined ? "" : String(adv.price);

  return {
    ...prev,
    adventure_id: adv.id,
    category: overwriteExisting || !prev.title.trim() ? adv.category : prev.category,
    title: pick(prev.title, adv.title),
    location: pick(prev.location, adv.location),
    price: pick(prev.price, advPrice),
    short_description: pick(prev.short_description, adv.short_description),
    description: pick(prev.description, adv.description),
    cover_image_url: pick(prev.cover_image_url, adv.cover_image_url),
    cover_image_alt: pick(prev.cover_image_alt, adv.cover_image_alt),
    difficulty: pick(prev.difficulty, adv.difficulty),
    duration: pick(prev.duration, adv.duration),
    fitness_requirements: pick(prev.fitness_requirements, adv.fitness_requirements),
    instagram_highlights_url: pick(
      prev.instagram_highlights_url,
      adv.instagram_highlights_url
    ),
  };
}

export function eventDraftFromAdventure(
  adv: Adventure,
  weekendRange: { start_date: string; end_date: string }
): EventFormDraft {
  return applyAdventureToEventDraft(
    {
      ...createEmptyEventDraft("published"),
      start_date: weekendRange.start_date,
      end_date: weekendRange.end_date,
    },
    adv,
    true
  );
}

export function getEventUploadFolder(category: EventCategory): string {
  if (category === "trek") return "treks";
  if (category === "trip") return "trips";
  if (category === "volunteer") return "volunteers";
  if (category === "special") return "general";
  return category;
}

export function createEmptyLeaderDraft(): LeaderFormDraft {
  return {
    full_name: "",
    slug: "",
    specialisation: "",
    experience: "",
    bio: "",
    avatar_url: "",
    avatar_alt: "",
    sort_order: "0",
    is_published: true,
  };
}

export function leaderToDraft(leader: TrekLeader): LeaderFormDraft {
  return {
    full_name: leader.full_name,
    slug: leader.slug || "",
    specialisation: leader.specialisation || "",
    experience: leader.experience || "",
    bio: leader.bio || "",
    avatar_url: leader.avatar_url || "",
    avatar_alt: leader.avatar_alt || "",
    sort_order: String(leader.sort_order ?? 0),
    is_published: leader.is_published,
  };
}

export function getAdventureUploadFolder(category: AdventureCategory): string {
  if (category === "trek") return "treks";
  if (category === "trip") return "trips";
  return category;
}

export function createEmptyAdventureDraft(
  category: AdventureCategory = "trek"
): AdventureFormDraft {
  return {
    category,
    title: "",
    slug: "",
    location: "",
    duration: "",
    difficulty: "",
    distance: "",
    elevation: "",
    price: "",
    age_requirement: "",
    fitness_requirements: "",
    short_description: "",
    description: "",
    safety_guidelines: "",
    facilities: "",
    accommodation_info: "",
    travel_arrangements: "",
    supervision_info: "",
    highlightsText: "",
    instagram_highlights_url: "",
    inclusionsText: "",
    exclusionsText: "",
    itinerary: [],
    cover_image_url: "",
    cover_image_alt: "",
    is_published: true,
    start_date: "",
    end_date: "",
    start_time: "",
    end_time: "",
    max_participants: "",
    registration_deadline: "",
    map_url: "",
    registration_instructions: "",
  };
}

export function adventureToDraft(item: Adventure): AdventureFormDraft {
  return {
    category: item.category,
    title: item.title,
    slug: item.slug || "",
    location: item.location || "",
    duration: item.duration || "",
    difficulty: item.difficulty || "",
    distance: item.distance || "",
    elevation: item.elevation || "",
    price: item.price === null || item.price === undefined ? "" : String(item.price),
    age_requirement: item.age_requirement || "",
    fitness_requirements: item.fitness_requirements || "",
    short_description: item.short_description || "",
    description: item.description || "",
    safety_guidelines: item.safety_guidelines || "",
    facilities: item.facilities || "",
    accommodation_info: item.accommodation_info || "",
    travel_arrangements: item.travel_arrangements || "",
    supervision_info: item.supervision_info || "",
    highlightsText: (item.highlights || []).join("\n"),
    instagram_highlights_url: item.instagram_highlights_url || "",
    inclusionsText: (item.inclusions || []).join("\n"),
    exclusionsText: (item.exclusions || []).join("\n"),
    itinerary: Array.isArray(item.itinerary) ? item.itinerary : [],
    cover_image_url: item.cover_image_url || "",
    cover_image_alt: item.cover_image_alt || "",
    is_published: item.is_published,
    start_date: "",
    end_date: "",
    start_time: "",
    end_time: "",
    max_participants: "",
    registration_deadline: "",
    map_url: "",
    registration_instructions: "",
  };
}

export function splitNonEmptyLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function adventureDraftToPayload(
  draft: AdventureFormDraft,
  includeExtended: boolean,
  canEditInstagramHighlights: boolean,
  includeScheduleEvent = false
): Record<string, unknown> {
  const cleanItinerary = draft.itinerary
    .map((step) => ({
      day: step.day.trim(),
      title: step.title.trim(),
      description: step.description.trim(),
    }))
    .filter((step) => step.day || step.title || step.description);

  const base: Record<string, unknown> = {
    category: draft.category,
    title: draft.title,
    location: draft.location,
    duration: draft.duration,
    difficulty: draft.difficulty,
    distance: draft.distance,
    elevation: draft.elevation,
    price: draft.price,
    age_requirement: draft.age_requirement,
    fitness_requirements: draft.fitness_requirements,
    short_description: draft.short_description,
    description: draft.description,
    highlights: splitNonEmptyLines(draft.highlightsText),
    ...(canEditInstagramHighlights
      ? { instagram_highlights_url: draft.instagram_highlights_url }
      : {}),
    inclusions: splitNonEmptyLines(draft.inclusionsText),
    exclusions: splitNonEmptyLines(draft.exclusionsText),
    itinerary: cleanItinerary,
    cover_image_url: draft.cover_image_url,
    is_published: draft.is_published,
  };

  if (includeScheduleEvent && draft.start_date.trim()) {
    base.schedule_event = {
      start_date: draft.start_date.trim(),
      end_date: draft.end_date.trim() || null,
      start_time: draft.start_time.trim() || null,
      end_time: draft.end_time.trim() || null,
      max_participants: draft.max_participants.trim() || null,
      registration_deadline: draft.registration_deadline.trim() || null,
      map_url: draft.map_url.trim() || null,
      registration_instructions: draft.registration_instructions.trim() || null,
      status: draft.is_published ? "published" : "draft",
    };
  }

  if (!includeExtended) return base;
  return {
    ...base,
    slug: draft.slug,
    safety_guidelines: draft.safety_guidelines,
    facilities: draft.facilities,
    accommodation_info: draft.accommodation_info,
    travel_arrangements: draft.travel_arrangements,
    supervision_info: draft.supervision_info,
    cover_image_alt: draft.cover_image_alt,
  };
}

export interface OfferFormDraft {
  title: string;
  badge: string;
  discount_text: string;
  coupon_code: string;
  original_price: string;
  offer_price: string;
  valid_until: string;
  description: string;
  cta_label: string;
  cta_url: string;
  cover_image_url: string;
  sort_order: string;
  is_published: boolean;
}

export function createEmptyOfferDraft(): OfferFormDraft {
  return {
    title: "",
    badge: "",
    discount_text: "",
    coupon_code: "",
    original_price: "",
    offer_price: "",
    valid_until: "",
    description: "",
    cta_label: "Claim Offer",
    cta_url: "/events",
    cover_image_url: "",
    sort_order: "0",
    is_published: true,
  };
}

export function offerToDraft(offer: OfferRecord): OfferFormDraft {
  return {
    title: offer.title,
    badge: offer.badge || "",
    discount_text: offer.discount_text || "",
    coupon_code: offer.coupon_code || "",
    original_price:
      offer.original_price === null || offer.original_price === undefined
        ? ""
        : String(offer.original_price),
    offer_price:
      offer.offer_price === null || offer.offer_price === undefined
        ? ""
        : String(offer.offer_price),
    valid_until: offer.valid_until || "",
    description: offer.description || "",
    cta_label: offer.cta_label || "",
    cta_url: offer.cta_url || "",
    cover_image_url: offer.cover_image_url || "",
    sort_order: String(offer.sort_order ?? 0),
    is_published: offer.is_published,
  };
}

export function offerDraftToPayload(draft: OfferFormDraft): Record<string, unknown> {
  return {
    title: draft.title.trim(),
    badge: draft.badge.trim(),
    discount_text: draft.discount_text.trim(),
    coupon_code: draft.coupon_code.trim().toUpperCase(),
    original_price: draft.original_price.trim(),
    offer_price: draft.offer_price.trim(),
    valid_until: draft.valid_until.trim(),
    description: draft.description.trim(),
    cta_label: draft.cta_label.trim(),
    cta_url: draft.cta_url.trim(),
    cover_image_url: draft.cover_image_url.trim(),
    sort_order: draft.sort_order.trim() || "0",
    is_published: draft.is_published,
  };
}
