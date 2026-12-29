import crypto from "node:crypto";
import {
  readLocalDb,
  writeLocalDb,
  type StoredAdminSession,
} from "@/lib/db/local-store";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  downloadPrivateJson,
  uploadPrivateJson,
} from "@/lib/supabase/private-storage";
import {
  REMEMBER_ADMIN_MAX_AGE_SECONDS,
  SESSION_ADMIN_MAX_AGE_SECONDS,
} from "./local-token";

export const MAX_ACTIVE_ADMIN_SESSIONS = 2;
const SESSIONS_OBJECT_PATH = "auth/admin-sessions.json";
const SESSION_READ_CACHE_TTL_MS = 30_000;

interface SessionCacheEntry {
  urlKey: string;
  sessions: StoredAdminSession[];
  fetchedAt: number;
}

const globalSessions = globalThis as typeof globalThis & {
  __kaggaduAdminSessions?: StoredAdminSession[];
  __kaggaduAdminSessionsCache?: SessionCacheEntry;
};

function pruneExpired(sessions: StoredAdminSession[], now = Date.now()): StoredAdminSession[] {
  return sessions.filter(
    (s) =>
      s &&
      typeof s.id === "string" &&
      typeof s.expiresAt === "number" &&
      s.expiresAt > now
  );
}

async function readActiveSessions(options?: { allowCache?: boolean }): Promise<StoredAdminSession[]> {
  const now = Date.now();
  const supabase = createAdminSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const active = pruneExpired(db.admin_sessions || [], now);
    if (active.length !== (db.admin_sessions || []).length) {
      db.admin_sessions = active;
      writeLocalDb(db);
    }
    return active;
  }

  const urlKey = process.env.NEXT_PUBLIC_SUPABASE_URL || "default";
  const cached = globalSessions.__kaggaduAdminSessionsCache;
  if (
    options?.allowCache &&
    cached &&
    cached.urlKey === urlKey &&
    now - cached.fetchedAt < SESSION_READ_CACHE_TTL_MS
  ) {
    return pruneExpired(cached.sessions, now);
  }

  const remote = await downloadPrivateJson<StoredAdminSession[]>(SESSIONS_OBJECT_PATH);
  if (Array.isArray(remote)) {
    const active = pruneExpired(remote, now);
    globalSessions.__kaggaduAdminSessions = active;
    globalSessions.__kaggaduAdminSessionsCache = {
      urlKey,
      sessions: active,
      fetchedAt: now,
    };
    return active;
  }

  return pruneExpired(globalSessions.__kaggaduAdminSessions || [], now);
}

async function writeActiveSessions(sessions: StoredAdminSession[]): Promise<void> {
  const clean = pruneExpired(sessions);
  const urlKey = process.env.NEXT_PUBLIC_SUPABASE_URL || "default";
  globalSessions.__kaggaduAdminSessions = clean;
  globalSessions.__kaggaduAdminSessionsCache = {
    urlKey,
    sessions: clean,
    fetchedAt: Date.now(),
  };

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    db.admin_sessions = clean;
    writeLocalDb(db);
    return;
  }

  await uploadPrivateJson(SESSIONS_OBJECT_PATH, clean);
}

export async function claimAdminSessionSlot(params: {
  email: string;
  existingSessionId?: string | null;
  rememberMe?: boolean;
}): Promise<
  | { ok: true; sessionId: string; ttlSeconds: number }
  | { ok: false; error: string }
> {
  const now = Date.now();
  const ttlSeconds =
    params.rememberMe !== false
      ? REMEMBER_ADMIN_MAX_AGE_SECONDS
      : SESSION_ADMIN_MAX_AGE_SECONDS;
  const expiresAt = now + ttlSeconds * 1000;
  const normalizedEmail = params.email.trim().toLowerCase();

  const active = await readActiveSessions();

  if (params.existingSessionId) {
    const existingIdx = active.findIndex((s) => s.id === params.existingSessionId);
    if (existingIdx !== -1) {
      const updated = [...active];
      updated[existingIdx] = {
        ...updated[existingIdx],
        email: normalizedEmail,
        expiresAt,
      };
      await writeActiveSessions(updated);
      return { ok: true, sessionId: params.existingSessionId, ttlSeconds };
    }
  }

  if (active.length >= MAX_ACTIVE_ADMIN_SESSIONS) {
    return {
      ok: false,
      error:
        "Maximum 2 active admin logins allowed at a time. Please sign out from another device first.",
    };
  }

  const sessionId = crypto.randomUUID();
  const next: StoredAdminSession[] = [
    ...active,
    {
      id: sessionId,
      email: normalizedEmail,
      createdAt: now,
      expiresAt,
    },
  ];
  await writeActiveSessions(next);

  return { ok: true, sessionId, ttlSeconds };
}

export async function isAdminSessionSlotActive(
  sessionId: string | null | undefined
): Promise<boolean> {
  if (!sessionId) return false;
  const active = await readActiveSessions({ allowCache: true });
  return active.some((s) => s.id === sessionId);
}

export async function releaseAdminSessionSlot(
  sessionId: string | null | undefined
): Promise<void> {
  if (!sessionId) return;
  const active = await readActiveSessions();
  const remaining = active.filter((s) => s.id !== sessionId);
  if (remaining.length !== active.length) {
    await writeActiveSessions(remaining);
  }
}
