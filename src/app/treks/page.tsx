import type { Metadata } from "next";
import {
  getPublishedAdventures,
  getPublishedEvents,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import { getIstTodayDateString } from "@/lib/utils/format";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { AdventureDirectory } from "@/components/adventure-cards/AdventureDirectory";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Treks",
  description:
    "Explore guided mountain treks across the Western Ghats with Kaggadu Adventures. View difficulty, distance, elevation, itinerary, and upcoming dates.",
  canonicalPath: "/treks",
  imageUrl: "/images/category-treks.jpg",
});

export default async function TreksPage() {
  const [treks, upcomingEvents, settings] = await Promise.all([
    getPublishedAdventures("trek"),
    getPublishedEvents({ category: "trek", upcomingOnly: true }),
    getWebsiteSettings(),
  ]);

  return (
    <div className="pt-[72px] sm:pt-[88px] pb-20 md:pb-12 bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="max-w-2xl space-y-1.5 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
            Mountain Trails &amp; Peaks
          </p>
          <h1 className="font-editorial text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.08] font-extrabold text-[#0B2219]">
            Treks
          </h1>
          <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
            Explore guided mountain trails, peaks, and misty ridges across the Western Ghats.
          </p>
        </div>

        <AdventureDirectory
          category="trek"
          adventures={treks}
          upcomingEvents={upcomingEvents}
          whatsappNumber={settings.whatsapp_number}
          todayIso={getIstTodayDateString()}
          emptyTitle="Treks will be published here soon"
          emptyDescription="Our team is finalizing upcoming trekking itineraries. Contact us or check the Events Calendar for the next scheduled departures."
        />
      </div>
    </div>
  );
}
