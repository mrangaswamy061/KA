import { cookies } from "next/headers";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { hasSupabaseAdminKey } from "@/lib/supabase/admin";
import { isAdminSessionSlotActive } from "@/lib/auth/admin-session-store";
import {
  ADMIN_SLOT_COOKIE,
  getLocalStaffProfile,
  isLocalAdminLoginEnabled,
  verifyLocalSessionToken,
} from "@/lib/auth/local-session";
import type { Profile } from "@/types/database";

export function hasSupabaseConfigMismatch(): boolean {
  return isSupabaseServerConfigured() && !hasSupabaseAdminKey();
}

export interface StaffAuthState {
  profile: Profile | null;
  reason: "ok" | "unauthenticated" | "unauthorized";
}

export async function getAuthenticatedStaffState(): Promise<StaffAuthState> {
  if (isLocalAdminLoginEnabled()) {
    const localProfile = await getLocalStaffProfile();
    if (localProfile) return { profile: localProfile, reason: "ok" };
  }

  if (!isSupabaseServerConfigured()) {
    return { profile: null, reason: "unauthenticated" };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return { profile: null, reason: "unauthenticated" };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { profile: null, reason: "unauthenticated" };

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) return { profile: null, reason: "unauthorized" };
  if (profile.role !== "admin" && profile.role !== "content_manager") {
    return { profile: null, reason: "unauthorized" };
  }

  const cookieStore = await cookies();
  const slotToken = cookieStore.get(ADMIN_SLOT_COOKIE)?.value;
  const slot = verifyLocalSessionToken(slotToken);
  if (!slot?.sessionId || !(await isAdminSessionSlotActive(slot.sessionId))) {
    return { profile: null, reason: "unauthenticated" };
  }

  return { profile: profile as Profile, reason: "ok" };
}

export async function getAuthenticatedStaffProfile(): Promise<Profile | null> {
  const { profile } = await getAuthenticatedStaffState();
  return profile;
}
