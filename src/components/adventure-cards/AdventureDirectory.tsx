"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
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
} from "lucide-react";
import type { Adventure, AdventureCategory, EventRecord } from "@/types/database";
import {
  getEventSeatAvailability,
  getNextUpcomingEventByAdventureId,
} from "@/lib/events/weekend";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import { formatEventDate, formatINR } from "@/lib/utils/format";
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

  if (adventures.length === 0) {
    return (
      <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-10 text-center space-y-4">
        <Mountain className="h-10 w-10 mx-auto text-[#3E6B48]" aria-hidden="true" />
        <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
          {emptyTitle}
        </h2>
        <p className="text-sm sm:text-base text-[#1E2421]/75 max-w-xl mx-auto">
          {emptyDescription}
        </p>
        <div className="pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
          >
            Enquire With Us <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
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
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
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
                  <Image
                    src={item.cover_image_url || DEFAULT_FALLBACK_IMAGES[category]}
                    alt={item.cover_image_alt || item.title}
                    fill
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
