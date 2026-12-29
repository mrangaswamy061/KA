import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_SLOT_COOKIE,
  LOCAL_SESSION_COOKIE,
  isLocalAdminLoginEnabled,
  verifyLocalSessionToken,
} from "@/lib/auth/local-token";

/**
 * Optimistic zero-network cookie gate for /admin/dashboard.
 * Full session, role, and active-slot verification runs inside the Server Component & API routes.
 */
export function proxy(request: NextRequest) {
  const isAdminDashboard = request.nextUrl.pathname.startsWith("/admin/dashboard");
  if (!isAdminDashboard) {
    return NextResponse.next();
  }

  if (isLocalAdminLoginEnabled()) {
    const localToken = request.cookies.get(LOCAL_SESSION_COOKIE)?.value;
    if (verifyLocalSessionToken(localToken)) {
      return NextResponse.next();
    }
  }

  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  if (hasSupabaseAuthCookie) {
    const slotSession = verifyLocalSessionToken(
      request.cookies.get(ADMIN_SLOT_COOKIE)?.value
    );
    if (slotSession?.sessionId) {
      return NextResponse.next();
    }
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/admin/login";
  loginUrl.searchParams.set("redirect", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*"],
};
