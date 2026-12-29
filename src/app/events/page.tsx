import type { Metadata } from "next";
import { getPublishedEvents, getWebsiteSettings } from "@/lib/services/public-data";
import { getPublishedOffers } from "@/lib/services/offers";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { EventCalendar } from "@/components/calendar/EventCalendar";
import { DecathlonGearCallout } from "@/components/sections/DecathlonGearBanner";
import { OfferZoneSection } from "@/components/sections/OfferZoneSection";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Upcoming Events",
  description:
    "Browse the Kaggadu Adventures event calendar for upcoming treks, trips, camping departures, kids programs, and conservation volunteer drives.",
  canonicalPath: "/events",
  imageUrl: "/images/hero-western-ghats.jpg",
});

export default async function EventsPage() {
  const [events, settings, activeOffers] = await Promise.all([
    getPublishedEvents({ upcomingOnly: true }),
    getWebsiteSettings(),
    getPublishedOffers(),
  ]);

  return (
    <div className="pt-[72px] sm:pt-[88px] pb-20 md:pb-12 bg-[#F6F7F6]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="max-w-2xl space-y-1.5 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
            Calendar &amp; Departures
          </p>
          <h1 className="font-editorial text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.08] font-extrabold text-[#0B2219]">
            Upcoming Events
          </h1>
          <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
            Pick a highlighted date to browse scheduled treks, trips, camps, kids programs, and volunteer drives.
          </p>
        </div>

        <OfferZoneSection
          offers={activeOffers}
          whatsappNumber={settings.whatsapp_number}
          compact
        />

        <EventCalendar
          events={events}
          whatsappNumber={settings.whatsapp_number}
        />

        <DecathlonGearCallout compact />
      </div>
    </div>
  );
}
