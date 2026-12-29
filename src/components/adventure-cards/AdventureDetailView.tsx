import Link from "next/link";
import { SafeImage } from "@/components/ui/SafeImage";
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type {
  Adventure,
  AdventureCategory,
  EventImage,
  EventRecord,
  WebsiteSettings,
} from "@/types/database";
import { getEventSeatAvailability } from "@/lib/events/weekend";
import {
  buildAdventureJsonLd,
  getSiteBaseUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";
import {
  BOOKING_ADVANCE_PERCENT,
  BOOKING_BALANCE_PERCENT,
  calculateBookingPaymentSplit,
  formatEventDate,
  formatINR,
  getIstTodayDateString,
} from "@/lib/utils/format";
import { QuickBookButton } from "@/components/booking/QuickBookProvider";
import { eventToQuickBookTarget } from "@/lib/booking/quick-book";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { InstagramHighlightsLink } from "@/components/ui/InstagramCta";
import { DecathlonGearCallout } from "@/components/sections/DecathlonGearBanner";
import { ItinerarySection } from "@/components/adventure-cards/ItinerarySection";

const FALLBACK_IMAGES: Record<AdventureCategory, string> = {
  trek: "/images/category-treks.jpg",
  trip: "/images/category-trips.jpg",
  camping: "/images/category-camping.jpg",
  kids: "/images/category-kids.jpg",
};

const BACK_ROUTES: Record<AdventureCategory, { href: string; label: string }> = {
  trek: { href: "/treks", label: "Back to Treks" },
  trip: { href: "/trips", label: "Back to Trips" },
  camping: { href: "/camping", label: "Back to Camping" },
  kids: { href: "/kids", label: "Back to For Kids" },
};

export function AdventureDetailView({
  adventure,
  gallery,
  upcomingEvents,
  settings,
}: {
  adventure: Adventure;
  gallery: EventImage[];
  upcomingEvents: EventRecord[];
  settings: WebsiteSettings;
}) {
  const back = BACK_ROUTES[adventure.category];
  const today = getIstTodayDateString();
  const primaryEvent =
    upcomingEvents.find((e) => e.status === "published" && (e.end_date || e.start_date) >= today) ??
    upcomingEvents.find((e) => e.status === "published") ??
    null;
  const primarySeats = primaryEvent ? getEventSeatAvailability(primaryEvent) : null;
  const tripJsonLd = buildAdventureJsonLd(
    adventure,
    upcomingEvents,
    settings,
    getSiteBaseUrl()
  );

  return (
    <div className="pt-20 sm:pt-24 pb-28 md:pb-20 bg-[#FFFFFF]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(tripJsonLd) }}
      />
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <Link
          href={back.href}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {back.label}
        </Link>

        {/* Single two-column layout: eliminates vertical void between photo and Overview on desktop
            while keeping mobile reading order (Photo -> Booking Card -> Overview -> Details) via `contents`. */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column (Desktop): Cover Photo, Gallery, Overview, Highlights, Itinerary, Safety */}
          <div className="contents lg:flex lg:flex-col lg:col-span-7 xl:col-span-8 lg:gap-6 min-w-0">
            <div className="order-1 min-w-0 space-y-4">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-black/5 bg-[#E3E6E2]/50 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]">
                <SafeImage
                  src={adventure.cover_image_url}
                  fallbackSrc={FALLBACK_IMAGES[adventure.category]}
                  alt={adventure.cover_image_alt || adventure.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 62vw"
                  className="object-cover"
                />
              </div>

              {gallery.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                  {gallery.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-[4/3] overflow-hidden rounded-xl border border-black/5 bg-[#E3E6E2]/40"
                    >
                      <SafeImage
                        src={img.image_url}
                        fallbackSrc={FALLBACK_IMAGES[adventure.category]}
                        alt={img.alt_text || adventure.title}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 50vw, 20vw"
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="order-3 min-w-0 space-y-6">
              <section className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-8 space-y-4">
                <h2 className="font-editorial text-2xl font-semibold text-[#0B2219]">
                  Overview
                </h2>
                <p className="text-base text-[#1A241F]/85 whitespace-pre-line leading-relaxed">
                  {adventure.description || adventure.short_description}
                </p>
              </section>

              {adventure.highlights && adventure.highlights.length > 0 && (
                <section className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-8 space-y-4">
                  <h2 className="font-editorial text-2xl font-semibold text-[#0B2219]">
                    Highlights
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {adventure.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-[#1A241F]/85">
                        <CheckCircle2 className="h-4 w-4 text-[#0B2219] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <InstagramHighlightsLink
                url={
                  adventure.instagram_highlights_url ||
                  primaryEvent?.instagram_highlights_url
                }
                title={adventure.title}
                variant="card"
              />

              <ItinerarySection
                heading="Itinerary"
                itinerary={adventure.itinerary || []}
                footer={
                  <div className="pt-5 border-t border-black/5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-[#526058]">
                      Ready to join this itinerary? Reserve your slot online or enquire on WhatsApp.
                    </p>
                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
                      {(() => {
                        const waUrl = buildWhatsAppEnquiryUrl({
                          whatsappNumber: settings.whatsapp_number,
                          eventName: adventure.title,
                          eventDate: primaryEvent
                            ? formatEventDate(primaryEvent.start_date, primaryEvent.end_date)
                            : undefined,
                        });
                        return waUrl ? (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#0B2219]/30 bg-[#0B2219]/5 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0B2219] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
                          >
                            WhatsApp Enquiry
                          </a>
                        ) : null;
                      })()}
                      {primaryEvent ? (
                        <QuickBookButton
                          target={eventToQuickBookTarget(primaryEvent)}
                          fallbackHref={`${
                            primaryEvent.category === "volunteer" ? "/volunteers" : "/events"
                          }/${primaryEvent.slug}`}
                          label="Book Adventure"
                          fallbackLabel="View Details"
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#E04F16] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors shadow-xs"
                        />
                      ) : (
                        <Link
                          href="#adventure-book"
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#E04F16] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors shadow-xs"
                        >
                          Book Adventure
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                }
              />

              {(adventure.facilities ||
                adventure.accommodation_info ||
                adventure.travel_arrangements ||
                adventure.supervision_info ||
                adventure.fitness_requirements ||
                adventure.safety_guidelines) && (
                <section className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-8 space-y-5">
                  <h2 className="font-editorial text-2xl font-semibold text-[#0B2219] flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[#0B2219]" aria-hidden="true" />
                    Logistics, Fitness &amp; Safety Information
                  </h2>
                  {adventure.fitness_requirements && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B2219]">
                        Fitness Requirements
                      </h3>
                      <p className="text-sm text-[#526058] mt-1 whitespace-pre-line">
                        {adventure.fitness_requirements}
                      </p>
                    </div>
                  )}
                  {adventure.travel_arrangements && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B2219]">Travel Arrangements</h3>
                      <p className="text-sm text-[#526058] mt-1 whitespace-pre-line">
                        {adventure.travel_arrangements}
                      </p>
                    </div>
                  )}
                  {adventure.accommodation_info && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B2219]">
                        Accommodation &amp; Tents
                      </h3>
                      <p className="text-sm text-[#526058] mt-1 whitespace-pre-line">
                        {adventure.accommodation_info}
                      </p>
                    </div>
                  )}
                  {adventure.facilities && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B2219]">Facilities</h3>
                      <p className="text-sm text-[#526058] mt-1 whitespace-pre-line">
                        {adventure.facilities}
                      </p>
                    </div>
                  )}
                  {adventure.supervision_info && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B2219]">
                        Supervision &amp; Parent/Guardian Requirements
                      </h3>
                      <p className="text-sm text-[#526058] mt-1 whitespace-pre-line">
                        {adventure.supervision_info}
                      </p>
                    </div>
                  )}
                  {adventure.safety_guidelines && (
                    <div>
                      <h3 className="text-sm font-semibold text-[#0B2219]">Safety Guidelines</h3>
                      <p className="text-sm text-[#526058] mt-1 whitespace-pre-line">
                        {adventure.safety_guidelines}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>

          {/* Right Column (Desktop): Booking Summary, Inclusions, Exclusions, Dates, Gear */}
          <div className="contents lg:flex lg:flex-col lg:col-span-5 xl:col-span-4 lg:gap-6 min-w-0">
            <div
              id="adventure-book"
              className="order-2 min-w-0 rounded-2xl bg-[#FFFFFF] border border-black/[0.08] shadow-[0_14px_38px_-14px_rgba(11,34,25,0.16)] p-6 sm:p-7 space-y-5"
            >
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                  {adventure.category.toUpperCase()}
                </p>
                <h1 className="font-editorial text-[clamp(1.75rem,3.6vw,2.35rem)] leading-[1.1] font-extrabold text-[#0B2219] break-words">
                  {adventure.title}
                </h1>
                <p className="text-sm text-[#526058]">
                  {adventure.location.replace(/,([^\s])/g, ", $1")}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-black/5 text-sm">
                {adventure.duration && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Duration</span>
                    <span className="font-semibold text-[#0B2219] mt-0.5 block">
                      {adventure.duration}
                    </span>
                  </div>
                )}
                {adventure.difficulty && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Difficulty</span>
                    <span className="font-semibold text-[#0B2219] mt-0.5 block">
                      {adventure.difficulty}
                    </span>
                  </div>
                )}
                {adventure.distance && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Distance</span>
                    <span className="font-semibold text-[#0B2219] mt-0.5 block">{adventure.distance}</span>
                  </div>
                )}
                {adventure.elevation && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Elevation</span>
                    <span className="font-semibold text-[#0B2219] mt-0.5 block">
                      {adventure.elevation}
                    </span>
                  </div>
                )}
                {adventure.age_requirement && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Age Eligibility</span>
                    <span className="font-semibold text-[#0B2219] mt-0.5 block">
                      {adventure.age_requirement}
                    </span>
                  </div>
                )}
                {adventure.fitness_requirements && (
                  <div className="col-span-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Fitness Requirements</span>
                    <span className="font-semibold text-[#0B2219] mt-0.5 block">
                      {adventure.fitness_requirements}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Price per person</span>
                  <span className="font-extrabold text-[#0B2219] text-xl mt-0.5 block">
                    {formatINR(adventure.price)}
                  </span>
                  {(() => {
                    const split = calculateBookingPaymentSplit(adventure.price, 1);
                    if (!split) return null;
                    return (
                      <span className="block text-[11px] text-[#526058] mt-0.5">
                        {BOOKING_ADVANCE_PERCENT}% advance ({formatINR(split.advanceAmount)}) to confirm •{" "}
                        {BOOKING_BALANCE_PERCENT}% ({formatINR(split.balanceAmount)}) at pickup
                      </span>
                    );
                  })()}
                </div>
                {primarySeats?.label && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#526058] block">Next Batch</span>
                    <span className="font-semibold text-[#0B2219] text-sm mt-0.5 block">
                      {primarySeats.label}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {primaryEvent ? (
                  <QuickBookButton
                    target={eventToQuickBookTarget(primaryEvent)}
                    fallbackHref={`${
                      primaryEvent.category === "volunteer" ? "/volunteers" : "/events"
                    }/${primaryEvent.slug}`}
                    label="Book / Register Online"
                    fallbackLabel="View Batch Details"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E04F16] px-6 py-3.5 text-sm font-bold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors shadow-[0_8px_20px_-8px_rgba(224,79,22,0.55)]"
                  />
                ) : (
                  <Link
                    href="/contact"
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E04F16] px-6 py-3.5 text-sm font-bold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors shadow-[0_8px_20px_-8px_rgba(224,79,22,0.55)]"
                  >
                    Enquire for Next Batch
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}

                <WhatsAppButton
                  whatsappNumber={settings.whatsapp_number}
                  eventName={adventure.title}
                  eventDate={
                    primaryEvent
                      ? formatEventDate(primaryEvent.start_date, primaryEvent.end_date)
                      : undefined
                  }
                  label="Enquire via WhatsApp"
                  className="w-full"
                />

                <InstagramHighlightsLink
                  url={
                    adventure.instagram_highlights_url ||
                    primaryEvent?.instagram_highlights_url
                  }
                  title={adventure.title}
                  variant="pill"
                />
              </div>
            </div>

            <div className="order-4 min-w-0 space-y-6">
              {adventure.inclusions && adventure.inclusions.length > 0 && (
                <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 space-y-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
                    Inclusions
                  </h2>
                  <ul className="space-y-2">
                    {adventure.inclusions.map((inc, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-[#1A241F]/85">
                        <CheckCircle2 className="h-4 w-4 text-[#0B2219] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {adventure.exclusions && adventure.exclusions.length > 0 && (
                <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 space-y-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
                    Exclusions
                  </h2>
                  <ul className="space-y-2">
                    {adventure.exclusions.map((exc, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-[#1A241F]/85">
                        <XCircle className="h-4 w-4 text-[#E04F16] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{exc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 space-y-4">
                <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
                  Upcoming Scheduled Dates
                </h2>
                {upcomingEvents.length === 0 ? (
                  <p className="text-sm text-[#526058]">
                    No upcoming dates are published yet. Enquire via WhatsApp or the Contact page for the next departure.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {upcomingEvents.map((ev) => {
                      const evSeats = getEventSeatAvailability(ev);
                      return (
                        <div
                          key={ev.id}
                          className="rounded-xl bg-[#F6F7F6] border border-black/5 p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between text-xs font-medium text-[#0B2219]">
                            <span>{formatEventDate(ev.start_date, ev.end_date)}</span>
                            <span className="uppercase">
                              {evSeats.label || ev.status.replace("_", " ")}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#0B2219]">{ev.title}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <Link
                              href={`${ev.category === "volunteer" ? "/volunteers" : "/events"}/${ev.slug}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2219] hover:underline"
                            >
                              View Event &amp; Register <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                            <QuickBookButton
                              target={eventToQuickBookTarget(ev)}
                              fallbackHref={`${ev.category === "volunteer" ? "/volunteers" : "/events"}/${ev.slug}`}
                              label="Book Now"
                              fallbackLabel="Details"
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#E04F16] px-3 py-1.5 text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <DecathlonGearCallout />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
