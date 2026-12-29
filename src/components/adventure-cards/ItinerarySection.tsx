import type { ReactNode } from "react";
import { Route } from "lucide-react";
import type { ItineraryDay } from "@/types/database";
import {
  parseItineraryPoints,
  splitItineraryPointClarity,
} from "@/lib/utils/format";

interface ItinerarySectionProps {
  heading?: string;
  itinerary: ItineraryDay[];
  footer?: ReactNode;
}

/**
 * Renders a bold, high-contrast point-wise itinerary shared across Event and Adventure pages.
 */
export function ItinerarySection({
  heading = "Detailed Itinerary",
  itinerary,
  footer,
}: ItinerarySectionProps) {
  if (!itinerary || itinerary.length === 0) return null;

  return (
    <section className="rounded-2xl bg-[#FFFFFF] border border-black/8 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-editorial text-2xl font-bold text-[#0B2219] inline-flex items-center gap-2">
          <Route className="h-5 w-5 text-[#E04F16] shrink-0" aria-hidden="true" />
          <span>{heading}</span>
        </h2>
        <span className="inline-flex items-center rounded-full bg-[#0B2219]/8 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B2219]">
          Point-Wise Schedule
        </span>
      </div>

      <div className="space-y-4">
        {itinerary.map((step, i) => {
          const points = parseItineraryPoints(step.description);
          return (
            <div
              key={i}
              className="rounded-xl border border-black/10 border-l-4 border-l-[#E04F16] bg-[#F6F7F6] p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-[#0B2219] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FFFFFF]">
                  {step.day}
                </span>
                {step.title?.trim() && (
                  <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0B2219]">
                    {step.title}
                  </h3>
                )}
              </div>

              {points.length > 0 && (
                <ol className="space-y-2.5 pt-0.5">
                  {points.map((pt, pointIdx) => {
                    const { primary, note } = splitItineraryPointClarity(pt);
                    return (
                      <li
                        key={pointIdx}
                        className="flex items-start gap-3 text-[15px] leading-relaxed"
                      >
                        <span
                          className="mt-0.5 inline-flex h-6 min-w-[1.5rem] shrink-0 items-center justify-center rounded-full bg-[#E04F16]/12 px-1.5 text-[11px] font-bold text-[#E04F16]"
                          aria-hidden="true"
                        >
                          {String(pointIdx + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[#0B2219]">
                          <strong className="font-bold text-[#0B2219]">
                            {primary}
                          </strong>
                          {note && (
                            <span className="font-semibold text-[#1A241F]/85">
                              {note.startsWith("(") ? ` ${note}` : `: ${note}`}
                            </span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          );
        })}
      </div>

      {footer}
    </section>
  );
}
