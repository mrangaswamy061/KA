import { cache } from "react";
import { unstable_cache } from "next/cache";
import { PUBLIC_DATA_CACHE_TAG } from "@/lib/cache/revalidate";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import {
  filterActiveOffers,
  sortOffers,
  type NormalizedOfferFields,
} from "@/lib/offers/helpers";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  downloadPrivateJson,
  uploadPrivateJson,
} from "@/lib/supabase/private-storage";
import { getIstTodayDateString } from "@/lib/utils/format";
import type { OfferRecord } from "@/types/database";

const OFFERS_STORAGE_PATH = "content/offers.json";
const MISSING_TABLE_TTL_MS = 5 * 60 * 1000;
const PUBLIC_CACHE_REVALIDATE_SECONDS = 60;

let offersTableMissingUntil = 0;

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "PGRST205" || error.code === "42P01") return true;
  return /could not find the table|relation .*offers.* does not exist/i.test(
    error.message || ""
  );
}

async function readOffersFromStorage(): Promise<OfferRecord[]> {
  const stored = await downloadPrivateJson<OfferRecord[]>(OFFERS_STORAGE_PATH);
  return Array.isArray(stored) ? sortOffers(stored) : [];
}

async function writeOffersToStorage(offers: OfferRecord[]): Promise<boolean> {
  return uploadPrivateJson(OFFERS_STORAGE_PATH, sortOffers(offers));
}

async function loadAllOffersRaw(): Promise<OfferRecord[]> {
  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return sortOffers(readLocalDb().offers || []);
  }

  if (Date.now() >= offersTableMissingUntil) {
    const { data, error } = await supabase
      .from("offers")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (!error && data) {
      return sortOffers(data as OfferRecord[]);
    }
    if (isMissingTableError(error)) {
      offersTableMissingUntil = Date.now() + MISSING_TABLE_TTL_MS;
    } else {
      return [];
    }
  }

  return readOffersFromStorage();
}

const fetchCachedAllOffers = unstable_cache(
  async (): Promise<OfferRecord[]> => loadAllOffersRaw(),
  ["public-offers"],
  { tags: [PUBLIC_DATA_CACHE_TAG], revalidate: PUBLIC_CACHE_REVALIDATE_SECONDS }
);

/**
 * Returns all offers (drafts, published, expired) for the admin dashboard.
 */
export async function getAllOffersForAdmin(): Promise<OfferRecord[]> {
  return loadAllOffersRaw();
}

/**
 * Returns currently active, published, non-expired offers for public pages.
 */
export const getPublishedOffers = cache(async (): Promise<OfferRecord[]> => {
  const today = getIstTodayDateString();
  const supabase = createAdminSupabaseClient();
  const all = !supabase ? await loadAllOffersRaw() : await fetchCachedAllOffers();
  return filterActiveOffers(all, today);
});

/**
 * Creates a new Offer Zone item (Supabase table -> private JSON fallback -> local DB).
 */
export async function createOffer(
  fields: NormalizedOfferFields
): Promise<{ item?: OfferRecord; error?: string; status: number }> {
  const now = new Date().toISOString();
  const supabase = createAdminSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const item: OfferRecord = {
      id: newUuid(),
      ...fields,
      created_at: now,
      updated_at: now,
    };
    db.offers = sortOffers([item, ...(db.offers || [])]);
    writeLocalDb(db);
    return { item, status: 201 };
  }

  if (Date.now() >= offersTableMissingUntil) {
    const { data, error } = await supabase
      .from("offers")
      .insert(fields)
      .select("*")
      .single();

    if (!error && data) {
      return { item: data as OfferRecord, status: 201 };
    }
    if (!isMissingTableError(error)) {
      return { error: error?.message || "Failed to create offer.", status: 400 };
    }
    offersTableMissingUntil = Date.now() + MISSING_TABLE_TTL_MS;
  }

  const existing = await readOffersFromStorage();
  const item: OfferRecord = {
    id: newUuid(),
    ...fields,
    created_at: now,
    updated_at: now,
  };
  const saved = await writeOffersToStorage([item, ...existing]);
  if (!saved) {
    return {
      error: "Unable to save offer to storage. Please check Supabase configuration.",
      status: 500,
    };
  }
  return { item, status: 201 };
}

/**
 * Updates an existing Offer Zone item by ID.
 */
export async function updateOffer(
  id: string,
  updates: Partial<NormalizedOfferFields>
): Promise<{ item?: OfferRecord; error?: string; status: number }> {
  const now = new Date().toISOString();
  const supabase = createAdminSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const list = db.offers || [];
    const idx = list.findIndex((o) => o.id === id);
    if (idx === -1) return { error: "Offer not found.", status: 404 };
    const updated: OfferRecord = { ...list[idx], ...updates, updated_at: now };
    list[idx] = updated;
    db.offers = sortOffers(list);
    writeLocalDb(db);
    return { item: updated, status: 200 };
  }

  if (Date.now() >= offersTableMissingUntil) {
    const { data, error } = await supabase
      .from("offers")
      .update({ ...updates, updated_at: now })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (!error && data) {
      return { item: data as OfferRecord, status: 200 };
    }
    if (!error && !data) {
      return { error: "Offer not found.", status: 404 };
    }
    if (!isMissingTableError(error)) {
      return { error: error?.message || "Failed to update offer.", status: 400 };
    }
    offersTableMissingUntil = Date.now() + MISSING_TABLE_TTL_MS;
  }

  const existing = await readOffersFromStorage();
  const idx = existing.findIndex((o) => o.id === id);
  if (idx === -1) return { error: "Offer not found.", status: 404 };
  const updated: OfferRecord = { ...existing[idx], ...updates, updated_at: now };
  const next = [...existing];
  next[idx] = updated;
  const saved = await writeOffersToStorage(next);
  if (!saved) {
    return { error: "Unable to save updated offer to storage.", status: 500 };
  }
  return { item: updated, status: 200 };
}

/**
 * Deletes an Offer Zone item by ID.
 */
export async function deleteOffer(
  id: string
): Promise<{ error?: string; status: number }> {
  const supabase = createAdminSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    db.offers = (db.offers || []).filter((o) => o.id !== id);
    writeLocalDb(db);
    return { status: 200 };
  }

  if (Date.now() >= offersTableMissingUntil) {
    const { error } = await supabase.from("offers").delete().eq("id", id);
    if (!error) return { status: 200 };
    if (!isMissingTableError(error)) {
      return { error: error.message || "Failed to delete offer.", status: 400 };
    }
    offersTableMissingUntil = Date.now() + MISSING_TABLE_TTL_MS;
  }

  const existing = await readOffersFromStorage();
  const next = existing.filter((o) => o.id !== id);
  const saved = await writeOffersToStorage(next);
  if (!saved) {
    return { error: "Unable to delete offer from storage.", status: 500 };
  }
  return { status: 200 };
}
