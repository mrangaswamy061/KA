import type { Metadata } from "next";
import { getPublishedEvents, getWebsiteSettings } from "@/lib/services/public-data";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { EventCalendar } from "@/components/calendar/EventCalendar";
import { DecathlonGearCallout } from "@/components/sections/DecathlonGearBanner";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Upcoming Events",
  description:
    "Browse the Kaggadu Adventures event calendar for upcoming treks, trips, camping departures, kids programs, and conservation volunteer drives.",
  canonicalPath: "/events",
  imageUrl: "/images/hero-western-ghats.jpg",
});

export default async function EventsPage() {
  const [events, settings] = await Promise.all([
    getPublishedEvents({ upcomingOnly: true }),
    getWebsiteSettings(),
  ]);

  return (
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-20 bg-[#FAF9F6]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
            Calendar & Departures
          </p>
          <h1 className="font-editorial text-[clamp(2rem,4.5vw,3rem)] leading-[1.1] font-semibold text-[#0f291e]">
            Upcoming Events
          </h1>
          <p className="text-base text-[#526058] leading-relaxed">
            Explore scheduled treks, coastal trips, overnight camps, kids’ nature sessions, and volunteer conservation drives. Select any highlighted date to view details and register.
          </p>
        </div>

        <EventCalendar
          events={events}
          whatsappNumber={settings.whatsapp_number}
        />

        <DecathlonGearCallout compact />
      </div>
    </div>
  );
}
