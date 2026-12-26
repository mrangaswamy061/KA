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

/**
 * Detects PostgREST/Postgres missing-column errors for newly added optional columns
 * so writes never fail with HTTP 400/500 before SQL migration 004 is applied.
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
 */
export async function executeWithOptionalColumnFallback<T>(
  payload: Record<string, unknown>,
  run: (
    safePayload: Record<string, unknown>
  ) => Promise<{ data: T | null; error: { message: string } | null }>
): Promise<{
  data: T | null;
  error: { message: string } | null;
  omittedColumns: string[];
}> {
  const workingPayload: Record<string, unknown> = { ...payload };
  const omittedColumns: string[] = [];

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
  }

  return {
    data: null,
    error: { message: "Database schema fallback limit exceeded." },
    omittedColumns,
  };
}
