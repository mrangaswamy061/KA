import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";
import {
  getPublishedEventBySlug,
  getPublishedEvents,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import { getEventSeatAvailability } from "@/lib/events/weekend";
import {
  buildEventJsonLd,
  buildPageMetadata,
  getSiteBaseUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";
import { formatEventDate } from "@/lib/utils/format";
import { EventRegistrationForm } from "@/components/forms/EventRegistrationForm";
import { SafeImage } from "@/components/ui/SafeImage";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";

export const revalidate = 60;

export async function generateStaticParams() {
  const events = await getPublishedEvents({ category: "volunteer" });
  return events.map((ev) => ({ slug: ev.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedEventBySlug(slug);
  if (!result || result.event.category !== "volunteer") {
    return { title: "Volunteer Event Not Found" };
  }

  return buildPageMetadata({
    title: result.event.title,
    description: result.event.short_description || result.event.description,
    canonicalPath: `/volunteers/${slug}`,
    imageUrl: result.event.cover_image_url || "/images/volunteer-cleanup.jpg",
  });
}

export default async function VolunteerDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [result, settings] = await Promise.all([
    getPublishedEventBySlug(slug),
    getWebsiteSettings(),
  ]);

  if (!result || result.event.category !== "volunteer") notFound();

  const { event } = result;
  const dateLabel = formatEventDate(event.start_date, event.end_date);
  const isOpen = event.status === "published";
  const seats = getEventSeatAvailability(event);
  const volunteerJsonLd = buildEventJsonLd(
    event,
    settings,
    getSiteBaseUrl(),
    seats
  );

  return (
    <div className="pt-20 sm:pt-24 pb-20 bg-[#F6F7F6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(volunteerJsonLd) }}
      />
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <Link
          href="/volunteers"
          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 text-sm font-medium text-[#0B2219] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Volunteers Program
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-black/5 bg-[#1A241F]/10 shadow-sm">
              <SafeImage
                src={event.cover_image_url || "/images/volunteer-cleanup.jpg"}
                fallbackSrc="/images/volunteer-cleanup.jpg"
                alt={event.cover_image_alt || event.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>

            <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 sm:p-8 space-y-4">
              <h1 className="font-editorial text-[clamp(1.65rem,4.5vw,2.25rem)] leading-tight font-semibold text-[#0B2219]">
                {event.title}
              </h1>
              <div className="flex flex-wrap gap-4 text-sm text-[#0B2219]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {dateLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {event.location.replace(/,([^\s])/g, ", $1")}
                </span>
              </div>
              <p className="text-base text-[#1A241F]/85 whitespace-pre-line leading-relaxed">
                {event.description || event.short_description}
              </p>
            </div>
          </div>

          <div id="register" className="lg:col-span-5 space-y-6 scroll-mt-24">
            <EventRegistrationForm
              eventId={event.id}
              eventTitle={event.title}
              eventDate={dateLabel}
              price={event.price}
              registrationInstructions={event.registration_instructions}
              isVolunteer
              isOpenForRegistration={isOpen}
              statusLabel={event.status.replace(/_/g, " ")}
              remainingSeats={seats.remainingSeats}
              seatLabel={seats.label}
              whatsappNumber={settings.whatsapp_number}
            />
            {isOpen && (
              <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6">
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
