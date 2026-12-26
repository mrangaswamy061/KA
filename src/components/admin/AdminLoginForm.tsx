"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, AlertCircle, CheckCircle2, Info } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const errorKey = searchParams.toString();
  const rawRedirect = searchParams.get("redirect");
  const redirectTarget =
    rawRedirect && rawRedirect.startsWith("/admin/dashboard")
      ? rawRedirect
      : "/admin/dashboard";

  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissedErrorKey, setDismissedErrorKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const displayError =
    error ??
    (urlError === "unauthorized" && dismissedErrorKey !== errorKey
      ? "Your account does not have administrator or staff permissions."
      : null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setDismissedErrorKey(errorKey);
    setLoading(true);

    const identifier = email.trim();
    const looksLikeEmail = EMAIL_PATTERN.test(identifier);
    let navigating = false;

    try {
      // Try local administrator login first unless it's clearly a Supabase staff email on a remote deployment
      const localRes = await fetch("/api/admin/local-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: identifier, password, rememberMe }),
      });

      if (localRes.ok) {
        navigating = true;
        router.replace(redirectTarget);
        router.refresh();
        return;
      }

      let localError = "Invalid administrator ID or password.";
      try {
        const data = (await localRes.json()) as { error?: string };
        if (data?.error) localError = data.error;
      } catch {
        const txt = await localRes.text();
        if (txt) localError = txt;
      }

      // If local slot limit (409) was reached, report directly without falling back
      if (localRes.status === 409) {
        setError(localError);
        return;
      }

      if (configured && looksLikeEmail) {
        const supaRes = await fetch("/api/admin/supabase-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email: identifier, password, rememberMe }),
        });

        if (supaRes.ok) {
          navigating = true;
          router.replace(redirectTarget);
          router.refresh();
          return;
        }

        const supaData = (await supaRes.json().catch(() => ({}))) as {
          error?: string;
        };
        setError(supaData.error || "Invalid staff email or password.");
        return;
      }

      setError(localError);
    } catch {
      setError("Unable to sign in. Please try again.");
    } finally {
      if (!navigating) {
        setLoading(false);
      }
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setDismissedErrorKey(errorKey);

    if (!configured) {
      setNotice(
        "Local database mode is active. Set LOCAL_ADMIN_PASSWORD in .env.local to change the local admin password."
      );
      return;
    }

    const identifier = email.trim();
    if (!EMAIL_PATTERN.test(identifier)) {
      setNotice(
        "Password reset emails are only available for email-based Supabase staff accounts. Local Admin ID passwords are configured via LOCAL_ADMIN_PASSWORD."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(identifier, {
        redirectTo: `${window.location.origin}/admin/login`,
      });
      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setNotice("If an account exists for that email, a password reset link has been sent.");
    } catch {
      setError("Unable to send reset email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[#0f291e]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/kaggadu-logo.png"
              alt="Kaggadu Adventures"
              className="h-11 w-11 rounded-full object-cover bg-[#FFFFFF] border border-black/10 shadow-sm"
            />
            <span className="font-editorial text-2xl font-semibold">
              Kaggadu Adventures
            </span>
          </Link>
          <p className="text-xs uppercase tracking-[0.2em] text-[#0f291e] font-semibold">
            Staff & Admin Portal
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 p-6 sm:p-8 space-y-5 shadow-[0_10px_30px_-10px_rgba(23,23,23,0.1)]">
          <h1 className="font-editorial text-2xl font-semibold text-[#0f291e]">
            {mode === "login" ? "Sign In to Dashboard" : "Reset Password"}
          </h1>

          <div className="rounded-xl border border-black/5 bg-[#FAF9F6] px-4 py-3 text-xs text-[#0f291e] flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#0f291e]" aria-hidden="true" />
            <div>
              <p className="font-semibold">Staff & Administrator Sign-In</p>
              <p className="mt-0.5 text-[#526058]">
                Enter your assigned administrator ID or staff email and password to manage Kaggadu Adventures.
              </p>
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{displayError}</span>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="rounded-xl border border-[#0f291e]/30 bg-[#0f291e]/10 px-4 py-3 text-sm text-[#0f291e] flex items-start gap-2"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#0f291e]" aria-hidden="true" />
              <span>{notice}</span>
            </div>
          )}

          <form
            onSubmit={mode === "login" ? handleLogin : handleResetPassword}
            className="space-y-4"
          >
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#0f291e] mb-1">
                Admin ID / Email
              </label>
              <input
                id="admin-email"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Admin ID or email"
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            {mode === "login" && (
              <>
                <div>
                  <label htmlFor="admin-password" className="block text-sm font-medium text-[#0f291e] mb-1">
                    Password
                  </label>
                  <input
                    id="admin-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>

                <label className="flex min-h-[44px] items-center gap-2.5 text-xs text-[#526058] select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-black/20 text-[#b8431d] focus:ring-[#b8431d]"
                  />
                  <span>Remember my login on this device</span>
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#b8431d] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-60 transition-colors shadow-sm"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {mode === "login" ? "Sign In" : "Send Reset Link"}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-[#0f291e]">
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "forgot" : "login");
                setError(null);
                setDismissedErrorKey(errorKey);
                setNotice(null);
              }}
              className="inline-flex min-h-[44px] items-center font-semibold hover:underline"
            >
              {mode === "login" ? "Forgot password?" : "Back to Sign In"}
            </button>
            <Link href="/" className="inline-flex min-h-[44px] items-center text-[#526058] hover:underline">
              Return to Website
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
