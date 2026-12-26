"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  MapPin,
  ArrowRight,
  Clock,
  Compass,
  Users,
  MessageCircle,
} from "lucide-react";
import type { EventCategory, EventRecord } from "@/types/database";
import {
  filterUpcomingEvents,
  getEventSeatAvailability,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import {
  formatEventDate,
  formatINR,
  getIstTodayDateString,
} from "@/lib/utils/format";
import { TripSpecsAccordion } from "@/components/adventure-cards/TripSpecsAccordion";
import { QuickBookButton } from "@/components/booking/QuickBookProvider";
import { eventToQuickBookTarget } from "@/lib/booking/quick-book";

const CATEGORY_LABELS: Record<EventCategory, string> = {
  trek: "Trek",
  trip: "Trip",
  camping: "Camping",
  kids: "Kids Program",
  volunteer: "Volunteer",
  special: "Special Event",
};

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  trek: "bg-[#0f291e] text-[#FFFFFF]",
  trip: "bg-[#0f291e] text-[#FFFFFF]",
  camping: "bg-[#1A241F] text-[#FFFFFF]",
  kids: "bg-[#b8431d]/12 text-[#0f291e] border border-[#b8431d]/30",
  volunteer: "bg-[#0f291e]/12 text-[#0f291e] border border-[#0f291e]/25",
  special: "bg-[#b8431d] text-[#FFFFFF]",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function EventCalendar({
  events,
  whatsappNumber,
}: {
  events: EventRecord[];
  whatsappNumber?: string | null;
}) {
  const activeUpcomingEvents = useMemo(() => {
    const todayIst = getIstTodayDateString();
    return filterUpcomingEvents(events, todayIst);
  }, [events]);

  const initialDate = useMemo(() => {
    if (activeUpcomingEvents.length > 0) {
      const first = new Date(`${activeUpcomingEvents[0].start_date}T00:00:00`);
      if (!Number.isNaN(first.getTime())) {
        return new Date(first.getFullYear(), first.getMonth(), 1);
      }
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [activeUpcomingEvents]);

  const [currentMonth, setCurrentMonth] = useState<Date>(initialDate);
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | "all">("all");
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const eventsListRef = useRef<HTMLDivElement | null>(null);

  const handleSelectDate = (dateKey: string, isCurrentlySelected: boolean) => {
    const next = isCurrentlySelected ? null : dateKey;
    setSelectedDateKey(next);
    if (
      next &&
      typeof window !== "undefined" &&
      window.innerWidth < 1024 &&
      eventsListRef.current
    ) {
      requestAnimationFrame(() => {
        eventsListRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const filteredEvents = useMemo(() => {
    if (selectedCategory === "all") return activeUpcomingEvents;
    return activeUpcomingEvents.filter((e) => e.category === selectedCategory);
  }, [activeUpcomingEvents, selectedCategory]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, EventRecord[]>();
    for (const ev of filteredEvents) {
      const start = new Date(`${ev.start_date}T00:00:00Z`);
      const end = ev.end_date ? new Date(`${ev.end_date}T00:00:00Z`) : start;
      if (Number.isNaN(start.getTime())) continue;
      const effectiveEnd =
        !Number.isNaN(end.getTime()) && end >= start ? end : start;
      const cursor = new Date(start.getTime());
      for (let dayOffset = 0; dayOffset < 60 && cursor <= effectiveEnd; dayOffset++) {
        const key = cursor.toISOString().slice(0, 10);
        const list = map.get(key) || [];
        list.push(ev);
        map.set(key, list);
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
    }
    return map;
  }, [filteredEvents]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(currentMonth);

  const sidebarEvents = useMemo(() => {
    if (selectedDateKey) {
      return eventsByDate.get(selectedDateKey) || [];
    }
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    const monthPrefix = `${y}-${String(m + 1).padStart(2, "0")}`;
    return filteredEvents.filter((e) => {
      if (e.start_date.startsWith(monthPrefix)) return true;
      if (e.end_date && e.start_date <= `${monthPrefix}-31` && e.end_date >= `${monthPrefix}-01`) {
        return true;
      }
      return false;
    });
  }, [selectedDateKey, eventsByDate, currentMonth, filteredEvents]);

  return (
    <div className="space-y-8">
      {/* Category Filter Bar */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter calendar by category"
      >
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            setSelectedDateKey(null);
          }}
          className={`whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-4 py-2 sm:py-1.5 text-xs font-semibold transition-all ${
            selectedCategory === "all"
              ? "bg-[#0f291e] text-[#FFFFFF] shadow-sm"
              : "bg-[#FFFFFF] text-[#1A241F] border border-black/10 hover:border-[#0f291e]/40 hover:bg-[#1A241F]/5"
          }`}
        >
          All Categories
        </button>
        {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              setSelectedDateKey(null);
            }}
            className={`whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-4 py-2 sm:py-1.5 text-xs font-semibold transition-all ${
              selectedCategory === cat
                ? "bg-[#0f291e] text-[#FFFFFF] shadow-sm"
                : "bg-[#FFFFFF] text-[#1A241F] border border-black/10 hover:border-[#0f291e]/40 hover:bg-[#1A241F]/5"
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Monthly Grid & Legend */}
        <div className="lg:col-span-6 xl:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 p-5 sm:p-6 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                {monthLabel}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMonth(new Date(year, month - 1, 1));
                    setSelectedDateKey(null);
                  }}
                  aria-label="Previous month"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-[#FAF9F6] text-[#0f291e] hover:bg-[#1A241F]/10 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMonth(new Date(year, month + 1, 1));
                    setSelectedDateKey(null);
                  }}
                  aria-label="Next month"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-[#FAF9F6] text-[#0f291e] hover:bg-[#1A241F]/10 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-xs font-semibold uppercase tracking-normal sm:tracking-wider text-[#0f291e] mb-2">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1.5 sm:py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="h-11 sm:h-14" aria-hidden="true" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(
                  dayNum
                ).padStart(2, "0")}`;
                const dayEvents = eventsByDate.get(dateKey) || [];
                const hasEvents = dayEvents.length > 0;
                const isSelected = selectedDateKey === dateKey;

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => handleSelectDate(dateKey, isSelected)}
                    aria-label={`${dayNum} ${monthLabel}${
                      hasEvents ? `, ${dayEvents.length} event(s)` : ""
                    }`}
                    className={`relative flex flex-col items-center justify-center h-11 sm:h-13 rounded-full text-xs sm:text-sm font-medium transition-all ${
                      isSelected
                        ? "bg-[#0f291e] text-[#FFFFFF] shadow-sm"
                        : hasEvents
                        ? "bg-[#0f291e]/12 text-[#0f291e] hover:bg-[#1A241F]/20 font-semibold"
                        : "text-[#1A241F] hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <span>{dayNum}</span>
                    {hasEvents && (
                      <span
                        aria-hidden="true"
                        className="mt-1 h-1.5 w-1.5 rounded-full bg-[#b8431d]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 p-5 space-y-3 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#1A241F]/80">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#0f291e]/20 border border-[#0f291e]/40 inline-block" aria-hidden="true" />
                  <span>Scheduled departure</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#b8431d] inline-block" aria-hidden="true" />
                  <span>Active event dot</span>
                </span>
              </div>
              <span className="font-semibold text-[#0f291e]">
                {filteredEvents.length} upcoming {filteredEvents.length === 1 ? "batch" : "batches"}
              </span>
            </div>
            <div className="pt-3 border-t border-black/5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#526058]">
                Planning a private, family, or corporate departure date?
              </span>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 font-semibold text-[#b8431d] hover:underline"
              >
                Request Custom Date <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Upcoming / Selected Date Events Sidebar */}
        <div ref={eventsListRef} className="lg:col-span-6 xl:col-span-6 scroll-mt-24 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl font-semibold text-[#0f291e]">
              {selectedDateKey
                ? `Events on ${formatEventDate(selectedDateKey)}`
                : "Scheduled Adventures"}
            </h3>
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="text-xs font-semibold text-[#0f291e] underline"
              >
                Show all
              </button>
            )}
          </div>

          {sidebarEvents.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 p-8 text-center space-y-3 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]">
              <CalendarIcon className="h-8 w-8 mx-auto text-[#0f291e]" aria-hidden="true" />
              <p className="font-editorial text-lg font-medium text-[#0f291e]">
                No events scheduled yet
              </p>
              <p className="text-sm text-[#526058]">
                {selectedDateKey
                  ? "No published adventures fall on this date. Select another highlighted date or view all upcoming dates."
                  : "New Western Ghats treks, camps, and volunteer drives are published regularly. Check back soon or reach out for custom group departures."}
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#b8431d] hover:underline"
              >
                Enquire for upcoming dates <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {sidebarEvents.map((ev) => {
                const details = resolveEventBookingDetails(ev);
                const seats = getEventSeatAvailability(ev);
                const dateLabel = formatEventDate(ev.start_date, ev.end_date);
                const eventHref =
                  ev.category === "volunteer"
                    ? `/volunteers/${ev.slug}`
                    : `/events/${ev.slug}`;
                const whatsappHref = buildWhatsAppEnquiryUrl({
                  whatsappNumber,
                  eventName: ev.title,
                  eventDate: dateLabel,
                });
                const fitnessInfo =
                  details.fitnessRequirements || details.ageRequirement || null;

                return (
                  <article
                    key={ev.id}
                    className="rounded-2xl bg-[#FFFFFF] border border-black/5 p-5 sm:p-6 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] transition-all hover:shadow-[0_12px_32px_-12px_rgba(23,23,23,0.14)] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            CATEGORY_BADGE_STYLES[ev.category]
                          }`}
                        >
                          {CATEGORY_LABELS[ev.category]}
                        </span>
                        {details.difficulty && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F6] border border-black/10 px-2.5 py-0.5 text-[11px] font-medium text-[#0f291e]">
                            <Compass className="h-3 w-3 text-[#0f291e]" aria-hidden="true" />
                            {details.difficulty}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-[#0f291e]">
                        {dateLabel}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-editorial text-lg font-semibold text-[#0f291e]">
                        <Link href={eventHref} className="hover:text-[#0f291e] transition-colors">
                          {ev.title}
                        </Link>
                      </h4>
                      <p className="text-sm text-[#526058] line-clamp-2 mt-1">
                        {ev.short_description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#1A241F]/80">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#0f291e] shrink-0" aria-hidden="true" />
                        {ev.location.replace(/,([^\s])/g, ", $1")}
                      </span>
                      {details.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#0f291e]" aria-hidden="true" />
                          {details.duration}
                        </span>
                      )}
                      {seats.label && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#0f291e]">
                          <Users className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                          {seats.label}
                        </span>
                      )}
                    </div>

                    <TripSpecsAccordion
                      fitnessRequirements={fitnessInfo}
                      inclusions={details.inclusions}
                      exclusions={details.exclusions}
                      itinerary={details.itinerary}
                      bookHref={ev.status === "published" ? `${eventHref}#register` : eventHref}
                      bookLabel={ev.status === "published" ? "Book Adventure" : "View Details"}
                      quickBookTarget={eventToQuickBookTarget(ev)}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/5">
                      <div>
                        <span className="text-sm font-bold text-[#0f291e]">
                          {formatINR(ev.price)}
                        </span>
                        {ev.price !== null && ev.price > 0 && (
                          <span className="text-[11px] text-[#526058] ml-1">/ person</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp enquiry for ${ev.title}`}
                            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp
                          </a>
                        )}
                        <QuickBookButton
                          target={eventToQuickBookTarget(ev)}
                          fallbackHref={eventHref}
                          label="Book Now"
                          fallbackLabel="View Details"
                          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-full bg-[#b8431d] px-4 py-2 sm:py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
