const OPTIONAL_BOOKING_COLUMNS = new Set([
  "fitness_requirements",
  "difficulty",
  "duration",
  "highlights",
  "instagram_highlights_url",
  "itinerary",
  "inclusions",
  "exclusions",
  "batch_serial_number",
]);

const MISSING_COLUMN_TTL_MS = 5 * 60 * 1000;
const missingColumnsCache = new Map<string, Map<string, number>>();

function getCachedMissingColumns(cacheKey: string): string[] {
  const entry = missingColumnsCache.get(cacheKey);
  if (!entry) return [];
  const now = Date.now();
  const active: string[] = [];
  for (const [col, expiresAt] of entry.entries()) {
    if (expiresAt > now) {
      active.push(col);
    } else {
      entry.delete(col);
    }
  }
  return active;
}

function recordMissingColumn(cacheKey: string, column: string): void {
  let entry = missingColumnsCache.get(cacheKey);
  if (!entry) {
    entry = new Map();
    missingColumnsCache.set(cacheKey, entry);
  }
  entry.set(column, Date.now() + MISSING_COLUMN_TTL_MS);
}

/**
 * Checks whether an optional column was recently observed missing for the given table.
 */
export function isOptionalColumnKnownMissing(
  cacheKey: string,
  column: string
): boolean {
  return getCachedMissingColumns(cacheKey).includes(column);
}

/**
 * Detects PostgREST/Postgres missing-column errors for newly added optional columns
 * so writes never fail with HTTP 400/500 before SQL migration 004/005 is applied.
 */
export function extractMissingOptionalColumn(
  errorMessage: string | undefined
): string | null {
  if (!errorMessage) return null;
  const match = errorMessage.match(
    /(?:Could not find the '([a-z0-9_]+)' column|column "([a-z0-9_]+)" of relation)/i
  );
  const col = match?.[1] || match?.[2];
  return col && OPTIONAL_BOOKING_COLUMNS.has(col) ? col : null;
}

/**
 * Strips any optional extended booking columns that do not yet exist in Supabase
 * and retries the query cleanly, reporting omitted column names.
 * When `cacheKey` is passed (e.g. `"events"`), known missing columns are skipped
 * upfront for 5 minutes to eliminate repeated failed roundtrips.
 */
export async function executeWithOptionalColumnFallback<T>(
  payload: Record<string, unknown>,
  run: (
    safePayload: Record<string, unknown>
  ) => Promise<{ data: T | null; error: { message: string } | null }>,
  cacheKey?: string
): Promise<{
  data: T | null;
  error: { message: string } | null;
  omittedColumns: string[];
}> {
  const workingPayload: Record<string, unknown> = { ...payload };
  const omittedColumns: string[] = [];

  if (cacheKey) {
    for (const col of getCachedMissingColumns(cacheKey)) {
      if (col in workingPayload) {
        delete workingPayload[col];
        omittedColumns.push(col);
      }
    }
  }

  for (let attempt = 0; attempt <= OPTIONAL_BOOKING_COLUMNS.size; attempt++) {
    const result = await run(workingPayload);
    if (!result.error) {
      return { data: result.data, error: null, omittedColumns };
    }
    const missingCol = extractMissingOptionalColumn(result.error.message);
    if (!missingCol || !(missingCol in workingPayload)) {
      return { data: result.data, error: result.error, omittedColumns };
    }
    delete workingPayload[missingCol];
    omittedColumns.push(missingCol);
    if (cacheKey) {
      recordMissingColumn(cacheKey, missingCol);
    }
  }

  return {
    data: null,
    error: { message: "Database schema fallback limit exceeded." },
    omittedColumns,
  };
}
