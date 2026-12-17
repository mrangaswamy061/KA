"use client";

import { useMemo, useState } from "react";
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

const CATEGORY_LABELS: Record<EventCategory, string> = {
  trek: "Trek",
  trip: "Trip",
  camping: "Camping",
  kids: "Kids Program",
  volunteer: "Volunteer",
  special: "Special Event",
};

const CATEGORY_BADGE_STYLES: Record<EventCategory, string> = {
  trek: "bg-[#1B2E2B] text-[#FFFFFF]",
  trip: "bg-[#3E6B48] text-[#FFFFFF]",
  camping: "bg-[#1E2421] text-[#FFFFFF]",
  kids: "bg-[#D96B27]/15 text-[#1B2E2B] border border-[#D96B27]/35",
  volunteer: "bg-[#3E6B48]/15 text-[#1B2E2B] border border-[#3E6B48]/30",
  special: "bg-[#D96B27] text-[#FFFFFF]",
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
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter calendar by category">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            setSelectedDateKey(null);
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            selectedCategory === "all"
              ? "bg-[#1B2E2B] text-[#FFFFFF]"
              : "bg-[#FFFFFF] text-[#1E2421] border border-[#CBD5CE] hover:border-[#3E6B48]"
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
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              selectedCategory === cat
                ? "bg-[#1B2E2B] text-[#FFFFFF]"
                : "bg-[#FFFFFF] text-[#1E2421] border border-[#CBD5CE] hover:border-[#3E6B48]"
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Monthly Grid & Legend */}
        <div className="lg:col-span-6 xl:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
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
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#CBD5CE] text-[#1E2421] hover:bg-[#F4F5F2]"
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
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#CBD5CE] text-[#1E2421] hover:bg-[#F4F5F2]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wider text-[#3E6B48] mb-2">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-2">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="h-12 sm:h-14" aria-hidden="true" />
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
                    onClick={() =>
                      setSelectedDateKey(isSelected ? null : dateKey)
                    }
                    aria-label={`${dayNum} ${monthLabel}${
                      hasEvents ? `, ${dayEvents.length} event(s)` : ""
                    }`}
                    className={`relative flex flex-col items-center justify-center h-12 sm:h-14 rounded-lg text-sm font-medium transition-colors ${
                      isSelected
                        ? "bg-[#1B2E2B] text-[#FFFFFF]"
                        : hasEvents
                        ? "bg-[#3E6B48]/15 text-[#1B2E2B] hover:bg-[#3E6B48]/25 font-semibold"
                        : "text-[#1E2421] hover:bg-[#F4F5F2]"
                    }`}
                  >
                    <span>{dayNum}</span>
                    {hasEvents && (
                      <span
                        aria-hidden="true"
                        className="mt-1 h-1.5 w-1.5 rounded-full bg-[#D96B27]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#1E2421]/80">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-[#3E6B48]/20 border border-[#3E6B48]/40 inline-block" aria-hidden="true" />
                  <span>Scheduled departure</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#D96B27] inline-block" aria-hidden="true" />
                  <span>Active event dot</span>
                </span>
              </div>
              <span className="font-semibold text-[#1B2E2B]">
                {filteredEvents.length} upcoming {filteredEvents.length === 1 ? "batch" : "batches"}
              </span>
            </div>
            <div className="pt-3 border-t border-[#CBD5CE]/70 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#52615B]">
                Planning a private, family, or corporate departure date?
              </span>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 font-semibold text-[#D96B27] hover:underline"
              >
                Request Custom Date <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Upcoming / Selected Date Events Sidebar */}
        <div className="lg:col-span-6 xl:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
              {selectedDateKey
                ? `Events on ${formatEventDate(selectedDateKey)}`
                : "Scheduled Adventures"}
            </h3>
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="text-xs font-semibold text-[#3E6B48] underline"
              >
                Show all
              </button>
            )}
          </div>

          {sidebarEvents.length === 0 ? (
            <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-8 text-center space-y-3">
              <CalendarIcon className="h-8 w-8 mx-auto text-[#3E6B48]" aria-hidden="true" />
              <p className="font-editorial text-lg font-medium text-[#1B2E2B]">
                No events scheduled yet
              </p>
              <p className="text-sm text-[#1E2421]/75">
                {selectedDateKey
                  ? "No published adventures fall on this date. Select another highlighted date or view all upcoming dates."
                  : "New Western Ghats treks, camps, and volunteer drives are published regularly. Check back soon or reach out for custom group departures."}
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D96B27] hover:underline"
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
                    className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 transition-colors hover:border-[#3E6B48] space-y-3"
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
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F5F2] border border-[#CBD5CE] px-2.5 py-0.5 text-[11px] font-medium text-[#1B2E2B]">
                            <Compass className="h-3 w-3 text-[#3E6B48]" aria-hidden="true" />
                            {details.difficulty}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-[#3E6B48]">
                        {dateLabel}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
                        <Link href={eventHref} className="hover:text-[#3E6B48] transition-colors">
                          {ev.title}
                        </Link>
                      </h4>
                      <p className="text-sm text-[#1E2421]/80 line-clamp-2 mt-1">
                        {ev.short_description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#1E2421]/80">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#3E6B48]" aria-hidden="true" />
                        {ev.location}
                      </span>
                      {details.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#3E6B48]" aria-hidden="true" />
                          {details.duration}
                        </span>
                      )}
                      {seats.label && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#1B2E2B]">
                          <Users className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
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
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#CBD5CE]/70">
                      <div>
                        <span className="text-sm font-bold text-[#1B2E2B]">
                          {formatINR(ev.price)}
                        </span>
                        {ev.price !== null && ev.price > 0 && (
                          <span className="text-[11px] text-[#52615B] ml-1">/ person</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp enquiry for ${ev.title}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#3E6B48] px-2.5 py-1.5 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp
                          </a>
                        )}
                        <Link
                          href={ev.status === "published" ? `${eventHref}#register` : eventHref}
                          className="inline-flex items-center gap-1 rounded-md bg-[#D96B27] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                        >
                          {ev.status === "published" ? "Book / Register" : "View Details"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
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
