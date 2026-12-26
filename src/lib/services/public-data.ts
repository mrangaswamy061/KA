import { cache } from "react";
import { unstable_cache } from "next/cache";
import { PUBLIC_DATA_CACHE_TAG } from "@/lib/cache/revalidate";
import { readLocalDb } from "@/lib/db/local-store";
import { syncConductedEventsToDraft } from "@/lib/events/auto-archive";
import { filterUpcomingEvents } from "@/lib/events/weekend";
import {
  attachEventBookingCounts,
  hydrateEventsWithBookingDetails,
} from "@/lib/services/event-enrichment";
import {
  normalizeAdventureRecord,
  normalizeEventRecord,
} from "@/lib/events/instagram-highlights";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import { getIstTodayDateString } from "@/lib/utils/format";
import type {
  Adventure,
  AdventureCategory,
  EventCategory,
  EventImage,
  EventRecord,
  TrekLeader,
  WebsiteSettings,
} from "@/types/database";

const PUBLIC_EVENT_STATUSES = [
  "published",
  "fully_booked",
  "registration_closed",
  "completed",
];

const PUBLIC_CACHE_REVALIDATE_SECONDS = 60;

const fetchCachedWebsiteSettings = unstable_cache(
  async (): Promise<WebsiteSettings> => {
    const local = readLocalDb().website_settings;
    const supabase = createPublicSupabaseClient();
    if (!supabase) return local;

    const { data, error } = await supabase
      .from("website_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return local;
    }

    return {
      ...local,
      ...data,
      whatsapp_number:
        data.whatsapp_number ||
        process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
        local.whatsapp_number,
      google_analytics_id:
        data.google_analytics_id ||
        process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
        null,
    };
  },
  ["public-website-settings"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedAdventures = unstable_cache(
  async (category: string): Promise<Adventure[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return [];

    let query = supabase
      .from("adventures")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return (data as Adventure[]).map(normalizeAdventureRecord);
  },
  ["public-adventures"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedAdventureBySlug = unstable_cache(
  async (
    category: string,
    slug: string
  ): Promise<{
    adventure: Adventure;
    gallery: EventImage[];
    upcomingEvents: EventRecord[];
  } | null> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return null;

    const { data: adventure, error } = await supabase
      .from("adventures")
      .select("*")
      .eq("category", category)
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !adventure) return null;

    const [{ data: gallery }, { data: rawEvents }] = await Promise.all([
      supabase
        .from("event_images")
        .select("*")
        .eq("adventure_id", adventure.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("events")
        .select("*")
        .eq("adventure_id", adventure.id)
        .in("status", PUBLIC_EVENT_STATUSES)
        .order("start_date", { ascending: true }),
    ]);

    const upcomingEvents = await attachEventBookingCounts(
      ((rawEvents as EventRecord[]) || []).map(normalizeEventRecord)
    );

    return {
      adventure: normalizeAdventureRecord(adventure as Adventure),
      gallery: (gallery as EventImage[]) || [],
      upcomingEvents,
    };
  },
  ["public-adventure-by-slug"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedEvents = unstable_cache(
  async (category: string): Promise<EventRecord[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return [];

    let query = supabase
      .from("events")
      .select("*")
      .in("status", PUBLIC_EVENT_STATUSES)
      .order("start_date", { ascending: true });

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return hydrateEventsWithBookingDetails(data as EventRecord[]);
  },
  ["public-events"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedEventBySlug = unstable_cache(
  async (
    slug: string
  ): Promise<{ event: EventRecord; gallery: EventImage[] } | null> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return null;

    const { data: event, error } = await supabase
      .from("events")
      .select("*")
      .eq("slug", slug)
      .in("status", PUBLIC_EVENT_STATUSES)
      .maybeSingle();

    if (error || !event) return null;

    const [{ data: gallery }, hydratedList] = await Promise.all([
      supabase
        .from("event_images")
        .select("*")
        .eq("event_id", event.id)
        .order("sort_order", { ascending: true }),
      hydrateEventsWithBookingDetails([event as EventRecord]),
    ]);

    return {
      event: hydratedList[0] ?? (event as EventRecord),
      gallery: (gallery as EventImage[]) || [],
    };
  },
  ["public-event-by-slug"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedTrekLeaders = unstable_cache(
  async (): Promise<TrekLeader[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("trek_leaders")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    if (error || !data) return [];
    return data as TrekLeader[];
  },
  ["public-trek-leaders"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedTrekLeaderBySlug = unstable_cache(
  async (slug: string): Promise<TrekLeader | null> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("trek_leaders")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) return null;
    return data as TrekLeader;
  },
  ["public-trek-leader-by-slug"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

export const getWebsiteSettings = cache(async (): Promise<WebsiteSettings> => {
  if (!createPublicSupabaseClient()) {
    return readLocalDb().website_settings;
  }
  return fetchCachedWebsiteSettings();
});

export const getPublishedAdventures = cache(
  async (category?: AdventureCategory): Promise<Adventure[]> => {
    if (!createPublicSupabaseClient()) {
      const items = readLocalDb()
        .adventures.filter((a) => a.is_published)
        .map(normalizeAdventureRecord);
      return category ? items.filter((a) => a.category === category) : items;
    }
    return fetchCachedAdventures(category ?? "");
  }
);

export const getPublishedAdventureBySlug = cache(
  async (
    category: AdventureCategory,
    slug: string
  ): Promise<{
    adventure: Adventure;
    gallery: EventImage[];
    upcomingEvents: EventRecord[];
  } | null> => {
    const today = getIstTodayDateString();
    if (!createPublicSupabaseClient()) {
      const db = readLocalDb();
      const adventure = db.adventures.find(
        (a) => a.category === category && a.slug === slug && a.is_published
      );
      if (!adventure) return null;
      const gallery = db.event_images
        .filter((i) => i.adventure_id === adventure.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      const rawEvents = db.events.filter(
        (e) =>
          e.adventure_id === adventure.id &&
          PUBLIC_EVENT_STATUSES.includes(e.status)
      );
      const upcomingEvents = await attachEventBookingCounts(
        filterUpcomingEvents(rawEvents.map(normalizeEventRecord), today)
      );
      return {
        adventure: normalizeAdventureRecord(adventure),
        gallery,
        upcomingEvents,
      };
    }

    const res = await fetchCachedAdventureBySlug(category, slug);
    if (!res) return null;
    return {
      ...res,
      upcomingEvents: filterUpcomingEvents(res.upcomingEvents, today),
    };
  }
);

const getPublishedEventsByKey = cache(
  async (
    category: string,
    upcomingOnly: boolean,
    limit: number
  ): Promise<EventRecord[]> => {
    await syncConductedEventsToDraft({ revalidate: false });
    let items: EventRecord[];
    if (!createPublicSupabaseClient()) {
      const raw = readLocalDb().events.filter((e) =>
        PUBLIC_EVENT_STATUSES.includes(e.status)
      );
      const byCategory = category ? raw.filter((e) => e.category === category) : raw;
      items = await hydrateEventsWithBookingDetails(byCategory);
      items.sort((a, b) => a.start_date.localeCompare(b.start_date));
    } else {
      items = await fetchCachedEvents(category);
    }

    const filtered = upcomingOnly
      ? filterUpcomingEvents(items, getIstTodayDateString())
      : items;
    return limit > 0 ? filtered.slice(0, limit) : filtered;
  }
);

export async function getPublishedEvents(options?: {
  category?: EventCategory;
  upcomingOnly?: boolean;
  limit?: number;
}): Promise<EventRecord[]> {
  return getPublishedEventsByKey(
    options?.category ?? "",
    Boolean(options?.upcomingOnly),
    options?.limit ?? 0
  );
}

export const getPublishedEventBySlug = cache(
  async (
    slug: string
  ): Promise<{ event: EventRecord; gallery: EventImage[] } | null> => {
    if (!createPublicSupabaseClient()) {
      const db = readLocalDb();
      const event = db.events.find(
        (e) => e.slug === slug && PUBLIC_EVENT_STATUSES.includes(e.status)
      );
      if (!event) return null;
      const gallery = db.event_images
        .filter((i) => i.event_id === event.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      const hydratedList = await hydrateEventsWithBookingDetails([event]);
      return { event: hydratedList[0] ?? event, gallery };
    }

    return fetchCachedEventBySlug(slug);
  }
);

export const getPublishedTrekLeaders = cache(async (): Promise<TrekLeader[]> => {
  if (!createPublicSupabaseClient()) {
    return readLocalDb()
      .trek_leaders.filter((l) => l.is_published)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  return fetchCachedTrekLeaders();
});

export const getPublishedTrekLeaderBySlug = cache(
  async (slug: string): Promise<TrekLeader | null> => {
    if (!createPublicSupabaseClient()) {
      return (
        readLocalDb().trek_leaders.find(
          (l) => l.slug === slug && l.is_published
        ) || null
      );
    }

    return fetchCachedTrekLeaderBySlug(slug);
  }
);
