import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { claimAdminSessionSlot } from "@/lib/auth/admin-session-store";
import {
  LOCAL_SESSION_COOKIE,
  isLocalAdminLoginEnabled,
  signLocalSessionToken,
  verifyLocalAdminCredentials,
  verifyLocalSessionToken,
} from "@/lib/auth/local-session";

export async function POST(request: Request) {
  if (!isLocalAdminLoginEnabled()) {
    return NextResponse.json(
      { error: "Local administrator login is disabled. Use Supabase sign-in." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const email = String(body.email || "");
    const password = String(body.password || "");
    const rememberMe = body.rememberMe !== false;

    if (!verifyLocalAdminCredentials(email, password)) {
      return NextResponse.json(
        { error: "Invalid administrator ID or password." },
        { status: 401 }
      );
    }

    const cookieStore = await cookies();
    const existingToken = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
    const existingSession = verifyLocalSessionToken(existingToken);

    const slotResult = await claimAdminSessionSlot({
      email,
      existingSessionId: existingSession?.sessionId,
      rememberMe,
    });

    if (!slotResult.ok) {
      return NextResponse.json({ error: slotResult.error }, { status: 409 });
    }

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto?.split(",")[0]?.trim() === "https" ||
      new URL(request.url).protocol === "https:";

    const token = signLocalSessionToken(
      email.trim().toLowerCase(),
      slotResult.sessionId,
      slotResult.ttlSeconds
    );
    const response = NextResponse.json({ success: true });
    response.cookies.set(LOCAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      ...(rememberMe ? { maxAge: slotResult.ttlSeconds } : {}),
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
