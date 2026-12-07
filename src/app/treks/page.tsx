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
    <div className="pt-28 pb-20 bg-[#F4F5F2]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
            Mountain Trails & Peaks
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1B2E2B]">
            Treks
          </h1>
          <p className="text-base text-[#1E2421]/80 leading-relaxed">
            Explore mountain trails, peaks and hidden landscapes across the Western Ghats with safety-first itineraries and experienced leadership.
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
