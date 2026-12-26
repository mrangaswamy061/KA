"use client";

import { useEffect, useState } from "react";
import { Mountain } from "lucide-react";

const INTRO_SESSION_KEY = "kaggadu_intro_seen";
let hasPlayedHomeReveal = false;

interface LogoCutoutRevealProps {
  logoUrl?: string | null;
  siteName: string;
  tagline: string;
}

/**
 * Non-blocking circular logo cutout iris reveal on initial homepage visit.
 * Uses pointer-events-none and z-40 (below header z-50) so navigation buttons
 * including Home are immediately clickable at every instant without SSR hydration mismatch.
 */
export function LogoCutoutReveal({
  logoUrl,
  siteName,
  tagline,
}: LogoCutoutRevealProps) {
  const [dismissed, setDismissed] = useState(() => hasPlayedHomeReveal);

  useEffect(() => {
    let alreadySeen = hasPlayedHomeReveal;
    try {
      if (window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1") {
        alreadySeen = true;
      }
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
    hasPlayedHomeReveal = true;

    if (
      alreadySeen ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const quickTimer = window.setTimeout(() => setDismissed(true), 0);
      return () => window.clearTimeout(quickTimer);
    }

    const doneTimer = window.setTimeout(() => {
      setDismissed(true);
    }, 1450);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDismissed(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(doneTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  if (dismissed) {
    return null;
  }

  return (
    <div
      id="kaggadu-cutout-intro"
      aria-hidden="true"
      className="kaggadu-cutout-root animate-cutout-overlay fixed inset-0 z-40 flex items-center justify-center overflow-hidden pointer-events-none"
    >
      {/* Forest Green (#0f291e) & Charcoal (#1A241F) Curtain with Expanding Circular Cutout Aperture */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full pointer-events-none"
      >
        <defs>
          <radialGradient id="kaggaduCurtainGrad" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#0f291e" />
            <stop offset="100%" stopColor="#1A241F" />
          </radialGradient>
          <mask id="kaggaduCutoutMask">
            <rect x="0" y="0" width="100" height="100" fill="white" />
            <circle
              cx="50"
              cy="50"
              r="11"
              fill="black"
              className="animate-cutout-aperture"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100"
          height="100"
          fill="url(#kaggaduCurtainGrad)"
          mask="url(#kaggaduCutoutMask)"
        />
      </svg>

      {/* Center Circular Logo Medallion + Crimson Stroke Reveal + Editorial Title */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center pointer-events-none">
        <div className="relative flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center animate-cutout-logo">
          <svg
            viewBox="0 0 108 108"
            className="absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="54"
              cy="54"
              r="50"
              fill="none"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="2.5"
            />
            <circle
              cx="54"
              cy="54"
              r="50"
              fill="none"
              stroke="#b8431d"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="314"
              className="animate-cutout-ring"
            />
          </svg>

          <div className="flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center overflow-hidden rounded-full bg-[#FFFFFF] p-1.5 shadow-[0_18px_50px_-10px_rgba(0,0,0,0.65)] ring-4 ring-white/15">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={siteName}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full bg-[#0f291e] text-[#FFFFFF]">
                <Mountain className="h-10 w-10 sm:h-12 sm:w-12" />
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 space-y-1.5 animate-cutout-text">
          <p className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[#FFFFFF]">
            {siteName}
          </p>
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-[#FAF9F6]/80">
            {tagline}
          </p>
        </div>
      </div>

      {/* Skip pill positioned cleanly below navbar */}
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="pointer-events-auto absolute top-20 sm:top-24 right-4 sm:right-6 z-20 inline-flex min-h-[40px] items-center rounded-full border border-white/25 bg-[#1A241F]/75 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-[#FAF9F6] hover:bg-[#b8431d] hover:border-[#b8431d] transition-colors"
      >
        Skip
      </button>
    </div>
  );
}
