import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { releaseAdminSessionSlot } from "@/lib/auth/admin-session-store";
import {
  ADMIN_SLOT_COOKIE,
  LOCAL_SESSION_COOKIE,
  verifyLocalSessionToken,
} from "@/lib/auth/local-session";

export async function POST() {
  const cookieStore = await cookies();
  const localSession = verifyLocalSessionToken(
    cookieStore.get(LOCAL_SESSION_COOKIE)?.value
  );
  const slotSession = verifyLocalSessionToken(
    cookieStore.get(ADMIN_SLOT_COOKIE)?.value
  );

  await Promise.all([
    releaseAdminSessionSlot(localSession?.sessionId),
    releaseAdminSessionSlot(slotSession?.sessionId),
  ]);

  const response = NextResponse.json({ success: true });
  response.cookies.set(LOCAL_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(ADMIN_SLOT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
