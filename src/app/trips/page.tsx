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
  title: "Trips",
  description:
    "Discover coastal escapes, scenic journeys, and curated nature trips with Kaggadu Adventures.",
  canonicalPath: "/trips",
  imageUrl: "/images/category-trips.jpg",
});

export default async function TripsPage() {
  const [trips, upcomingEvents, settings] = await Promise.all([
    getPublishedAdventures("trip"),
    getPublishedEvents({ category: "trip", upcomingOnly: true }),
    getWebsiteSettings(),
  ]);

  return (
    <div className="pt-28 pb-20 bg-[#F4F5F2]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
            Coastal & Scenic Escapes
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1B2E2B]">
            Trips
          </h1>
          <p className="text-base text-[#1E2421]/80 leading-relaxed">
            Discover beautiful destinations, coastal escapes and unforgettable journeys with curated travel arrangements and accommodation.
          </p>
        </div>

        <AdventureDirectory
          category="trip"
          adventures={trips}
          upcomingEvents={upcomingEvents}
          whatsappNumber={settings.whatsapp_number}
          todayIso={getIstTodayDateString()}
          emptyTitle="Trips will be published here soon"
          emptyDescription="New coastal and countryside trips are being curated. Reach out via Contact Us for custom group trips."
        />
      </div>
    </div>
  );
}
