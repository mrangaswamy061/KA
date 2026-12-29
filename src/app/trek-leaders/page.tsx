import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { getPublishedTrekLeaders } from "@/lib/services/public-data";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  GuideStandardsPanel,
  TrekLeaderCard,
} from "@/components/sections/EditorialPanels";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Trek Leaders",
  description:
    "Meet the experienced trek leaders and outdoor guides behind Kaggadu Adventures.",
  canonicalPath: "/trek-leaders",
  imageUrl: "/images/intro-trail.jpg",
});

export default async function TrekLeadersPage() {
  const leaders = await getPublishedTrekLeaders();

  return (
    <div className="pt-[72px] sm:pt-[88px] pb-20 md:pb-12 bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        <div className="max-w-2xl space-y-1.5 pt-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
            The People Behind the Journey
          </p>
          <h1 className="font-editorial text-[clamp(1.85rem,4vw,2.75rem)] leading-[1.08] font-extrabold text-[#0B2219]">
            Trek Leaders
          </h1>
          <p className="text-sm sm:text-base text-[#55615B] leading-relaxed">
            Experienced local guides committed to trail safety, ecology, and unforgettable group journeys.
          </p>
        </div>

        {leaders.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-10 text-center space-y-3">
            <Sparkles className="h-8 w-8 mx-auto text-[#0B2219]" aria-hidden="true" />
            <h2 className="font-editorial text-2xl font-semibold text-[#0B2219]">
              Leader profiles coming soon
            </h2>
            <p className="text-sm text-[#526058] max-w-md mx-auto">
              Verified trek leader profiles will appear here once published by the Kaggadu Adventures team.
            </p>
          </div>
        ) : leaders.length === 1 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex">
              <TrekLeaderCard
                leader={leaders[0]}
                variant="horizontal"
                headingLevel="h2"
              />
            </div>
            <div className="lg:col-span-5 flex">
              <GuideStandardsPanel />
            </div>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-8 ${
              leaders.length === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {leaders.map((leader) => (
              <TrekLeaderCard
                key={leader.id}
                leader={leader}
                headingLevel="h2"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
