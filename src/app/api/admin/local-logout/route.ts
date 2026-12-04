import { NextResponse } from "next/server";
import { LOCAL_SESSION_COOKIE } from "@/lib/auth/local-session";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(LOCAL_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
