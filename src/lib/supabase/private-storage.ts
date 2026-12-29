import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminSupabaseClient } from "./admin";

export const PRIVATE_STORAGE_BUCKET = "kaggadu-private";

const ensuredBucketsByUrl = new Set<string>();

function isBucketMissingError(message: string | undefined): boolean {
  if (!message) return false;
  return /bucket not found|does not exist|no such bucket/i.test(message);
}

/**
 * Ensures the private Supabase storage bucket exists for internal exports & session state.
 */
export async function ensurePrivateBucket(
  supabase: SupabaseClient
): Promise<boolean> {
  const urlKey = process.env.NEXT_PUBLIC_SUPABASE_URL || "default";
  if (ensuredBucketsByUrl.has(urlKey)) return true;
  try {
    const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
    if (!listErr && buckets?.some((b) => b.name === PRIVATE_STORAGE_BUCKET)) {
      ensuredBucketsByUrl.add(urlKey);
      return true;
    }

    const { error: createErr } = await supabase.storage.createBucket(
      PRIVATE_STORAGE_BUCKET,
      { public: false }
    );
    if (!createErr || /already exists/i.test(createErr.message)) {
      ensuredBucketsByUrl.add(urlKey);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function uploadPrivateBytes(
  objectPath: string,
  bytes: Uint8Array | Buffer,
  contentType: string
): Promise<boolean> {
  const supabase = createAdminSupabaseClient();
  if (!supabase) return false;

  // Upload directly to avoid an extra listBuckets() roundtrip on every cold start.
  const firstAttempt = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(objectPath, bytes, { contentType, upsert: true });

  if (!firstAttempt.error) {
    ensuredBucketsByUrl.add(process.env.NEXT_PUBLIC_SUPABASE_URL || "default");
    return true;
  }

  if (!isBucketMissingError(firstAttempt.error.message)) {
    return false;
  }

  const ready = await ensurePrivateBucket(supabase);
  if (!ready) return false;

  const { error } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(objectPath, bytes, { contentType, upsert: true });

  return !error;
}

export async function downloadPrivateJson<T>(objectPath: string): Promise<T | null> {
  const supabase = createAdminSupabaseClient();
  if (!supabase) return null;

  // Attempt direct download without an upfront listBuckets() roundtrip.
  const { data, error } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .download(objectPath);

  if (error || !data) return null;
  ensuredBucketsByUrl.add(process.env.NEXT_PUBLIC_SUPABASE_URL || "default");
  try {
    const text = await data.text();
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function uploadPrivateJson(
  objectPath: string,
  value: unknown
): Promise<boolean> {
  return uploadPrivateBytes(
    objectPath,
    Buffer.from(JSON.stringify(value), "utf8"),
    "application/json"
  );
}
