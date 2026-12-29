import { revalidatePublicContent } from "@/lib/cache/revalidate";
import { readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getIstTodayDateString } from "@/lib/utils/format";
import type { EventStatus } from "@/types/database";

const ARCHIVABLE_STATUSES: EventStatus[] = [
  "published",
  "fully_booked",
  "registration_closed",
  "completed",
];

const COOLDOWN_MS = 60_000;

let lastSyncedAt = 0;
let lastSyncedDate = "";
let inFlightSync: Promise<number> | null = null;

export function isConductedEvent(
  event: { start_date: string; end_date: string | null; status: EventStatus },
  todayIst = getIstTodayDateString()
): boolean {
  if (!ARCHIVABLE_STATUSES.includes(event.status)) return false;
  const effectiveEnd = event.end_date || event.start_date;
  return Boolean(effectiveEnd && effectiveEnd < todayIst);
}

/**
 * Moves already-identified conducted event IDs back to "draft" without an extra SELECT.
 */
export async function archiveConductedEventIds(
  expiredIds: string[],
  options?: { revalidate?: boolean }
): Promise<number> {
  if (expiredIds.length === 0) return 0;
  try {
    const supabase = createAdminSupabaseClient();
    const updatedAt = new Date().toISOString();
    let changedCount = 0;

    if (!supabase) {
      const idSet = new Set(expiredIds);
      const db = readLocalDb();
      for (let i = 0; i < db.events.length; i++) {
        if (idSet.has(db.events[i].id) && ARCHIVABLE_STATUSES.includes(db.events[i].status)) {
          db.events[i] = { ...db.events[i], status: "draft", updated_at: updatedAt };
          changedCount++;
        }
      }
      if (changedCount > 0) writeLocalDb(db);
    } else {
      const { error: updateErr } = await supabase
        .from("events")
        .update({ status: "draft", updated_at: updatedAt })
        .in("id", expiredIds);
      if (!updateErr) {
        changedCount = expiredIds.length;
      }
    }

    lastSyncedAt = Date.now();
    lastSyncedDate = getIstTodayDateString();

    if (changedCount > 0 && options?.revalidate !== false) {
      try {
        revalidatePublicContent();
      } catch {
        // Ignore when called during server render.
      }
    }
    return changedCount;
  } catch {
    return 0;
  }
}

/**
 * Automatically moves events whose end_date (or start_date) is before today's IST date
 * from active/published states back to "draft".
 */
export async function syncConductedEventsToDraft(options?: {
  force?: boolean;
  revalidate?: boolean;
}): Promise<number> {
  const todayIst = getIstTodayDateString();
  const now = Date.now();

  if (
    !options?.force &&
    lastSyncedDate === todayIst &&
    now - lastSyncedAt < COOLDOWN_MS
  ) {
    return 0;
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    try {
      const supabase = createAdminSupabaseClient();
      const updatedAt = new Date().toISOString();
      let changedCount = 0;

      if (!supabase) {
        const db = readLocalDb();
        for (let i = 0; i < db.events.length; i++) {
          if (isConductedEvent(db.events[i], todayIst)) {
            db.events[i] = {
              ...db.events[i],
              status: "draft",
              updated_at: updatedAt,
            };
            changedCount++;
          }
        }
        if (changedCount > 0) {
          writeLocalDb(db);
        }
      } else {
        const { data: candidates, error: fetchErr } = await supabase
          .from("events")
          .select("id, start_date, end_date, status")
          .in("status", ARCHIVABLE_STATUSES);

        if (!fetchErr && candidates) {
          const expiredIds = candidates
            .filter((ev) =>
              isConductedEvent(
                {
                  start_date: String(ev.start_date),
                  end_date: ev.end_date ? String(ev.end_date) : null,
                  status: ev.status as EventStatus,
                },
                todayIst
              )
            )
            .map((ev) => String(ev.id));

          if (expiredIds.length > 0) {
            const { error: updateErr } = await supabase
              .from("events")
              .update({ status: "draft", updated_at: updatedAt })
              .in("id", expiredIds);

            if (!updateErr) {
              changedCount = expiredIds.length;
            }
          }
        }
      }

      lastSyncedAt = Date.now();
      lastSyncedDate = todayIst;

      if (changedCount > 0 && options?.revalidate !== false) {
        try {
          revalidatePublicContent();
        } catch {
          // Ignore when called during server render; ISR / client filter handles display.
        }
      }

      return changedCount;
    } catch {
      return 0;
    } finally {
      inFlightSync = null;
    }
  })();

  return inFlightSync;
}
