import { revalidatePath, revalidateTag } from "next/cache";

export const PUBLIC_DATA_CACHE_TAG = "public-data";

/**
 * Immediately expires cached public data and route caches after admin writes.
 */
export function revalidatePublicContent(): void {
  revalidateTag(PUBLIC_DATA_CACHE_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}
