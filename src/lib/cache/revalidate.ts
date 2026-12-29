import { revalidatePath, revalidateTag } from "next/cache";

export const PUBLIC_DATA_CACHE_TAG = "public-data";

/**
 * Immediately expires cached public data and route caches after admin writes.
 * Pass specific `paths` to avoid invalidating unrelated route segments.
 */
export function revalidatePublicContent(paths?: string[]): void {
  revalidateTag(PUBLIC_DATA_CACHE_TAG, { expire: 0 });
  if (paths && paths.length > 0) {
    for (const p of paths) {
      revalidatePath(p);
    }
    return;
  }
  revalidatePath("/", "layout");
}
