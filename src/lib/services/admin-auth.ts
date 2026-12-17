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

export async function getAuthenticatedStaffProfile(): Promise<Profile | null> {
  if (isLocalAdminLoginEnabled()) {
    const localProfile = await getLocalStaffProfile();
    if (localProfile) return localProfile;
  }

  if (!isSupabaseServerConfigured()) {
    return null;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) return null;
  if (profile.role !== "admin" && profile.role !== "content_manager") {
    return null;
  }

  const cookieStore = await cookies();
  const slotToken = cookieStore.get(ADMIN_SLOT_COOKIE)?.value;
  const slot = verifyLocalSessionToken(slotToken);
  if (!slot?.sessionId || !(await isAdminSessionSlotActive(slot.sessionId))) {
    return null;
  }

  return profile as Profile;
}
