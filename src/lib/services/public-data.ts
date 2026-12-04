import { cache } from "react";
import { unstable_cache } from "next/cache";
import { PUBLIC_DATA_CACHE_TAG } from "@/lib/cache/revalidate";
import { readLocalDb } from "@/lib/db/local-store";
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
    return data as Adventure[];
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

    const [{ data: gallery }, { data: upcomingEvents }] = await Promise.all([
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

    return {
      adventure: adventure as Adventure,
      gallery: (gallery as EventImage[]) || [],
      upcomingEvents: (upcomingEvents as EventRecord[]) || [],
    };
  },
  ["public-adventure-by-slug"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

const fetchCachedEvents = unstable_cache(
  async (
    category: string,
    upcomingFromDate: string,
    limit: number
  ): Promise<EventRecord[]> => {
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
    if (upcomingFromDate) {
      query = query.gte("start_date", upcomingFromDate);
    }
    if (limit > 0) {
      query = query.limit(limit);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data as EventRecord[];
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

    const { data: gallery } = await supabase
      .from("event_images")
      .select("*")
      .eq("event_id", event.id)
      .order("sort_order", { ascending: true });

    return {
      event: event as EventRecord,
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
      const items = readLocalDb().adventures.filter((a) => a.is_published);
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
    if (!createPublicSupabaseClient()) {
      const db = readLocalDb();
      const adventure = db.adventures.find(
        (a) => a.category === category && a.slug === slug && a.is_published
      );
      if (!adventure) return null;
      const gallery = db.event_images
        .filter((i) => i.adventure_id === adventure.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      const upcomingEvents = db.events
        .filter(
          (e) =>
            e.adventure_id === adventure.id &&
            PUBLIC_EVENT_STATUSES.includes(e.status)
        )
        .sort((a, b) => a.start_date.localeCompare(b.start_date));
      return { adventure, gallery, upcomingEvents };
    }

    return fetchCachedAdventureBySlug(category, slug);
  }
);

const getPublishedEventsByKey = cache(
  async (
    category: string,
    upcomingFromDate: string,
    limit: number
  ): Promise<EventRecord[]> => {
    if (!createPublicSupabaseClient()) {
      let items = readLocalDb().events.filter((e) =>
        PUBLIC_EVENT_STATUSES.includes(e.status)
      );
      if (category) {
        items = items.filter((e) => e.category === category);
      }
      if (upcomingFromDate) {
        items = items.filter((e) => e.start_date >= upcomingFromDate);
      }
      items.sort((a, b) => a.start_date.localeCompare(b.start_date));
      return limit > 0 ? items.slice(0, limit) : items;
    }

    return fetchCachedEvents(category, upcomingFromDate, limit);
  }
);

export async function getPublishedEvents(options?: {
  category?: EventCategory;
  upcomingOnly?: boolean;
  limit?: number;
}): Promise<EventRecord[]> {
  return getPublishedEventsByKey(
    options?.category ?? "",
    options?.upcomingOnly ? getIstTodayDateString() : "",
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
      return { event, gallery };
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
