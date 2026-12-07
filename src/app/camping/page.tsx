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
  title: "Camping",
  description:
    "Experience peaceful nights, campfires, and curated outdoor camping packages with Kaggadu Adventures.",
  canonicalPath: "/camping",
  imageUrl: "/images/category-camping.jpg",
});

export default async function CampingPage() {
  const [camping, upcomingEvents, settings] = await Promise.all([
    getPublishedAdventures("camping"),
    getPublishedEvents({ category: "camping", upcomingOnly: true }),
    getWebsiteSettings(),
  ]);

  return (
    <div className="pt-28 pb-20 bg-[#F4F5F2]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
            Under the Open Sky
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1B2E2B]">
            Camping
          </h1>
          <p className="text-base text-[#1E2421]/80 leading-relaxed">
            Experience peaceful nights, campfires and the beauty of the outdoors with thoughtfully managed tented stays and nature activities.
          </p>
        </div>

        <AdventureDirectory
          category="camping"
          adventures={camping}
          upcomingEvents={upcomingEvents}
          whatsappNumber={settings.whatsapp_number}
          todayIso={getIstTodayDateString()}
          emptyTitle="Camping packages will be published here soon"
          emptyDescription="We are preparing seasonal camping experiences. Contact us for private or group camp enquiries."
        />
      </div>
    </div>
  );
}
