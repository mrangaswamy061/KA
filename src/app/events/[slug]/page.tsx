import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import {
  getPublishedEventBySlug,
  getPublishedEvents,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import {
  getEventCoverImageUrl,
  getEventSeatAvailability,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import {
  buildEventJsonLd,
  buildPageMetadata,
  getSiteBaseUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";
import { formatEventDate, formatINR } from "@/lib/utils/format";
import { EventRegistrationForm } from "@/components/forms/EventRegistrationForm";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";

export const revalidate = 60;

export async function generateStaticParams() {
  const events = await getPublishedEvents();
  return events
    .filter((ev) => ev.category !== "volunteer")
    .map((ev) => ({ slug: ev.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedEventBySlug(slug);
  if (!result) return { title: "Event Not Found" };

  return buildPageMetadata({
    title: result.event.title,
    description: result.event.short_description || result.event.description,
    canonicalPath: `/events/${slug}`,
    imageUrl: getEventCoverImageUrl(
      result.event.category,
      result.event.cover_image_url
    ),
  });
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [result, settings] = await Promise.all([
    getPublishedEventBySlug(slug),
    getWebsiteSettings(),
  ]);

  if (!result) notFound();

  const { event, gallery } = result;
  const dateLabel = formatEventDate(event.start_date, event.end_date);
  const isOpen = event.status === "published";
  const statusLabel = event.status.replace(/_/g, " ");
  const details = resolveEventBookingDetails(event);
  const seats = getEventSeatAvailability(event);

  const mapsHref =
    event.map_url ||
    (event.latitude !== null && event.longitude !== null
      ? `https://www.google.com/maps/search/?api=1&query=${event.latitude},${event.longitude}`
      : null);

  const jsonLd = buildEventJsonLd(event, settings, getSiteBaseUrl(), seats);

  return (
    <div className="pt-24 pb-20 bg-[#F4F5F2]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
        <Link
          href="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#3E6B48] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Events Calendar
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Event Info */}
          <div className="lg:col-span-7 space-y-8">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#CBD5CE] bg-[#CBD5CE]/40">
              <Image
                src={getEventCoverImageUrl(event.category, event.cover_image_url)}
                alt={event.cover_image_alt || event.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>

            <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-[#1B2E2B] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#FFFFFF]">
                  {event.category}
                </span>
                <span className="rounded-full bg-[#F4F5F2] border border-[#CBD5CE] px-3 py-1 text-xs font-semibold uppercase text-[#3E6B48]">
                  {statusLabel}
                </span>
              </div>

              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1B2E2B]">
                {event.title}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#CBD5CE] text-sm">
                <div className="flex items-start gap-2">
                  <Calendar className="h-4 w-4 text-[#3E6B48] mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="text-xs text-[#52615B] block">Dates</span>
                    <span className="font-semibold text-[#1B2E2B]">{dateLabel}</span>
                  </div>
                </div>
                {(event.start_time || event.end_time) && (
                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 text-[#3E6B48] mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="text-xs text-[#52615B] block">Timing</span>
                      <span className="font-semibold text-[#1B2E2B]">
                        {event.start_time || ""}
                        {event.end_time ? ` – ${event.end_time}` : ""}
                      </span>
                    </div>
                  </div>
                )}
                {details.duration && (
                  <div className="flex items-start gap-2">
                    <Clock className="h-4 w-4 text-[#3E6B48] mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="text-xs text-[#52615B] block">Duration</span>
                      <span className="font-semibold text-[#1B2E2B]">{details.duration}</span>
                    </div>
                  </div>
                )}
                {details.difficulty && (
                  <div className="flex items-start gap-2">
                    <Compass className="h-4 w-4 text-[#3E6B48] mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="text-xs text-[#52615B] block">Difficulty</span>
                      <span className="font-semibold text-[#1B2E2B]">{details.difficulty}</span>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-[#3E6B48] mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="text-xs text-[#52615B] block">Location</span>
                    <span className="font-semibold text-[#1B2E2B]">{event.location}</span>
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#D96B27] hover:underline"
                      >
                        Directions on Google Maps
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
                {(event.max_participants || seats.label) && (
                  <div className="flex items-start gap-2">
                    <Users className="h-4 w-4 text-[#3E6B48] mt-0.5" aria-hidden="true" />
                    <div>
                      <span className="text-xs text-[#52615B] block">Seat Availability</span>
                      <span className="font-semibold text-[#1B2E2B]">
                        {seats.label || `Max ${event.max_participants} participants`}
                      </span>
                    </div>
                  </div>
                )}
                {(details.fitnessRequirements || details.ageRequirement) && (
                  <div className="sm:col-span-2 flex items-start gap-2">
                    <Activity className="h-4 w-4 text-[#D96B27] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="text-xs text-[#52615B] block">Fitness & Eligibility</span>
                      <span className="font-semibold text-[#1B2E2B]">
                        {[details.fitnessRequirements, details.ageRequirement]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-[#52615B] font-semibold">
                  Price per person
                </p>
                <p className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                  {formatINR(event.price)}
                </p>
              </div>

              <div className="prose prose-sm max-w-none text-[#1E2421]/85 whitespace-pre-line leading-relaxed">
                {event.description || event.short_description}
              </div>

              {details.safetyGuidelines && (
                <div className="rounded-lg bg-[#F4F5F2] border border-[#CBD5CE] p-4 space-y-1">
                  <h2 className="text-sm font-semibold text-[#1B2E2B] inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#3E6B48]" aria-hidden="true" />
                    Safety Guidelines
                  </h2>
                  <p className="text-sm text-[#1E2421]/80 whitespace-pre-line">
                    {details.safetyGuidelines}
                  </p>
                </div>
              )}

              {event.registration_instructions && (
                <div className="rounded-lg bg-[#F4F5F2] border border-[#CBD5CE] p-4 space-y-1">
                  <h2 className="text-sm font-semibold text-[#1B2E2B]">
                    Registration Instructions
                  </h2>
                  <p className="text-sm text-[#1E2421]/80 whitespace-pre-line">
                    {event.registration_instructions}
                  </p>
                </div>
              )}
            </div>

            {details.itinerary.length > 0 && (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-8 space-y-5">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                  Detailed Itinerary
                </h2>
                <div className="space-y-4">
                  {details.itinerary.map((step, i) => (
                    <div key={i} className="border-l-2 border-[#D96B27] pl-4 space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#3E6B48]">
                        {step.day}
                      </p>
                      <h3 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
                        {step.title}
                      </h3>
                      <p className="text-sm text-[#1E2421]/80 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="pt-4 border-t border-[#CBD5CE]/80 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs sm:text-sm text-[#52615B]">
                    {isOpen
                      ? "Ready to join this departure? Book your seat below."
                      : "Registration is closed for this batch. Enquire for upcoming dates."}
                  </p>
                  {isOpen ? (
                    <a
                      href="#register"
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D96B27] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
                    >
                      Book Adventure
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1B2E2B] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] transition-colors"
                    >
                      Enquire for Next Dates
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            )}

            {(details.inclusions.length > 0 || details.exclusions.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {details.inclusions.length > 0 && (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-3">
                    <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                      Inclusions
                    </h2>
                    <ul className="space-y-2">
                      {details.inclusions.map((inc, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-[#1E2421]/85">
                          <CheckCircle2 className="h-4 w-4 text-[#3E6B48] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {details.exclusions.length > 0 && (
                  <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-3">
                    <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                      Exclusions
                    </h2>
                    <ul className="space-y-2">
                      {details.exclusions.map((exc, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-[#1E2421]/85">
                          <XCircle className="h-4 w-4 text-[#D96B27] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{exc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {gallery.map((img) => (
                  <div
                    key={img.id}
                    className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#CBD5CE]"
                  >
                    <Image
                      src={img.image_url}
                      alt={img.alt_text || event.title}
                      fill
                      sizes="(max-width: 640px) 50vw, 20vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Dual Registration */}
          <div id="register" className="lg:col-span-5 space-y-6">
            <EventRegistrationForm
              eventId={event.id}
              eventTitle={event.title}
              eventDate={dateLabel}
              isVolunteer={event.category === "volunteer"}
              isOpenForRegistration={isOpen}
              statusLabel={statusLabel}
              remainingSeats={seats.remainingSeats}
              seatLabel={seats.label}
              whatsappNumber={settings.whatsapp_number}
            />

            {isOpen && (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-3">
                <h2 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
                  Prefer WhatsApp?
                </h2>
                <WhatsAppButton
                  whatsappNumber={settings.whatsapp_number}
                  eventName={event.title}
                  eventDate={dateLabel}
                  className="w-full"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
