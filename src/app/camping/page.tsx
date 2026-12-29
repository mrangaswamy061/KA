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
    <div className="pt-[72px] sm:pt-[88px] pb-20 md:pb-12 bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="max-w-2xl space-y-1.5 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
            Under the Open Sky
          </p>
          <h1 className="font-editorial text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.08] font-extrabold text-[#0B2219]">
            Camping
          </h1>
          <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
            Peaceful nights, campfires, stargazing, and guided forest tent stays.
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
