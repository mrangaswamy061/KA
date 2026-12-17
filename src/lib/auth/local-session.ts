import { cookies } from "next/headers";
import type { Profile } from "@/types/database";
import { isAdminSessionSlotActive } from "./admin-session-store";
import { LOCAL_SESSION_COOKIE, verifyLocalSessionToken } from "./local-token";

export {
  ADMIN_SLOT_COOKIE,
  LOCAL_SESSION_COOKIE,
  REMEMBER_ADMIN_MAX_AGE_SECONDS,
  SESSION_ADMIN_MAX_AGE_SECONDS,
  getLocalAdminEmail,
  isLocalAdminLoginEnabled,
  verifyLocalAdminCredentials,
  signLocalSessionToken,
  verifyLocalSessionToken,
} from "./local-token";

export async function getLocalStaffProfile(): Promise<Profile | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  const session = verifyLocalSessionToken(token);
  if (!session) return null;
  if (session.sessionId) {
    const active = await isAdminSessionSlotActive(session.sessionId);
    if (!active) return null;
  }

  return {
    id: "local-admin",
    email: session.email,
    full_name: "Kaggadu Administrator",
    role: "admin",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}
