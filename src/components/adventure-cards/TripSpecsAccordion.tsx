"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronDown, Route, ShieldAlert, XCircle } from "lucide-react";
import type { ItineraryDay } from "@/types/database";
import { useQuickBook } from "@/components/booking/QuickBookProvider";
import type { QuickBookTarget } from "@/lib/booking/quick-book";
import { parseItineraryPoints } from "@/lib/utils/format";

interface TripSpecsAccordionProps {
  fitnessRequirements?: string | null;
  inclusions?: string[];
  exclusions?: string[];
  itinerary?: ItineraryDay[];
  variant?: "light" | "dark";
  bookHref?: string;
  bookLabel?: string;
  quickBookTarget?: QuickBookTarget;
}

/**
 * Compact expandable panel on adventure & event cards exposing inclusions,
 * exclusions, fitness requirements, and itinerary preview when configured.
 */
export function TripSpecsAccordion({
  fitnessRequirements,
  inclusions = [],
  exclusions = [],
  itinerary = [],
  variant = "light",
  bookHref,
  bookLabel = "Book Adventure",
  quickBookTarget,
}: TripSpecsAccordionProps) {
  const quickBook = useQuickBook();
  const hasContent =
    Boolean(fitnessRequirements?.trim()) ||
    inclusions.length > 0 ||
    exclusions.length > 0 ||
    itinerary.length > 0;

  if (!hasContent) return null;

  const isDark = variant === "dark";
  const boxClass = isDark
    ? "rounded-xl border border-[#FFFFFF]/15 bg-[#0f291e]/70 text-[#FAF9F6]"
    : "rounded-xl border border-black/5 bg-[#FAF9F6]/90 text-[#1A241F]";
  const summaryClass = isDark
    ? "flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] text-xs sm:text-[11px] font-semibold text-[#FAF9F6]/90 hover:text-[#FFFFFF]"
    : "flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#0f291e] hover:text-[#0f291e]";
  const headingClass = isDark
    ? "text-[11px] font-semibold uppercase tracking-wider text-[#E3E6E2]"
    : "text-[11px] font-semibold uppercase tracking-wider text-[#0f291e]";
  const bodyClass = isDark ? "text-[11px] text-[#FAF9F6]/85" : "text-xs text-[#1A241F]/80";

  return (
    <details className={`group/specs ${boxClass}`}>
      <summary className={summaryClass}>
        <span className="inline-flex items-center gap-1.5">
          <Route className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
          Itinerary, Inclusions & Fitness
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 shrink-0 transition-transform group-open/specs:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div
        className={`space-y-2.5 px-3.5 pb-3.5 pt-2 border-t ${
          isDark ? "border-[#FFFFFF]/10" : "border-black/5"
        }`}
      >
        {fitnessRequirements?.trim() && (
          <div className="space-y-0.5">
            <p className={`${headingClass} inline-flex items-center gap-1`}>
              <ShieldAlert className="h-3 w-3 text-[#b8431d]" aria-hidden="true" />
              Fitness Requirements
            </p>
            <p className={bodyClass}>{fitnessRequirements}</p>
          </div>
        )}

        {inclusions.length > 0 && (
          <div className="space-y-1">
            <p className={headingClass}>Inclusions</p>
            <ul className="space-y-1">
              {inclusions.slice(0, 3).map((item, i) => (
                <li key={i} className={`flex items-start gap-1.5 ${bodyClass}`}>
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                      isDark ? "text-[#E3E6E2]" : "text-[#0f291e]"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {exclusions.length > 0 && (
          <div className="space-y-1">
            <p className={headingClass}>Exclusions</p>
            <ul className="space-y-1">
              {exclusions.slice(0, 2).map((item, i) => (
                <li key={i} className={`flex items-start gap-1.5 ${bodyClass}`}>
                  <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#b8431d]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {itinerary.length > 0 && (
          <div className="space-y-1.5">
            <p className={headingClass}>Itinerary Preview</p>
            <ul className="space-y-1.5">
              {itinerary.slice(0, 3).map((step, i) => {
                const points = parseItineraryPoints(step.description).slice(0, 2);
                return (
                  <li key={i} className={bodyClass}>
                    <span
                      className={`font-bold ${
                        isDark ? "text-[#FFFFFF]" : "text-[#0f291e]"
                      }`}
                    >
                      {step.day}
                      {step.title?.trim() ? `: ${step.title}` : ":"}
                    </span>
                    {points.length > 0 && (
                      <ul className="mt-0.5 pl-3.5 list-disc space-y-0.5 font-semibold">
                        {points.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
            {(bookHref || quickBookTarget) && (
              <div className="pt-1.5">
                {quickBookTarget && quickBookTarget.isOpenForRegistration && quickBook ? (
                  <button
                    type="button"
                    onClick={() => quickBook.openQuickBook(quickBookTarget)}
                    className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-full bg-[#b8431d] px-4 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors"
                  >
                    {bookLabel}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                ) : bookHref ? (
                  <Link
                    href={bookHref}
                    className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-full bg-[#b8431d] px-4 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors"
                  >
                    {bookLabel}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
