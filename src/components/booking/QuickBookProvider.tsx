"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowRight, Calendar, MapPin, Users, X } from "lucide-react";
import type { EventCategory } from "@/types/database";
import type { QuickBookTarget } from "@/lib/booking/quick-book";
export type { QuickBookTarget } from "@/lib/booking/quick-book";
export { eventToQuickBookTarget } from "@/lib/booking/quick-book";
import { EventRegistrationForm } from "@/components/forms/EventRegistrationForm";

interface QuickBookContextValue {
  openQuickBook: (target: QuickBookTarget) => void;
  closeQuickBook: () => void;
}

const QuickBookContext = createContext<QuickBookContextValue | null>(null);

export function useQuickBook() {
  return useContext(QuickBookContext);
}

const CATEGORY_LABELS: Record<EventCategory, string> = {
  trek: "Trek",
  trip: "Trip",
  camping: "Camping",
  kids: "Kids Program",
  volunteer: "Volunteer",
  special: "Special Event",
};

export function QuickBookProvider({
  children,
  whatsappNumber,
}: {
  children: ReactNode;
  whatsappNumber?: string | null;
}) {
  const [target, setTarget] = useState<QuickBookTarget | null>(null);

  const openQuickBook = useCallback((nextTarget: QuickBookTarget) => {
    setTarget(nextTarget);
  }, []);

  const closeQuickBook = useCallback(() => {
    setTarget(null);
  }, []);

  useEffect(() => {
    if (!target) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setTarget(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [target]);

  const detailHref = target
    ? `${target.isVolunteer ? "/volunteers" : "/events"}/${target.slug}`
    : "/events";

  return (
    <QuickBookContext.Provider value={{ openQuickBook, closeQuickBook }}>
      {children}

      {target && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-book-title"
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[#0f291e]/70 backdrop-blur-xs p-0 sm:p-4"
          onClick={closeQuickBook}
        >
          <div
            className="relative w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFFFF] border border-black/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <span className="h-1.5 w-12 rounded-full bg-black/15" aria-hidden="true" />
            </div>

            {/* Sticky Drawer Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-black/8 px-5 sm:px-6 pt-3 sm:pt-5 pb-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-[#0f291e] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
                    {CATEGORY_LABELS[target.category]}
                  </span>
                  {target.seatLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F6] border border-black/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0f291e]">
                      <Users className="h-3 w-3 text-[#b8431d]" aria-hidden="true" />
                      {target.seatLabel}
                    </span>
                  )}
                </div>
                <h2
                  id="quick-book-title"
                  className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e] leading-snug break-words"
                >
                  {target.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526058]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#0f291e]">
                    <Calendar className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                    {target.dateLabel}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#0f291e]" aria-hidden="true" />
                    {target.location}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeQuickBook}
                aria-label="Close booking drawer"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 bg-[#FAF9F6] text-[#1A241F] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body: Upgraded Interactive Booking Form */}
            <div className="p-5 sm:p-6 space-y-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <EventRegistrationForm
                key={target.eventId}
                variant="modal"
                eventId={target.eventId}
                eventTitle={target.title}
                eventDate={target.dateLabel}
                price={target.price}
                registrationInstructions={target.registrationInstructions}
                isVolunteer={target.isVolunteer}
                isOpenForRegistration={target.isOpenForRegistration}
                statusLabel={target.statusLabel}
                remainingSeats={target.remainingSeats}
                seatLabel={target.seatLabel}
                whatsappNumber={whatsappNumber}
              />

              <div className="pt-3 border-t border-black/8 flex items-center justify-between gap-3">
                <Link
                  href={detailHref}
                  onClick={closeQuickBook}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#0f291e] hover:underline"
                >
                  View Full Itinerary &amp; Safety Guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </QuickBookContext.Provider>
  );
}

/** Reusable Book Now button: opens the Quick Book Drawer on the current page when published, or links to details otherwise. */
export function QuickBookButton({
  target,
  fallbackHref,
  label,
  fallbackLabel = "View Details",
  className = "",
  showArrow = true,
}: {
  target: QuickBookTarget;
  fallbackHref: string;
  label?: string;
  fallbackLabel?: string;
  className?: string;
  showArrow?: boolean;
}) {
  const ctx = useQuickBook();
  const resolvedLabel =
    target.isOpenForRegistration
      ? label || (target.isVolunteer ? "Register as Volunteer" : "Book Now")
      : fallbackLabel;

  if (!target.isOpenForRegistration || !ctx) {
    return (
      <Link href={fallbackHref} className={className}>
        <span>{resolvedLabel}</span>
        {showArrow && <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => ctx.openQuickBook(target)}
      className={className}
    >
      <span>{resolvedLabel}</span>
      {showArrow && <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
    </button>
  );
}
