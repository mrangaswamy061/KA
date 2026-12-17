import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Mountain,
  Compass,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Users,
  Activity,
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
import { formatEventDate, formatINR, getIstTodayDateString } from "@/lib/utils/format";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";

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
    <div className="pt-24 pb-20 bg-[#F4F5F2]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(tripJsonLd) }}
      />
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
        <Link
          href={back.href}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#3E6B48] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {back.label}
        </Link>

        {/* Hero Cover & Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#CBD5CE] bg-[#CBD5CE]/40">
              <Image
                src={adventure.cover_image_url || FALLBACK_IMAGES[adventure.category]}
                alt={adventure.cover_image_alt || adventure.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {gallery.map((img) => (
                  <div
                    key={img.id}
                    className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#CBD5CE]"
                  >
                    <Image
                      src={img.image_url}
                      alt={img.alt_text || adventure.title}
                      fill
                      sizes="(max-width: 640px) 50vw, 20vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            id="adventure-book"
            className="lg:col-span-5 rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-6"
          >
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
                {adventure.category.toUpperCase()}
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1B2E2B]">
                {adventure.title}
              </h1>
              <p className="text-sm text-[#1E2421]/80 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#3E6B48]" aria-hidden="true" />
                {adventure.location}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y border-[#CBD5CE] text-sm">
              {adventure.duration && (
                <div>
                  <span className="text-xs text-[#52615B] block">Duration</span>
                  <span className="font-semibold text-[#1B2E2B] inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#3E6B48]" aria-hidden="true" />
                    {adventure.duration}
                  </span>
                </div>
              )}
              {adventure.difficulty && (
                <div>
                  <span className="text-xs text-[#52615B] block">Difficulty</span>
                  <span className="font-semibold text-[#1B2E2B] inline-flex items-center gap-1">
                    <Compass className="h-3.5 w-3.5 text-[#3E6B48]" aria-hidden="true" />
                    {adventure.difficulty}
                  </span>
                </div>
              )}
              {adventure.distance && (
                <div>
                  <span className="text-xs text-[#52615B] block">Distance</span>
                  <span className="font-semibold text-[#1B2E2B]">{adventure.distance}</span>
                </div>
              )}
              {adventure.elevation && (
                <div>
                  <span className="text-xs text-[#52615B] block">Elevation</span>
                  <span className="font-semibold text-[#1B2E2B] inline-flex items-center gap-1">
                    <Mountain className="h-3.5 w-3.5 text-[#3E6B48]" aria-hidden="true" />
                    {adventure.elevation}
                  </span>
                </div>
              )}
              {adventure.age_requirement && (
                <div>
                  <span className="text-xs text-[#52615B] block">Age Eligibility</span>
                  <span className="font-semibold text-[#1B2E2B] inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#3E6B48]" aria-hidden="true" />
                    {adventure.age_requirement}
                  </span>
                </div>
              )}
              {adventure.fitness_requirements && (
                <div className="col-span-2">
                  <span className="text-xs text-[#52615B] block">Fitness Requirements</span>
                  <span className="font-semibold text-[#1B2E2B] inline-flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-[#D96B27] shrink-0" aria-hidden="true" />
                    {adventure.fitness_requirements}
                  </span>
                </div>
              )}
              <div>
                <span className="text-xs text-[#52615B] block">Price per person</span>
                <span className="font-semibold text-[#1B2E2B] text-base">
                  {formatINR(adventure.price)}
                </span>
              </div>
              {primarySeats?.label && (
                <div>
                  <span className="text-xs text-[#52615B] block">Next Batch Availability</span>
                  <span className="font-semibold text-[#3E6B48] text-sm">
                    {primarySeats.label}
                  </span>
                </div>
              )}
            </div>

            {/* Dual Registration CTAs */}
            <div className="space-y-3">
              {primaryEvent ? (
                <Link
                  href={`${
                    primaryEvent.category === "volunteer" ? "/volunteers" : "/events"
                  }/${primaryEvent.slug}#register`}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D96B27] px-5 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
                >
                  BOOK / REGISTER ONLINE
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href="/contact"
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#D96B27] px-5 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
                >
                  ENQUIRE FOR NEXT BATCH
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
                className="w-full"
              />
            </div>
          </div>
        </div>

        {/* Detailed Editorial Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-10">
            <section className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-4">
              <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                Overview
              </h2>
              <p className="text-base text-[#1E2421]/85 whitespace-pre-line leading-relaxed">
                {adventure.description || adventure.short_description}
              </p>
            </section>

            {adventure.highlights && adventure.highlights.length > 0 && (
              <section className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-4">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                  Highlights
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {adventure.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[#1E2421]/85">
                      <CheckCircle2 className="h-4 w-4 text-[#3E6B48] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {adventure.itinerary && adventure.itinerary.length > 0 && (
              <section className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-6">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                  Itinerary
                </h2>
                <div className="space-y-5">
                  {adventure.itinerary.map((item, i) => (
                    <div key={i} className="border-l-2 border-[#D96B27] pl-4 space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#3E6B48]">
                        {item.day}
                      </p>
                      <h3 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#1E2421]/80 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-5 border-t border-[#CBD5CE]/80 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#52615B]">
                    Ready to join this itinerary? Reserve your slot online or enquire on WhatsApp.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5">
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
                          className="inline-flex items-center justify-center rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                        >
                          WhatsApp Enquiry
                        </a>
                      ) : null;
                    })()}
                    <Link
                      href={
                        primaryEvent
                          ? `${
                              primaryEvent.category === "volunteer" ? "/volunteers" : "/events"
                            }/${primaryEvent.slug}#register`
                          : "#adventure-book"
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D96B27] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
                    >
                      Book Adventure
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </section>
            )}

            {(adventure.facilities ||
              adventure.accommodation_info ||
              adventure.travel_arrangements ||
              adventure.supervision_info ||
              adventure.fitness_requirements ||
              adventure.safety_guidelines) && (
              <section className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-5">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B] flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#3E6B48]" aria-hidden="true" />
                  Logistics, Fitness & Safety Information
                </h2>
                {adventure.fitness_requirements && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B2E2B]">
                      Fitness Requirements
                    </h3>
                    <p className="text-sm text-[#1E2421]/80 mt-1 whitespace-pre-line">
                      {adventure.fitness_requirements}
                    </p>
                  </div>
                )}
                {adventure.travel_arrangements && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B2E2B]">Travel Arrangements</h3>
                    <p className="text-sm text-[#1E2421]/80 mt-1 whitespace-pre-line">
                      {adventure.travel_arrangements}
                    </p>
                  </div>
                )}
                {adventure.accommodation_info && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B2E2B]">
                      Accommodation & Tents
                    </h3>
                    <p className="text-sm text-[#1E2421]/80 mt-1 whitespace-pre-line">
                      {adventure.accommodation_info}
                    </p>
                  </div>
                )}
                {adventure.facilities && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B2E2B]">Facilities</h3>
                    <p className="text-sm text-[#1E2421]/80 mt-1 whitespace-pre-line">
                      {adventure.facilities}
                    </p>
                  </div>
                )}
                {adventure.supervision_info && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B2E2B]">
                      Supervision & Parent/Guardian Requirements
                    </h3>
                    <p className="text-sm text-[#1E2421]/80 mt-1 whitespace-pre-line">
                      {adventure.supervision_info}
                    </p>
                  </div>
                )}
                {adventure.safety_guidelines && (
                  <div>
                    <h3 className="text-sm font-semibold text-[#1B2E2B]">Safety Guidelines</h3>
                    <p className="text-sm text-[#1E2421]/80 mt-1 whitespace-pre-line">
                      {adventure.safety_guidelines}
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Column: Inclusions, Exclusions, Upcoming Dates */}
          <div className="lg:col-span-4 space-y-6">
            {adventure.inclusions && adventure.inclusions.length > 0 && (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                  Inclusions
                </h2>
                <ul className="space-y-2">
                  {adventure.inclusions.map((inc, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[#1E2421]/85">
                      <CheckCircle2 className="h-4 w-4 text-[#3E6B48] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {adventure.exclusions && adventure.exclusions.length > 0 && (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-3">
                <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                  Exclusions
                </h2>
                <ul className="space-y-2">
                  {adventure.exclusions.map((exc, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-[#1E2421]/85">
                      <XCircle className="h-4 w-4 text-[#D96B27] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4">
              <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                Upcoming Scheduled Dates
              </h2>
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-[#1E2421]/75">
                  No upcoming dates are published yet. Enquire via WhatsApp or the Contact page for the next departure.
                </p>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((ev) => {
                    const evSeats = getEventSeatAvailability(ev);
                    return (
                      <div
                        key={ev.id}
                        className="rounded-lg bg-[#F4F5F2] border border-[#CBD5CE] p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-medium text-[#3E6B48]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatEventDate(ev.start_date, ev.end_date)}
                          </span>
                          <span className="uppercase">
                            {evSeats.label || ev.status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#1B2E2B]">{ev.title}</p>
                        <Link
                          href={`/events/${ev.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#D96B27] hover:underline"
                        >
                          View Event & Register <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
