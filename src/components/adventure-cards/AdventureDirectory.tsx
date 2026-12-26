"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Clock,
  ArrowRight,
  Mountain,
  Calendar,
  Users,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  Compass,
} from "lucide-react";
import type { Adventure, AdventureCategory, EventRecord } from "@/types/database";
import {
  getEventCoverImageUrl,
  getEventSeatAvailability,
  getNextUpcomingEventByAdventureId,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import { formatEventDate, formatINR } from "@/lib/utils/format";
import { matchesFuzzyQuery, rankBestMatches } from "@/lib/utils/fuzzy";
import { SafeImage } from "@/components/ui/SafeImage";
import { DecathlonGearCallout } from "@/components/sections/DecathlonGearBanner";
import { InstagramHighlightsLink } from "@/components/ui/InstagramCta";
import { TripSpecsAccordion } from "./TripSpecsAccordion";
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

const TRAIL_ASSURANCES = [
  {
    icon: ShieldCheck,
    title: "Guided & Safety-Checked",
    detail: "Certified local leaders, permits, and first-aid support on every departure.",
  },
  {
    icon: Compass,
    title: "Transparent Inclusions",
    detail: "Clear day-wise itineraries, fitness notes, and stay details upfront.",
  },
  {
    icon: Users,
    title: "Custom Group Batches",
    detail: "Available for families, friend circles, schools, and corporate teams.",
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
      if (item.difficulty) set.add(item.difficulty);
    }
    return Array.from(set);
  }, [adventures]);

  const filtered = useMemo(() => {
    const q = search.trim();
    return adventures.filter((item) => {
      const matchesDifficulty =
        difficultyFilter === "all" || item.difficulty === difficultyFilter;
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

  // When no permanent package cards are published yet, surface upcoming scheduled events for this category
  if (adventures.length === 0) {
    if (upcomingEvents.length > 0) {
      return (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-[#b8431d]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0f291e]">
                Showing <span className="font-semibold">{upcomingEvents.length}</span> upcoming scheduled{" "}
                {upcomingEvents.length === 1 ? "departure" : "departures"} open for booking.
              </p>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f291e] hover:underline"
            >
              Full Calendar <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div
            className={
              upcomingEvents.length === 1
                ? "space-y-8"
                : `grid grid-cols-1 gap-7 ${
                    upcomingEvents.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"
                  }`
            }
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
              const isFeaturedSingle = upcomingEvents.length === 1;

              return (
                <article
                  key={ev.id}
                  className={`group overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] transition-all hover:shadow-[0_12px_32px_-12px_rgba(23,23,23,0.14)] ${
                    isFeaturedSingle ? "grid grid-cols-1 lg:grid-cols-12" : "flex flex-col"
                  }`}
                >
                  <div
                    className={`relative bg-[#E3E6E2]/60 overflow-hidden ${
                      isFeaturedSingle
                        ? "lg:col-span-5 aspect-[4/3] lg:aspect-auto lg:min-h-[300px]"
                        : "aspect-[4/3]"
                    }`}
                  >
                    <SafeImage
                      src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                      fallbackSrc={DEFAULT_FALLBACK_IMAGES[category]}
                      alt={ev.cover_image_alt || ev.title}
                      fill
                      loading="eager"
                      sizes={
                        isFeaturedSingle
                          ? "(max-width: 1024px) 100vw, 42vw"
                          : "(max-width: 768px) 100vw, 50vw"
                      }
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {details.difficulty && (
                      <span className="absolute top-3 left-3 rounded-full bg-[#0f291e]/90 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]">
                        {details.difficulty}
                      </span>
                    )}
                    {seats.label && (
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-sm ${
                          seats.isFull
                            ? "bg-[#1A241F]/90 text-[#FAF9F6]"
                            : "bg-[#FFFFFF]/95 text-[#0f291e] border border-black/10"
                        }`}
                      >
                        <Users className="h-3 w-3 text-[#0f291e]" aria-hidden="true" />
                        {seats.label}
                      </span>
                    )}
                  </div>
                  <div
                    className={`flex flex-1 flex-col justify-between p-6 space-y-4 ${
                      isFeaturedSingle ? "lg:col-span-7 sm:p-8" : ""
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#0f291e] font-medium">
                        <span className="inline-flex items-center gap-1 text-[#0f291e] font-semibold">
                          <Calendar className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                          {dateLabel}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {ev.location.replace(/,([^\s])/g, ", $1")}
                        </span>
                        {details.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {details.duration}
                          </span>
                        )}
                      </div>
                      <h2 className="font-editorial text-2xl font-semibold text-[#0f291e]">
                        <Link href={eventHref} className="hover:text-[#0f291e] transition-colors">
                          {ev.title}
                        </Link>
                      </h2>
                      <p className="text-sm text-[#526058] leading-relaxed">
                        {ev.short_description}
                      </p>
                      <TripSpecsAccordion
                        fitnessRequirements={details.fitnessRequirements || details.ageRequirement}
                        inclusions={details.inclusions}
                        exclusions={details.exclusions}
                        itinerary={details.itinerary}
                        bookHref={ev.status === "published" ? `${eventHref}#register` : eventHref}
                        bookLabel={ev.status === "published" ? "Book Adventure" : "View Details"}
                        quickBookTarget={eventToQuickBookTarget(ev)}
                      />
                    </div>

                    <div className="pt-4 border-t border-black/5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-lg font-bold text-[#0f291e]">
                          {formatINR(ev.price)}
                        </span>
                        {ev.price !== null && ev.price > 0 && (
                          <span className="text-xs text-[#526058] ml-1">/ person</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <InstagramHighlightsLink
                          url={details.instagramHighlightsUrl}
                          title={ev.title}
                          variant="compact"
                        />
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-4 py-2.5 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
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
                          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-full bg-[#b8431d] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]">
          <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto lg:min-h-[300px] bg-[#E3E6E2]/60">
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
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f291e]/10 px-3 py-1 text-xs font-semibold text-[#0f291e]">
                <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                Custom & Seasonal Departures
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0f291e]">
                {emptyTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#526058] leading-relaxed">
                {emptyDescription}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b8431d] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
              >
                Enquire With Us <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {generalWhatsappHref && (
                <a
                  href={generalWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-6 py-2.5 text-sm font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chat on WhatsApp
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
    <div className="space-y-8">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="h-4 w-4 text-[#0f291e] absolute left-4 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or location..."
            aria-label="Search adventures"
            className="w-full min-h-[44px] rounded-full border border-black/10 bg-[#FFFFFF] pl-11 pr-4 py-2.5 text-base sm:text-sm text-[#1A241F] placeholder:text-[#526058]/75 focus:border-[#0f291e] focus:outline-none shadow-xs"
          />
        </div>

        {difficulties.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by difficulty"
          >
            <button
              type="button"
              onClick={() => setDifficultyFilter("all")}
              className={`whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-4 py-2 sm:py-1.5 text-xs font-semibold transition-all ${
                difficultyFilter === "all"
                  ? "bg-[#0f291e] text-[#FFFFFF] shadow-sm"
                  : "bg-[#FFFFFF] text-[#1A241F] border border-black/10 hover:border-[#0f291e]/40 hover:bg-[#1A241F]/5"
              }`}
            >
              All Levels
            </button>
            {difficulties.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-4 py-2 sm:py-1.5 text-xs font-semibold transition-all ${
                  difficultyFilter === diff
                    ? "bg-[#0f291e] text-[#FFFFFF] shadow-sm"
                    : "bg-[#FFFFFF] text-[#1A241F] border border-black/10 hover:border-[#0f291e]/40 hover:bg-[#1A241F]/5"
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-8 text-center space-y-4">
          <p className="text-sm text-[#526058]">
            No matching experiences found. Try clearing your search or filter.
          </p>
          {fallbackSuggestions.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-[#526058]">
                Did you mean:
              </span>
              {fallbackSuggestions.map((item) => (
                <Link
                  key={item.id}
                  href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                  className="inline-flex min-h-[36px] items-center rounded-full border border-[#b8431d]/30 bg-[#b8431d]/[0.05] px-3.5 py-1 text-xs font-semibold text-[#b8431d] hover:bg-[#b8431d] hover:text-[#FFFFFF] transition-colors"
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
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#0f291e]/30 px-5 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : filtered.length === 1 ? (
        <div className="space-y-8">
          {filtered.map((item) => {
            const nextEvent = nextEventByAdventureId.get(item.id) ?? null;
            const seats = nextEvent ? getEventSeatAvailability(nextEvent) : null;
            const dateLabel = nextEvent
              ? formatEventDate(nextEvent.start_date, nextEvent.end_date)
              : null;
            const displayPrice = nextEvent?.price ?? item.price;
            const bookingHref =
              nextEvent && nextEvent.status === "published"
                ? `${nextEvent.category === "volunteer" ? "/volunteers" : "/events"}/${nextEvent.slug}#register`
                : `${ROUTE_PREFIX[category]}/${item.slug}`;
            const whatsappHref = buildWhatsAppEnquiryUrl({
              whatsappNumber,
              eventName: item.title,
              eventDate: dateLabel || undefined,
            });
            const fitnessInfo =
              item.fitness_requirements || item.age_requirement || null;

            return (
              <article
                key={item.id}
                className="group grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] transition-all hover:shadow-[0_12px_32px_-12px_rgba(23,23,23,0.14)]"
              >
                <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto lg:min-h-[340px] bg-[#E3E6E2]/60 overflow-hidden">
                  <SafeImage
                    src={item.cover_image_url}
                    fallbackSrc={DEFAULT_FALLBACK_IMAGES[category]}
                    alt={item.cover_image_alt || item.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {item.difficulty && (
                    <span className="absolute top-3 left-3 rounded-full bg-[#0f291e]/90 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]">
                      {item.difficulty}
                    </span>
                  )}
                  {seats?.label && (
                    <span
                      className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-sm ${
                        seats.isFull
                          ? "bg-[#1A241F]/90 text-[#FAF9F6]"
                          : "bg-[#FFFFFF]/95 text-[#0f291e] border border-black/10"
                      }`}
                    >
                      <Users className="h-3 w-3 text-[#0f291e]" aria-hidden="true" />
                      {seats.label}
                    </span>
                  )}
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8 space-y-5">
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#0f291e] font-medium">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {item.location.replace(/,([^\s])/g, ", $1")}
                      </span>
                      {item.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {item.duration}
                        </span>
                      )}
                      {item.elevation && (
                        <span className="inline-flex items-center gap-1">
                          <Mountain className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {item.elevation}
                        </span>
                      )}
                      {dateLabel && (
                        <span className="inline-flex items-center gap-1 text-[#0f291e] font-semibold">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#b8431d]" aria-hidden="true" />
                          {dateLabel}
                        </span>
                      )}
                    </div>

                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#0f291e]">
                      <Link
                        href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                        className="hover:text-[#0f291e] transition-colors"
                      >
                        {item.title}
                      </Link>
                    </h2>

                    <p className="text-sm sm:text-base text-[#526058] leading-relaxed">
                      {item.short_description}
                    </p>

                    {item.highlights && item.highlights.length > 0 && (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {item.highlights.slice(0, 4).map((hl, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#1A241F]/85"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[#0f291e] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <TripSpecsAccordion
                      fitnessRequirements={fitnessInfo}
                      inclusions={item.inclusions}
                      exclusions={item.exclusions}
                      itinerary={item.itinerary}
                      bookHref={bookingHref}
                      bookLabel="Book Adventure"
                      quickBookTarget={
                        nextEvent && nextEvent.status === "published"
                          ? eventToQuickBookTarget(nextEvent)
                          : undefined
                      }
                    />
                  </div>

                  <div className="pt-4 border-t border-black/5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xl font-bold text-[#0f291e]">
                        {formatINR(displayPrice)}
                      </span>
                      {displayPrice !== null && displayPrice > 0 && (
                        <span className="text-xs text-[#526058] ml-1">/ person</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                        className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-full border border-black/10 bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#0f291e] hover:border-[#0f291e]/40 transition-colors"
                      >
                        Full Details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <InstagramHighlightsLink
                        url={item.instagram_highlights_url}
                        title={item.title}
                        variant="compact"
                      />
                      {whatsappHref && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Enquire about ${item.title} on WhatsApp`}
                          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-4 py-2.5 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {nextEvent && nextEvent.status === "published" ? (
                        <QuickBookButton
                          target={eventToQuickBookTarget(nextEvent)}
                          fallbackHref={bookingHref}
                          label="Book Now"
                          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#b8431d] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
                        />
                      ) : (
                        <Link
                          href={bookingHref}
                          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#b8431d] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
                        >
                          View & Enquire
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          <AssuranceStrip />
          <DecathlonGearCallout compact />
        </div>
      ) : (
        <div className="space-y-8">
          <div
            className={`grid grid-cols-1 gap-7 ${
              filtered.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {filtered.map((item) => {
              const nextEvent = nextEventByAdventureId.get(item.id) ?? null;
              const seats = nextEvent ? getEventSeatAvailability(nextEvent) : null;
              const dateLabel = nextEvent
                ? formatEventDate(nextEvent.start_date, nextEvent.end_date)
                : null;
              const displayPrice = nextEvent?.price ?? item.price;
              const bookingHref =
                nextEvent && nextEvent.status === "published"
                  ? `${nextEvent.category === "volunteer" ? "/volunteers" : "/events"}/${nextEvent.slug}#register`
                  : `${ROUTE_PREFIX[category]}/${item.slug}`;
              const whatsappHref = buildWhatsAppEnquiryUrl({
                whatsappNumber,
                eventName: item.title,
                eventDate: dateLabel || undefined,
              });
              const fitnessInfo =
                item.fitness_requirements || item.age_requirement || null;

              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] transition-all hover:shadow-[0_12px_32px_-12px_rgba(23,23,23,0.14)]"
                >
                  <div className="relative aspect-[4/3] bg-[#E3E6E2]/60 overflow-hidden">
                    <SafeImage
                      src={item.cover_image_url}
                      fallbackSrc={DEFAULT_FALLBACK_IMAGES[category]}
                      alt={item.cover_image_alt || item.title}
                      fill
                      loading="eager"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {item.difficulty && (
                      <span className="absolute top-3 left-3 rounded-full bg-[#0f291e]/90 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]">
                        {item.difficulty}
                      </span>
                    )}
                    {seats?.label && (
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold backdrop-blur-sm ${
                          seats.isFull
                            ? "bg-[#1A241F]/90 text-[#FAF9F6]"
                            : "bg-[#FFFFFF]/95 text-[#0f291e] border border-black/10"
                        }`}
                      >
                        <Users className="h-3 w-3 text-[#0f291e]" aria-hidden="true" />
                        {seats.label}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#0f291e] font-medium">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {item.location.replace(/,([^\s])/g, ", $1")}
                        </span>
                        {item.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {item.duration}
                          </span>
                        )}
                        {dateLabel && (
                          <span className="inline-flex items-center gap-1 text-[#0f291e] font-medium">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#b8431d]" aria-hidden="true" />
                            {dateLabel}
                          </span>
                        )}
                      </div>
                      <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
                        <Link
                          href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                          className="hover:text-[#0f291e] transition-colors"
                        >
                          {item.title}
                        </Link>
                      </h2>
                      <p className="text-sm text-[#526058] line-clamp-3">
                        {item.short_description}
                      </p>

                      <TripSpecsAccordion
                        fitnessRequirements={fitnessInfo}
                        inclusions={item.inclusions}
                        exclusions={item.exclusions}
                        itinerary={item.itinerary}
                        bookHref={bookingHref}
                        bookLabel="Book Adventure"
                        quickBookTarget={
                          nextEvent && nextEvent.status === "published"
                            ? eventToQuickBookTarget(nextEvent)
                            : undefined
                        }
                      />
                    </div>

                    <div className="pt-4 border-t border-black/5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-baseline gap-1 min-w-0">
                          <span className="text-base font-bold text-[#0f291e]">
                            {formatINR(displayPrice)}
                          </span>
                          {displayPrice !== null && displayPrice > 0 && (
                            <span className="text-xs text-[#526058]">/ person</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <InstagramHighlightsLink
                            url={item.instagram_highlights_url}
                            title={item.title}
                            variant="compact"
                          />
                          <Link
                            href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f291e] hover:underline"
                          >
                            Full Details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {nextEvent && nextEvent.status === "published" ? (
                          <QuickBookButton
                            target={eventToQuickBookTarget(nextEvent)}
                            fallbackHref={bookingHref}
                            label="Book Now"
                            className="flex-1 inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#b8431d] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
                          />
                        ) : (
                          <Link
                            href={bookingHref}
                            className="flex-1 inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#b8431d] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
                          >
                            View & Enquire
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Enquire about ${item.title} on WhatsApp`}
                            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-3.5 py-2.5 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors shrink-0"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <DecathlonGearCallout compact />
        </div>
      )}
    </div>
  );
}

function AssuranceStrip() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {TRAIL_ASSURANCES.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.title}
            className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 flex items-start gap-3.5"
          >
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0f291e]/10 text-[#0f291e]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="font-editorial text-base font-semibold text-[#0f291e]">
                {item.title}
              </h3>
              <p className="text-xs text-[#526058] leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
