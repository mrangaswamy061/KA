import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronDown, Route, ShieldAlert, XCircle } from "lucide-react";
import type { ItineraryDay } from "@/types/database";

interface TripSpecsAccordionProps {
  fitnessRequirements?: string | null;
  inclusions?: string[];
  exclusions?: string[];
  itinerary?: ItineraryDay[];
  variant?: "light" | "dark";
  bookHref?: string;
  bookLabel?: string;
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
}: TripSpecsAccordionProps) {
  const hasContent =
    Boolean(fitnessRequirements?.trim()) ||
    inclusions.length > 0 ||
    exclusions.length > 0 ||
    itinerary.length > 0;

  if (!hasContent) return null;

  const isDark = variant === "dark";
  const boxClass = isDark
    ? "rounded-lg border border-[#FFFFFF]/15 bg-[#1B2E2B]/65 text-[#F4F5F2]"
    : "rounded-lg border border-[#CBD5CE]/80 bg-[#F4F5F2]/75 text-[#1E2421]";
  const summaryClass = isDark
    ? "flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-[11px] font-semibold text-[#F4F5F2]/90 hover:text-[#FFFFFF]"
    : "flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-[#1B2E2B] hover:text-[#3E6B48]";
  const headingClass = isDark
    ? "text-[11px] font-semibold uppercase tracking-wider text-[#CBD5CE]"
    : "text-[11px] font-semibold uppercase tracking-wider text-[#3E6B48]";
  const bodyClass = isDark ? "text-[11px] text-[#F4F5F2]/85" : "text-xs text-[#1E2421]/80";

  return (
    <details className={`group/specs ${boxClass}`}>
      <summary className={summaryClass}>
        <span className="inline-flex items-center gap-1.5">
          <Route className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
          Itinerary, Inclusions & Fitness
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 shrink-0 transition-transform group-open/specs:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div
        className={`space-y-2.5 px-3 pb-3 pt-1.5 border-t ${
          isDark ? "border-[#FFFFFF]/10" : "border-[#CBD5CE]/60"
        }`}
      >
        {fitnessRequirements?.trim() && (
          <div className="space-y-0.5">
            <p className={`${headingClass} inline-flex items-center gap-1`}>
              <ShieldAlert className="h-3 w-3 text-[#D96B27]" aria-hidden="true" />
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
                      isDark ? "text-[#CBD5CE]" : "text-[#3E6B48]"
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
                  <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#D96B27]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {itinerary.length > 0 && (
          <div className="space-y-1.5">
            <p className={headingClass}>Itinerary Preview</p>
            <ul className="space-y-1">
              {itinerary.slice(0, 3).map((step, i) => (
                <li key={i} className={bodyClass}>
                  <span className="font-semibold">{step.day}:</span> {step.title}
                </li>
              ))}
            </ul>
            {bookHref && (
              <div className="pt-1.5">
                <Link
                  href={bookHref}
                  className="inline-flex items-center gap-1 rounded-md bg-[#D96B27] px-3 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                >
                  {bookLabel}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  );
}
