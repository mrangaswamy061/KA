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
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-20 bg-[#FAF9F6]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
            Under the Open Sky
          </p>
          <h1 className="font-editorial text-[clamp(2rem,4.5vw,3rem)] leading-[1.1] font-semibold text-[#0f291e]">
            Camping
          </h1>
          <p className="text-base text-[#526058] leading-relaxed">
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
