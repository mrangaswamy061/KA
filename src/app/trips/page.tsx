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
    <div className="pt-[72px] sm:pt-[88px] pb-20 md:pb-12 bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="max-w-2xl space-y-1.5 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
            Coastal &amp; Scenic Escapes
          </p>
          <h1 className="font-editorial text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.08] font-extrabold text-[#0B2219]">
            Trips
          </h1>
          <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
            Curated coastal escapes, heritage stops, and scenic weekend journeys.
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
