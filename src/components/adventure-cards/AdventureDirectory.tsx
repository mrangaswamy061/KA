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
import { SafeImage } from "@/components/ui/SafeImage";
import { TripSpecsAccordion } from "./TripSpecsAccordion";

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
    const q = search.trim().toLowerCase();
    return adventures.filter((item) => {
      const matchesDifficulty =
        difficultyFilter === "all" || item.difficulty === difficultyFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.short_description.toLowerCase().includes(q);
      return matchesDifficulty && matchesQuery;
    });
  }, [adventures, search, difficultyFilter]);

  const generalWhatsappHref = buildWhatsAppEnquiryUrl({ whatsappNumber });

  // When no permanent package cards are published yet, surface upcoming scheduled events for this category
  if (adventures.length === 0) {
    if (upcomingEvents.length > 0) {
      return (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-[#D96B27]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#1B2E2B]">
                Showing <span className="font-semibold">{upcomingEvents.length}</span> upcoming scheduled{" "}
                {upcomingEvents.length === 1 ? "departure" : "departures"} open for booking.
              </p>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3E6B48] hover:underline"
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
                  className={`group overflow-hidden rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] transition-all hover:border-[#3E6B48] hover:shadow-sm ${
                    isFeaturedSingle ? "grid grid-cols-1 lg:grid-cols-12" : "flex flex-col"
                  }`}
                >
                  <div
                    className={`relative bg-[#CBD5CE]/40 overflow-hidden ${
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
                      <span className="absolute top-3 left-3 rounded-full bg-[#1B2E2B]/90 px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]">
                        {details.difficulty}
                      </span>
                    )}
                    {seats.label && (
                      <span
                        className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                          seats.isFull
                            ? "bg-[#1E2421]/90 text-[#F4F5F2]"
                            : "bg-[#FFFFFF]/95 text-[#1B2E2B] border border-[#CBD5CE]"
                        }`}
                      >
                        <Users className="h-3 w-3 text-[#3E6B48]" aria-hidden="true" />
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
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#3E6B48] font-medium">
                        <span className="inline-flex items-center gap-1 text-[#1B2E2B] font-semibold">
                          <Calendar className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
                          {dateLabel}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {ev.location}
                        </span>
                        {details.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {details.duration}
                          </span>
                        )}
                      </div>
                      <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                        <Link href={eventHref} className="hover:text-[#3E6B48] transition-colors">
                          {ev.title}
                        </Link>
                      </h2>
                      <p className="text-sm text-[#1E2421]/80 leading-relaxed">
                        {ev.short_description}
                      </p>
                      <TripSpecsAccordion
                        fitnessRequirements={details.fitnessRequirements || details.ageRequirement}
                        inclusions={details.inclusions}
                        exclusions={details.exclusions}
                        itinerary={details.itinerary}
                        bookHref={ev.status === "published" ? `${eventHref}#register` : eventHref}
                        bookLabel={ev.status === "published" ? "Book Adventure" : "View Details"}
                      />
                    </div>

                    <div className="pt-4 border-t border-[#CBD5CE]/70 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-lg font-bold text-[#1B2E2B]">
                          {formatINR(ev.price)}
                        </span>
                        {ev.price !== null && ev.price > 0 && (
                          <span className="text-xs text-[#52615B] ml-1">/ person</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp
                          </a>
                        )}
                        <Link
                          href={ev.status === "published" ? `${eventHref}#register` : eventHref}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#D96B27] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                        >
                          {ev.status === "published" ? "Book Now" : "View Details"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <AssuranceStrip />
        </div>
      );
    }

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] shadow-xs">
          <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto lg:min-h-[300px] bg-[#CBD5CE]/40">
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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3E6B48]/12 px-3 py-1 text-xs font-semibold text-[#3E6B48]">
                <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                Custom & Seasonal Departures
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1B2E2B]">
                {emptyTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#1E2421]/80 leading-relaxed">
                {emptyDescription}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
              >
                Enquire With Us <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {generalWhatsappHref && (
                <a
                  href={generalWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#3E6B48] px-5 py-2.5 text-sm font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
        <AssuranceStrip />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="h-4 w-4 text-[#3E6B48] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or location..."
            aria-label="Search adventures"
            className="w-full rounded-md border border-[#CBD5CE] bg-[#FFFFFF] pl-10 pr-4 py-2.5 text-sm text-[#1E2421] placeholder:text-[#52615B]/75 focus:border-[#3E6B48] focus:outline-none"
          />
        </div>

        {difficulties.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by difficulty">
            <button
              type="button"
              onClick={() => setDifficultyFilter("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                difficultyFilter === "all"
                  ? "bg-[#1B2E2B] text-[#FFFFFF]"
                  : "bg-[#FFFFFF] text-[#1E2421] border border-[#CBD5CE] hover:border-[#3E6B48]"
              }`}
            >
              All Levels
            </button>
            {difficulties.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  difficultyFilter === diff
                    ? "bg-[#1B2E2B] text-[#FFFFFF]"
                    : "bg-[#FFFFFF] text-[#1E2421] border border-[#CBD5CE] hover:border-[#3E6B48]"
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
        <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-8 text-center space-y-4">
          <p className="text-sm text-[#1E2421]/80">
            No matching experiences found. Try clearing your search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setDifficultyFilter("all");
            }}
            className="inline-flex items-center justify-center rounded-md border border-[#3E6B48] px-4 py-2 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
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
                className="group grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] shadow-xs transition-all hover:border-[#3E6B48]"
              >
                <div className="lg:col-span-5 relative aspect-[4/3] lg:aspect-auto lg:min-h-[340px] bg-[#CBD5CE]/40 overflow-hidden">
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
                    <span className="absolute top-3 left-3 rounded-full bg-[#1B2E2B]/90 px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]">
                      {item.difficulty}
                    </span>
                  )}
                  {seats?.label && (
                    <span
                      className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        seats.isFull
                          ? "bg-[#1E2421]/90 text-[#F4F5F2]"
                          : "bg-[#FFFFFF]/95 text-[#1B2E2B] border border-[#CBD5CE]"
                      }`}
                    >
                      <Users className="h-3 w-3 text-[#3E6B48]" aria-hidden="true" />
                      {seats.label}
                    </span>
                  )}
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-8 space-y-5">
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#3E6B48] font-medium">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {item.location}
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
                        <span className="inline-flex items-center gap-1 text-[#1B2E2B] font-semibold">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D96B27]" aria-hidden="true" />
                          {dateLabel}
                        </span>
                      )}
                    </div>

                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#1B2E2B]">
                      <Link
                        href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                        className="hover:text-[#3E6B48] transition-colors"
                      >
                        {item.title}
                      </Link>
                    </h2>

                    <p className="text-sm sm:text-base text-[#1E2421]/80 leading-relaxed">
                      {item.short_description}
                    </p>

                    {item.highlights && item.highlights.length > 0 && (
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {item.highlights.slice(0, 4).map((hl, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#1E2421]/85"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[#3E6B48] shrink-0 mt-0.5"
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
                    />
                  </div>

                  <div className="pt-4 border-t border-[#CBD5CE]/70 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xl font-bold text-[#1B2E2B]">
                        {formatINR(displayPrice)}
                      </span>
                      {displayPrice !== null && displayPrice > 0 && (
                        <span className="text-xs text-[#52615B] ml-1">/ person</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[#CBD5CE] bg-[#F4F5F2] px-4 py-2.5 text-xs font-semibold text-[#1B2E2B] hover:border-[#3E6B48] transition-colors"
                      >
                        Full Details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {whatsappHref && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Enquire about ${item.title} on WhatsApp`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <Link
                        href={bookingHref}
                        className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D96B27] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                      >
                        {nextEvent && nextEvent.status === "published"
                          ? "Book Now"
                          : "View & Enquire"}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          <AssuranceStrip />
        </div>
      ) : (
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
                className="group flex flex-col overflow-hidden rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] transition-colors hover:border-[#3E6B48]"
              >
                <div className="relative aspect-[4/3] bg-[#CBD5CE]/40 overflow-hidden">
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
                    <span className="absolute top-3 left-3 rounded-full bg-[#1B2E2B]/90 px-3 py-1 text-[11px] font-semibold text-[#FFFFFF]">
                      {item.difficulty}
                    </span>
                  )}
                  {seats?.label && (
                    <span
                      className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        seats.isFull
                          ? "bg-[#1E2421]/90 text-[#F4F5F2]"
                          : "bg-[#FFFFFF]/95 text-[#1B2E2B] border border-[#CBD5CE]"
                      }`}
                    >
                      <Users className="h-3 w-3 text-[#3E6B48]" aria-hidden="true" />
                      {seats.label}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#3E6B48] font-medium">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {item.location}
                      </span>
                      {item.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {item.duration}
                        </span>
                      )}
                      {dateLabel && (
                        <span className="inline-flex items-center gap-1 text-[#1B2E2B]">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#D96B27]" aria-hidden="true" />
                          {dateLabel}
                        </span>
                      )}
                    </div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                      <Link
                        href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                        className="hover:text-[#3E6B48] transition-colors"
                      >
                        {item.title}
                      </Link>
                    </h2>
                    <p className="text-sm text-[#1E2421]/80 line-clamp-3">
                      {item.short_description}
                    </p>

                    <TripSpecsAccordion
                      fitnessRequirements={fitnessInfo}
                      inclusions={item.inclusions}
                      exclusions={item.exclusions}
                      itinerary={item.itinerary}
                      bookHref={bookingHref}
                      bookLabel="Book Adventure"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#CBD5CE]/70 space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-base font-bold text-[#1B2E2B]">
                          {formatINR(displayPrice)}
                        </span>
                        {displayPrice !== null && displayPrice > 0 && (
                          <span className="text-xs text-[#52615B] ml-1">/ person</span>
                        )}
                      </div>
                      <Link
                        href={`${ROUTE_PREFIX[category]}/${item.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#3E6B48] hover:underline"
                      >
                        Full Details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={bookingHref}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D96B27] px-3.5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                      >
                        {nextEvent && nextEvent.status === "published"
                          ? "Book Now"
                          : "View & Enquire"}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      {whatsappHref && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Enquire about ${item.title} on WhatsApp`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-3 py-2.5 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors shrink-0"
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
            className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 flex items-start gap-3.5"
          >
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3E6B48]/12 text-[#3E6B48]">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="font-editorial text-base font-semibold text-[#1B2E2B]">
                {item.title}
              </h3>
              <p className="text-xs text-[#1E2421]/75 leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
