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
    <div className="pt-28 pb-20 bg-[#F4F5F2]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
            Outdoor Learning & Nature Discovery
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1B2E2B]">
            For Kids
          </h1>
          <p className="text-base text-[#1E2421]/80 leading-relaxed">
            Introduce children to nature through guided outdoor learning and adventure programs with clear age eligibility and parent/guardian guidelines.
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
