import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { claimAdminSessionSlot } from "@/lib/auth/admin-session-store";
import {
  ADMIN_SLOT_COOKIE,
  signLocalSessionToken,
  verifyLocalSessionToken,
} from "@/lib/auth/local-session";
import {
  createServerSupabaseClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!isSupabaseServerConfigured()) {
    return NextResponse.json(
      { error: "Supabase authentication is not configured." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rememberMe = body.rememberMe !== false;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase authentication is not configured." },
        { status: 500 }
      );
    }

    const { data: authData, error: authErr } =
      await supabase.auth.signInWithPassword({ email, password });

    if (authErr || !authData.user) {
      return NextResponse.json(
        { error: authErr?.message || "Invalid staff email or password." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (
      !profile ||
      (profile.role !== "admin" && profile.role !== "content_manager")
    ) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Your account does not have administrator or staff permissions." },
        { status: 403 }
      );
    }

    const cookieStore = await cookies();
    const existingSlot = verifyLocalSessionToken(
      cookieStore.get(ADMIN_SLOT_COOKIE)?.value
    );

    const slotResult = await claimAdminSessionSlot({
      email,
      existingSessionId: existingSlot?.sessionId,
      rememberMe,
    });

    if (!slotResult.ok) {
      await supabase.auth.signOut();
      return NextResponse.json({ error: slotResult.error }, { status: 409 });
    }

    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttps =
      forwardedProto?.split(",")[0]?.trim() === "https" ||
      new URL(request.url).protocol === "https:";

    const slotToken = signLocalSessionToken(
      email,
      slotResult.sessionId,
      slotResult.ttlSeconds
    );
    const response = NextResponse.json({ success: true });
    response.cookies.set(ADMIN_SLOT_COOKIE, slotToken, {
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
