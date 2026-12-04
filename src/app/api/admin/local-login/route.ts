import { NextResponse } from "next/server";
import {
  LOCAL_SESSION_COOKIE,
  isLocalAdminLoginEnabled,
  signLocalSessionToken,
  verifyLocalAdminCredentials,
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

    if (!verifyLocalAdminCredentials(email, password)) {
      return NextResponse.json(
        { error: "Invalid administrator ID or password." },
        { status: 401 }
      );
    }

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto?.split(",")[0]?.trim() === "https" ||
      new URL(request.url).protocol === "https:";

    const token = signLocalSessionToken(email.trim().toLowerCase());
    const response = NextResponse.json({ success: true });
    response.cookies.set(LOCAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
