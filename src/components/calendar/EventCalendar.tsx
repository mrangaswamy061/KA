"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import type { EventCategory, EventRecord } from "@/types/database";
import {
  filterUpcomingEvents,
  getEventCoverImageUrl,
  getEventSeatAvailability,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import {
  formatEventDate,
  formatINR,
  getIstTodayDateString,
} from "@/lib/utils/format";
import { SafeImage } from "@/components/ui/SafeImage";
import { QuickBookButton } from "@/components/booking/QuickBookProvider";
import { eventToQuickBookTarget } from "@/lib/booking/quick-book";

const CATEGORY_LABELS: Record<EventCategory, string> = {
  trek: "Trek",
  trip: "Trip",
  camping: "Camping",
  kids: "Kids",
  volunteer: "Volunteer",
  special: "Special",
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
    <div className="space-y-4">
      {/* Scrollable Category Pills */}
      <div className="relative">
        <div
          className="flex overflow-x-auto no-scrollbar items-center gap-2 pb-0.5 pr-8 sm:pr-0"
          role="group"
          aria-label="Filter calendar by category"
        >
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setSelectedDateKey(null);
            }}
            className={`shrink-0 whitespace-nowrap h-10 rounded-full px-4 text-xs font-bold transition-all ${
              selectedCategory === "all"
                ? "bg-[#0B2219] text-white shadow-xs"
                : "bg-[#FFFFFF] text-[#181E1B] border border-black/[0.08] hover:border-[#0B2219]/30"
            }`}
          >
            All ({activeUpcomingEvents.length})
          </button>
          {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedDateKey(null);
              }}
              className={`shrink-0 whitespace-nowrap h-10 rounded-full px-4 text-xs font-bold transition-all ${
                selectedCategory === cat
                  ? "bg-[#0B2219] text-white shadow-xs"
                  : "bg-[#FFFFFF] text-[#181E1B] border border-black/[0.08] hover:border-[#0B2219]/30"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="sm:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#F6F7F6] to-transparent"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Monthly Calendar Grid */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-3">
          <div className="rounded-2xl bg-[#FFFFFF] border border-black/[0.07] p-3.5 sm:p-4 shadow-[0_8px_28px_-14px_rgba(11,34,25,0.12)]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0B2219]">
                {monthLabel}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentMonth(new Date(year, month - 1, 1));
                    setSelectedDateKey(null);
                  }}
                  aria-label="Previous month"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.08] bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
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
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.08] bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-[#55615B] mb-2">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="h-9 sm:h-10" aria-hidden="true" />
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
                    className={`relative flex flex-col items-center justify-center h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                      isSelected
                        ? "bg-[#0B2219] text-white shadow-sm"
                        : hasEvents
                        ? "bg-[#FFF3EE] text-[#C6400C] hover:bg-[#FFE4D8]"
                        : "text-[#181E1B] hover:bg-[#F6F7F6]"
                    }`}
                  >
                    <span>{dayNum}</span>
                    {hasEvents && (
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                          isSelected ? "bg-[#F2855A]" : "bg-[#E04F16]"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-[#55615B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E04F16]" aria-hidden="true" />
                Departure date
              </span>
              <Link
                href="/contact"
                className="font-bold text-[#E04F16] hover:underline"
              >
                Request custom date →
              </Link>
            </div>
          </div>
        </div>

        {/* Clean Horizontal Departure Rows with Thumbnails */}
        <div ref={eventsListRef} className="lg:col-span-7 scroll-mt-24 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-lg font-bold text-[#0B2219]">
              {selectedDateKey
                ? `Departures on ${formatEventDate(selectedDateKey)}`
                : `${monthLabel} Departures (${sidebarEvents.length})`}
            </h3>
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="text-xs font-bold text-[#E04F16] hover:underline"
              >
                Show full month
              </button>
            )}
          </div>

          {sidebarEvents.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-black/[0.07] p-8 text-center space-y-3">
              <p className="font-editorial text-lg font-bold text-[#0B2219]">
                No departures on this {selectedDateKey ? "date" : "month"}
              </p>
              <p className="text-sm text-[#55615B] max-w-md mx-auto">
                {selectedDateKey
                  ? "Pick another highlighted date or switch months to explore upcoming batches."
                  : "Check the next month or contact us to arrange a private group departure."}
              </p>
              <Link
                href="/contact"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B2219] px-5 text-xs font-bold text-white"
              >
                Enquire for Custom Date <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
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

                return (
                  <article
                    key={ev.id}
                    className="group rounded-2xl bg-[#FFFFFF] border border-black/[0.07] p-3 sm:p-3.5 shadow-[0_6px_22px_-12px_rgba(11,34,25,0.12)] hover:shadow-[0_14px_32px_-14px_rgba(11,34,25,0.18)] transition-all flex gap-3 sm:gap-4"
                  >
                    <Link
                      href={eventHref}
                      className="relative h-24 w-24 sm:h-28 sm:w-32 shrink-0 overflow-hidden rounded-xl bg-[#E5E8E6]"
                    >
                      <SafeImage
                        src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                        fallbackSrc={getEventCoverImageUrl(ev.category, null)}
                        alt={ev.cover_image_alt || ev.title}
                        fill
                        loading="lazy"
                        sizes="128px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-[#0B2219]/85 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                        {CATEGORY_LABELS[ev.category]}
                      </span>
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-[#E04F16]">
                            {dateLabel}
                          </span>
                          {seats.label && (
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                seats.isFull
                                  ? "bg-[#181E1B]/90 text-white"
                                  : "bg-[#ECF4F0] text-[#0B2219]"
                              }`}
                            >
                              {seats.label}
                            </span>
                          )}
                        </div>
                        <h4 className="font-editorial text-[15px] sm:text-base font-bold text-[#0B2219] leading-snug line-clamp-1">
                          <Link href={eventHref} className="hover:text-[#E04F16] transition-colors">
                            {ev.title}
                          </Link>
                        </h4>
                        <p className="text-[11px] text-[#55615B] truncate">
                          {ev.location.replace(/,([^\s])/g, ", $1")}
                          {details.duration ? ` · ${details.duration}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/[0.05]">
                        <div className="flex items-baseline gap-1 min-w-0 whitespace-nowrap">
                          <span className="text-sm sm:text-base font-extrabold text-[#0B2219]">
                            {formatINR(ev.price)}
                          </span>
                          {ev.price !== null && ev.price > 0 && (
                            <span className="hidden min-[420px]:inline text-[10px] text-[#55615B] whitespace-nowrap">
                              / person
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {whatsappHref && (
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp enquiry for ${ev.title}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <QuickBookButton
                            target={eventToQuickBookTarget(ev)}
                            fallbackHref={eventHref}
                            label="Book"
                            fallbackLabel="Details"
                            className="inline-flex h-9 items-center gap-1 rounded-full bg-[#E04F16] px-3.5 text-xs font-bold text-white hover:bg-[#C6400C] transition-colors whitespace-nowrap"
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {sidebarEvents.length < 3 && (
                <div className="rounded-2xl bg-[#FFFFFF] border border-black/[0.07] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#E04F16]">
                      Private &amp; Group Departures
                    </p>
                    <h4 className="font-editorial text-base sm:text-lg font-bold text-[#0B2219]">
                      Don&apos;t see your preferred weekend?
                    </h4>
                    <p className="text-xs text-[#55615B] leading-relaxed">
                      Request a custom trek, coastal escape, or forest camp date for friends, family, or teams.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href="/treks"
                      className="inline-flex h-9 items-center rounded-full border border-black/12 bg-[#F6F7F6] px-3.5 text-xs font-semibold text-[#0B2219] hover:border-[#0B2219]/30 transition-colors whitespace-nowrap"
                    >
                      All Trails
                    </Link>
                    <Link
                      href="/contact"
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-[#0B2219] px-4 text-xs font-bold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
                    >
                      Request Date
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
