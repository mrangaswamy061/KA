import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

const globalAdmin = globalThis as typeof globalThis & {
  __kaggaduAdminClient?: { key: string; client: SupabaseClient };
};

/**
 * Server-only Supabase admin client using SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY.
 * Reuses a cached client per (url, key) pair to preserve HTTP keep-alive connections.
 * NEVER import this module in client components.
 */
export function hasSupabaseAdminKey(): boolean {
  return Boolean(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function createAdminSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    return null;
  }

  const cacheKey = `${url}|${serviceRoleKey}`;
  if (globalAdmin.__kaggaduAdminClient?.key === cacheKey) {
    return globalAdmin.__kaggaduAdminClient.client;
  }

  const client = createSupabaseClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  globalAdmin.__kaggaduAdminClient = { key: cacheKey, client };
  return client;
}
