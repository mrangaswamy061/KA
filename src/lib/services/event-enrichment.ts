import { readLocalDb } from "@/lib/db/local-store";
import {
  normalizeAdventureRecord,
  normalizeEventRecord,
} from "@/lib/events/instagram-highlights";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type { Adventure, EventRecord } from "@/types/database";

const ACTIVE_BOOKING_STATUSES = ["new", "contacted", "confirmed"] as const;

/**
 * Computes total active booked seats per event ID from registrations and
 * volunteer_registrations without returning or exposing any participant PII.
 */
export async function fetchActiveBookedCountsMap(
  eventIds: string[]
): Promise<Map<string, number> | null> {
  const uniqueIds = Array.from(new Set(eventIds.filter(Boolean)));
  if (uniqueIds.length === 0) return new Map();

  const adminClient = createAdminSupabaseClient();
  if (!adminClient) {
    if (createPublicSupabaseClient()) {
      // Public Supabase mode without admin key cannot read staff-only registrations.
      return null;
    }
    const db = readLocalDb();
    const map = new Map<string, number>();
    const activeSet = new Set<string>(ACTIVE_BOOKING_STATUSES);
    for (const row of [...db.registrations, ...db.volunteer_registrations]) {
      if (uniqueIds.includes(row.event_id) && activeSet.has(row.status)) {
        map.set(row.event_id, (map.get(row.event_id) || 0) + (row.participants_count || 0));
      }
    }
    return map;
  }

  const [{ data: regs, error: regErr }, { data: volRegs, error: volErr }] =
    await Promise.all([
      adminClient
        .from("registrations")
        .select("event_id, participants_count")
        .in("event_id", uniqueIds)
        .in("status", [...ACTIVE_BOOKING_STATUSES]),
      adminClient
        .from("volunteer_registrations")
        .select("event_id, participants_count")
        .in("event_id", uniqueIds)
        .in("status", [...ACTIVE_BOOKING_STATUSES]),
    ]);

  if (regErr && volErr) {
    return null;
  }

  const counts = new Map<string, number>();
  for (const row of [...(regs || []), ...(volRegs || [])]) {
    const evId = row.event_id as string;
    const count = Number(row.participants_count || 0);
    counts.set(evId, (counts.get(evId) || 0) + count);
  }
  return counts;
}

/**
 * Attaches real server-side booked seat counts onto EventRecord items without modifying PII.
 */
export async function attachEventBookingCounts(
  events: EventRecord[]
): Promise<EventRecord[]> {
  if (events.length === 0) return events;
  const countsMap = await fetchActiveBookedCountsMap(events.map((e) => e.id));
  if (!countsMap) return events;
  return events.map((ev) => ({
    ...ev,
    registered_count: countsMap.get(ev.id) ?? 0,
  }));
}

/**
 * Attaches both booked seat counts and linked Adventure records to events cleanly.
 */
export async function hydrateEventsWithBookingDetails(
  events: EventRecord[]
): Promise<EventRecord[]> {
  if (events.length === 0) return events;

  const adventureIds = Array.from(
    new Set(events.map((e) => e.adventure_id).filter((id): id is string => Boolean(id)))
  );
  const publicClient = createPublicSupabaseClient();

  const adventurePromise: Promise<Map<string, Adventure>> = (async () => {
    const map = new Map<string, Adventure>();
    if (adventureIds.length === 0) return map;
    if (publicClient) {
      const { data: advs } = await publicClient
        .from("adventures")
        .select("*")
        .in("id", adventureIds)
        .eq("is_published", true);
      if (advs) {
        return new Map(
          (advs as Adventure[]).map((a) => {
            const norm = normalizeAdventureRecord(a);
            return [norm.id, norm];
          })
        );
      }
      return map;
    }
    const db = readLocalDb();
    return new Map(
      db.adventures
        .filter((a) => a.is_published && adventureIds.includes(a.id))
        .map((a) => {
          const norm = normalizeAdventureRecord(a);
          return [norm.id, norm];
        })
    );
  })();

  const [adventureById, counted] = await Promise.all([
    adventurePromise,
    attachEventBookingCounts(events),
  ]);
  return counted.map((ev) =>
    normalizeEventRecord({
      ...ev,
      adventure: ev.adventure_id ? adventureById.get(ev.adventure_id) ?? null : null,
    })
  );
}
