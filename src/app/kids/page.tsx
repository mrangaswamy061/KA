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
  title: "For Kids",
  description:
    "Guided outdoor learning, nature exploration, and child-friendly adventure programs by Kaggadu Adventures.",
  canonicalPath: "/kids",
  imageUrl: "/images/category-kids.jpg",
});

export default async function KidsPage() {
  const [kidsPrograms, upcomingEvents, settings] = await Promise.all([
    getPublishedAdventures("kids"),
    getPublishedEvents({ category: "kids", upcomingOnly: true }),
    getWebsiteSettings(),
  ]);

  return (
    <div className="pt-[72px] sm:pt-[88px] pb-20 md:pb-12 bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="max-w-2xl space-y-1.5 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
            Outdoor Learning &amp; Nature Discovery
          </p>
          <h1 className="font-editorial text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.08] font-extrabold text-[#0B2219]">
            For Kids
          </h1>
          <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
            Safe, hands-on nature discovery and outdoor adventure camps for young explorers.
          </p>
        </div>

        <AdventureDirectory
          category="kids"
          adventures={kidsPrograms}
          upcomingEvents={upcomingEvents}
          whatsappNumber={settings.whatsapp_number}
          todayIso={getIstTodayDateString()}
          emptyTitle="Kids programs will be published here soon"
          emptyDescription="Upcoming nature camps and outdoor learning sessions for children will appear here once published. Contact us for school or family enquiries."
        />
      </div>
    </div>
  );
}
