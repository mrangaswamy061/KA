"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  Compass,
  BadgeCheck,
} from "lucide-react";
import type { Adventure, AdventureCategory, EventRecord } from "@/types/database";
import {
  getEventCoverImageUrl,
  getEventSeatAvailability,
  getNextUpcomingEventByAdventureId,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import {
  BOOKING_ADVANCE_PERCENT,
  formatEventDate,
  formatINR,
} from "@/lib/utils/format";
import { matchesFuzzyQuery, rankBestMatches } from "@/lib/utils/fuzzy";
import { SafeImage } from "@/components/ui/SafeImage";
import { DecathlonGearCallout } from "@/components/sections/DecathlonGearBanner";
import { QuickBookButton } from "@/components/booking/QuickBookProvider";
import { eventToQuickBookTarget } from "@/lib/booking/quick-book";

const DEFAULT_FALLBACK_IMAGES: Record<AdventureCategory, string> = {
  trek: "/images/category-treks.jpg",
  trip: "/images/category-trips.jpg",
  camping: "/images/category-camping.jpg",
  kids: "/images/category-kids.jpg",
};

const ROUTE_PREFIX: Record<AdventureCategory, string> = {
  trek: "/treks",
  trip: "/trips",
  camping: "/camping",
  kids: "/kids",
};

function normalizeDifficultyLabel(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  if (lower === "difficulty" || lower === "n/a" || lower === "na" || lower === "-") {
    return null;
  }
  if (lower === "easy") return "Easy";
  if (lower === "moderate") return "Moderate";
  if (lower === "difficult" || lower === "hard") return "Difficult";
  if (/(?:moderate\s*(?:-|–|—|to)\s*difficult|difficult\s*(?:-|–|—|to)\s*moderate)/i.test(cleaned)) {
    return "Moderate–Difficult";
  }
  if (/(?:easy\s*(?:-|–|—|to)\s*moderate)/i.test(cleaned)) {
    return "Easy–Moderate";
  }
  if (/beginner/i.test(cleaned)) return "Beginner Friendly";
  return cleaned
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

const TRAIL_ASSURANCES = [
  {
    icon: ShieldCheck,
    title: "Guided & Safety-Checked",
    detail: "Certified local leaders, forest permits, and first-aid on every departure.",
  },
  {
    icon: BadgeCheck,
    title: `${BOOKING_ADVANCE_PERCENT}% Advance to Confirm`,
    detail: "Reserve online quickly and pay the remaining balance at pickup.",
  },
  {
    icon: Compass,
    title: "Custom Group Batches",
    detail: "Private dates available for families, friend circles, schools, and teams.",
  },
];

export function AdventureDirectory({
  category,
  adventures,
  upcomingEvents = [],
  whatsappNumber,
  todayIso,
  emptyTitle,
  emptyDescription,
}: {
  category: AdventureCategory;
  adventures: Adventure[];
  upcomingEvents?: EventRecord[];
  whatsappNumber?: string | null;
  todayIso?: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");

  const nextEventByAdventureId = useMemo(
    () =>
      getNextUpcomingEventByAdventureId(
        upcomingEvents,
        todayIso || "1970-01-01"
      ),
    [upcomingEvents, todayIso]
  );

  const difficulties = useMemo(() => {
    const set = new Set<string>();
    for (const item of adventures) {
      const label = normalizeDifficultyLabel(item.difficulty);
      if (label) set.add(label);
    }
    return Array.from(set);
  }, [adventures]);

  const filtered = useMemo(() => {
    const q = search.trim();
    return adventures.filter((item) => {
      const itemDiff = normalizeDifficultyLabel(item.difficulty);
      const matchesDifficulty =
        difficultyFilter === "all" || itemDiff === difficultyFilter;
      const matchesQuery =
        !q ||
        matchesFuzzyQuery(q, [
          item.title,
          item.location,
          item.short_description,
          ...(item.highlights || []),
        ]);
      return matchesDifficulty && matchesQuery;
    });
  }, [adventures, search, difficultyFilter]);

  const fallbackSuggestions = useMemo(() => {
    if (filtered.length > 0 || !search.trim()) return [];
    return rankBestMatches(
      search,
      adventures,
      (item) => `${item.title} ${item.location} ${item.short_description}`,
      3
    );
  }, [adventures, filtered.length, search]);

  const generalWhatsappHref = buildWhatsAppEnquiryUrl({ whatsappNumber });

  // No permanent packages yet — show upcoming scheduled departures cleanly
  if (adventures.length === 0) {
    if (upcomingEvents.length > 0) {
      return (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F6F7F6] border border-black/[0.06] px-5 py-3.5">
            <p className="text-sm font-semibold text-[#0B2219]">
              {upcomingEvents.length} upcoming{" "}
              {upcomingEvents.length === 1 ? "departure" : "departures"} open for booking
            </p>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2219] hover:text-[#E04F16]"
            >
              Full Calendar <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div
            className={`grid grid-cols-1 gap-6 ${
              upcomingEvents.length === 1
                ? "lg:grid-cols-1"
                : upcomingEvents.length === 2
                ? "md:grid-cols-2"
                : "md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {upcomingEvents.map((ev) => {
              const details = resolveEventBookingDetails(ev);
              const seats = getEventSeatAvailability(ev);
              const dateLabel = formatEventDate(ev.start_date, ev.end_date);
              const eventHref = `/events/${ev.slug}`;
              const whatsappHref = buildWhatsAppEnquiryUrl({
                whatsappNumber,
                eventName: ev.title,
                eventDate: dateLabel,
              });
              const isSingle = upcomingEvents.length === 1;

              return (
                <article
                  key={ev.id}
                  className={`group overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/[0.07] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_18px_40px_-14px_rgba(11,34,25,0.2)] transition-all ${
                    isSingle ? "grid grid-cols-1 lg:grid-cols-12" : "flex flex-col"
                  }`}
                >
                  <Link
                    href={eventHref}
                    className={`relative block overflow-hidden bg-[#E5E8E6] ${
                      isSingle
                        ? "lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[280px]"
                        : "aspect-[16/10]"
                    }`}
                  >
                    <SafeImage
                      src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                      fallbackSrc={DEFAULT_FALLBACK_IMAGES[category]}
                      alt={ev.cover_image_alt || ev.title}
                      fill
                      loading="eager"
                      sizes={
                        isSingle
                          ? "(max-width: 1024px) 100vw, 42vw"
                          : "(max-width: 768px) 100vw, 33vw"
                      }
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15"
                    />
                    {details.difficulty && (
                      <span className="absolute top-3 left-3 rounded-full bg-[#0B2219]/85 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {details.difficulty}
                      </span>
                    )}
                    {seats.label && (
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                          seats.isFull
                            ? "bg-[#181E1B]/90 text-white"
                            : "bg-[#FFF3EE] text-[#C6400C]"
                        }`}
                      >
                        {seats.label}
                      </span>
                    )}
                    <span className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-white">
                      {dateLabel}
                    </span>
                  </Link>

                  <div
                    className={`flex flex-1 flex-col justify-between p-5 space-y-4 ${
                      isSingle ? "lg:col-span-7 sm:p-7" : ""
                    }`}
                  >
                    <div className="space-y-2">
                      <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#0B2219] leading-snug">
                        <Link href={eventHref} className="hover:text-[#E04F16] transition-colors">
                          {ev.title}
                        </Link>
                      </h2>
                      <p className="text-xs text-[#55615B]">
                        {ev.location.replace(/,([^\s])/g, ", $1")}
                        {details.duration ? ` · ${details.duration}` : ""}
                      </p>
                      {ev.short_description && (
                        <p className="text-sm text-[#55615B] line-clamp-2 leading-relaxed">
                          {ev.short_description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3.5 border-t border-black/[0.06] flex items-center justify-between gap-2 mt-auto">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#55615B]">
                          From
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-extrabold tracking-tight text-[#0B2219]">
                            {formatINR(ev.price)}
                          </span>
                          {ev.price !== null && ev.price > 0 && (
                            <span className="text-[11px] text-[#55615B]">/ person</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Enquire about ${ev.title} on WhatsApp`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        <QuickBookButton
                          target={eventToQuickBookTarget(ev)}
                          fallbackHref={eventHref}
                          label="Book Now"
                          fallbackLabel="Details"
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E04F16] px-4 text-xs font-bold text-white hover:bg-[#C6400C] transition-colors whitespace-nowrap"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <AssuranceStrip />
          <DecathlonGearCallout compact />
        </div>
      );
    }

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/[0.07] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)]">
          <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:min-h-[260px] bg-[#E5E8E6]">
            <SafeImage
              src={DEFAULT_FALLBACK_IMAGES[category]}
              fallbackSrc="/images/hero-western-ghats.jpg"
              alt={emptyTitle}
              fill
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <span className="inline-flex items-center rounded-full bg-[#ECF4F0] px-3 py-1 text-[11px] font-bold text-[#0B2219]">
                Custom &amp; Seasonal Departures
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B2219]">
                {emptyTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
                {emptyDescription}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/contact"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#E04F16] px-6 text-sm font-bold text-white hover:bg-[#C6400C] transition-colors"
              >
                Enquire Now <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {generalWhatsappHref && (
                <a
                  href={generalWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-black/12 bg-[#F6F7F6] px-5 text-sm font-semibold text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Us
                </a>
              )}
            </div>
          </div>
        </div>
        <AssuranceStrip />
        <DecathlonGearCallout compact />
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Modern Compact Search & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-[#F6F7F6] border border-black/[0.06] p-3">
        <div className="relative w-full md:max-w-xs shrink-0">
          <Search
            className="h-4 w-4 text-[#55615B] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search trek or location..."
            aria-label="Search adventures"
            className="w-full h-11 rounded-xl border border-black/[0.08] bg-[#FFFFFF] pl-10 pr-4 text-sm text-[#181E1B] placeholder:text-[#55615B]/75 focus:border-[#0B2219] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2 min-w-0 flex-1">
          {difficulties.length > 0 && (
            <div className="relative min-w-0 flex-1 md:flex-initial">
              <div
                className="flex overflow-x-auto md:flex-wrap no-scrollbar items-center md:justify-end gap-1.5 pr-4 md:pr-0"
                role="group"
                aria-label="Filter by difficulty"
              >
                <button
                  type="button"
                  onClick={() => setDifficultyFilter("all")}
                  className={`shrink-0 whitespace-nowrap h-9 rounded-full px-3.5 text-xs font-semibold transition-all ${
                    difficultyFilter === "all"
                      ? "bg-[#0B2219] text-white shadow-xs"
                      : "bg-[#FFFFFF] text-[#181E1B] border border-black/[0.08] hover:border-[#0B2219]/30"
                  }`}
                >
                  All Levels
                </button>
                {difficulties.map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficultyFilter(diff)}
                    className={`shrink-0 whitespace-nowrap h-9 rounded-full px-3.5 text-xs font-semibold transition-all ${
                      difficultyFilter === diff
                        ? "bg-[#0B2219] text-white shadow-xs"
                        : "bg-[#FFFFFF] text-[#181E1B] border border-black/[0.08] hover:border-[#0B2219]/30"
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
              <div
                aria-hidden="true"
                className="md:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#F6F7F6] to-transparent"
              />
            </div>
          )}
          <span className="hidden md:inline-block shrink-0 pl-2 text-xs font-semibold text-[#55615B] whitespace-nowrap">
            {filtered.length} {filtered.length === 1 ? "result" : "results"}
          </span>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#F6F7F6] border border-black/[0.06] p-8 text-center space-y-4">
          <p className="text-sm text-[#55615B]">
            No matching experiences found. Try clearing your search or filter.
          </p>
          {fallbackSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-[#55615B]">Did you mean:</span>
              {fallbackSuggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                  className="inline-flex h-9 items-center rounded-full bg-[#FFF3EE] px-3.5 text-xs font-bold text-[#C6400C] hover:bg-[#E04F16] hover:text-white transition-colors"
                >
                  {item.title}
                </Link>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setDifficultyFilter("all");
            }}
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#0B2219] px-5 text-xs font-bold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          <div
            className={
              filtered.length === 1
                ? "space-y-6"
                : `grid grid-cols-1 gap-6 ${
                    filtered.length === 2
                      ? "md:grid-cols-2"
                      : "md:grid-cols-2 lg:grid-cols-3"
                  }`
            }
          >
            {filtered.map((item) => {
              const nextEvent = nextEventByAdventureId.get(item.id) ?? null;
              const seats = nextEvent ? getEventSeatAvailability(nextEvent) : null;
              const dateLabel = nextEvent
                ? formatEventDate(nextEvent.start_date, nextEvent.end_date)
                : null;
              const displayPrice = nextEvent?.price ?? item.price;
              const detailHref = `${ROUTE_PREFIX[category]}/${item.slug}`;
              const bookingHref =
                nextEvent && nextEvent.status === "published"
                  ? `${nextEvent.category === "volunteer" ? "/volunteers" : "/events"}/${nextEvent.slug}#register`
                  : detailHref;
              const whatsappHref = buildWhatsAppEnquiryUrl({
                whatsappNumber,
                eventName: item.title,
                eventDate: dateLabel || undefined,
              });
              const isSingle = filtered.length === 1;

              return (
                <article
                  key={item.id}
                  className={`group overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/[0.07] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_18px_40px_-14px_rgba(11,34,25,0.2)] hover:-translate-y-0.5 transition-all ${
                    isSingle ? "grid grid-cols-1 lg:grid-cols-12" : "flex flex-col"
                  }`}
                >
                  <Link
                    href={detailHref}
                    className={`relative block overflow-hidden bg-[#E5E8E6] shrink-0 ${
                      isSingle
                        ? "lg:col-span-5 aspect-[16/10] lg:aspect-auto lg:min-h-[300px]"
                        : "aspect-[16/10] w-full"
                    }`}
                  >
                    <SafeImage
                      src={item.cover_image_url}
                      fallbackSrc={DEFAULT_FALLBACK_IMAGES[category]}
                      alt={item.cover_image_alt || item.title}
                      fill
                      loading="eager"
                      sizes={
                        isSingle
                          ? "(max-width: 1024px) 100vw, 42vw"
                          : "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      }
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
                    />
                    {normalizeDifficultyLabel(item.difficulty) && (
                      <span className="absolute top-3 left-3 rounded-full bg-[#0B2219]/85 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {normalizeDifficultyLabel(item.difficulty)}
                      </span>
                    )}
                    {seats?.label && (
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                          seats.isFull
                            ? "bg-[#181E1B]/90 text-white"
                            : "bg-[#FFF3EE] text-[#C6400C]"
                        }`}
                      >
                        {seats.label}
                      </span>
                    )}
                    {dateLabel && (
                      <span className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-white">
                        Next: {dateLabel}
                      </span>
                    )}
                  </Link>

                  <div
                    className={`flex flex-1 flex-col justify-between p-5 space-y-4 ${
                      isSingle ? "lg:col-span-7 sm:p-7" : ""
                    }`}
                  >
                    <div className="space-y-2">
                      <h2
                        className={`font-editorial font-bold text-[#0B2219] leading-snug ${
                          isSingle ? "text-2xl sm:text-3xl" : "text-[17px] sm:text-lg"
                        }`}
                      >
                        <Link href={detailHref} className="hover:text-[#E04F16] transition-colors">
                          {item.title}
                        </Link>
                      </h2>

                      <p className="text-xs text-[#55615B]">
                        {item.location.replace(/,([^\s])/g, ", $1")}
                        {item.duration ? ` · ${item.duration}` : ""}
                        {item.elevation && isSingle ? ` · ${item.elevation}` : ""}
                      </p>

                      {item.short_description && (
                        <p className="text-sm text-[#55615B] leading-relaxed line-clamp-2">
                          {item.short_description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {item.distance && (
                          <span className="rounded-full bg-[#F6F7F6] px-2.5 py-0.5 text-[11px] font-medium text-[#55615B]">
                            {item.distance}
                          </span>
                        )}
                        {item.age_requirement && (
                          <span className="rounded-full bg-[#F6F7F6] px-2.5 py-0.5 text-[11px] font-medium text-[#55615B]">
                            Ages {item.age_requirement}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-black/[0.06] flex items-center justify-between gap-2 mt-auto">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#55615B]">
                          From
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg font-extrabold tracking-tight text-[#0B2219]">
                            {formatINR(displayPrice)}
                          </span>
                          {displayPrice !== null && displayPrice > 0 && (
                            <span className="text-[11px] text-[#55615B]">/ person</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Enquire about ${item.title} on WhatsApp`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        {nextEvent && nextEvent.status === "published" ? (
                          <QuickBookButton
                            target={eventToQuickBookTarget(nextEvent)}
                            fallbackHref={bookingHref}
                            label="Book Now"
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E04F16] px-4 text-xs font-bold text-white hover:bg-[#C6400C] active:scale-[0.98] transition-all whitespace-nowrap"
                          />
                        ) : (
                          <Link
                            href={detailHref}
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B2219] px-4 text-xs font-bold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
                          >
                            View Details
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <AssuranceStrip />
          <DecathlonGearCallout compact />
        </div>
      )}
    </div>
  );
}

function AssuranceStrip() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {TRAIL_ASSURANCES.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.title}
            className="rounded-2xl bg-[#F6F7F6] border border-black/[0.06] p-4 sm:p-5 flex items-start gap-3"
          >
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#E04F16] shadow-2xs">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <h3 className="font-editorial text-sm font-bold text-[#0B2219]">
                {item.title}
              </h3>
              <p className="text-xs text-[#55615B] leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
