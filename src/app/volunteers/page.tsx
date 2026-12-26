import type { Metadata } from "next";
import Link from "next/link";
import { Leaf, ArrowRight, ShieldCheck, Trees } from "lucide-react";
import { getPublishedEvents } from "@/lib/services/public-data";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { formatEventDate, getIstTodayDateString } from "@/lib/utils/format";
import { SafeImage } from "@/components/ui/SafeImage";
import {
  ConservationCommitmentsPanel,
  VolunteerEventCard,
} from "@/components/sections/EditorialPanels";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Volunteers Program",
  description:
    "Join Kaggadu Adventures volunteer drives — plastic cleanup drives, trek trail cleanups, nature conservation, and environmental awareness initiatives.",
  canonicalPath: "/volunteers",
  imageUrl: "/images/volunteer-cleanup.jpg",
});

export default async function VolunteersPage() {
  const volunteerEvents = await getPublishedEvents({ category: "volunteer" });
  const today = getIstTodayDateString();
  const upcoming = volunteerEvents.filter((e) => e.start_date >= today);
  const past = volunteerEvents.filter((e) => e.start_date < today);

  return (
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-20 bg-[#FAF9F6]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
              Give Back to Nature
            </p>
            <h1 className="font-editorial text-[clamp(2rem,4.5vw,3rem)] leading-[1.1] font-semibold text-[#0f291e]">
              Volunteers Program
            </h1>
            <p className="text-base text-[#526058] leading-relaxed max-w-2xl">
              Be part of something meaningful. Our volunteer community organizes plastic cleanup drives, trek trail conservation, native sapling plantations, and environmental awareness sessions across the Western Ghats.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF] border border-black/10 px-3.5 py-1.5 text-xs font-semibold text-[#0f291e]">
                <Leaf className="h-3.5 w-3.5 text-[#0f291e]" aria-hidden="true" />
                Trail Cleanups
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF] border border-black/10 px-3.5 py-1.5 text-xs font-semibold text-[#0f291e]">
                <Trees className="h-3.5 w-3.5 text-[#0f291e]" aria-hidden="true" />
                Native Sapling Drives
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF] border border-black/10 px-3.5 py-1.5 text-xs font-semibold text-[#0f291e]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                Zero-Plastic Ethics
              </span>
            </div>
          </div>
          <div className="lg:col-span-5 relative aspect-[4/3] overflow-hidden rounded-2xl border border-black/5 bg-[#E3E6E2]/40 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]">
            <SafeImage
              src="/images/intro-trail.jpg"
              fallbackSrc="/images/volunteer-cleanup.jpg"
              alt="Misty Western Ghats mountain trail protected by community conservation drives"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Upcoming Drives */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-editorial text-[clamp(1.6rem,3.2vw,2.2rem)] leading-[1.15] font-semibold text-[#0f291e]">
              Upcoming Volunteer Initiatives
            </h2>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0f291e] hover:underline"
            >
              Propose a Community Drive <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-8 text-center space-y-3">
              <Leaf className="h-8 w-8 mx-auto text-[#0f291e]" aria-hidden="true" />
              <p className="font-editorial text-xl font-semibold text-[#0f291e]">
                No upcoming volunteer drives scheduled right now
              </p>
              <p className="text-sm text-[#526058] max-w-lg mx-auto">
                New trail cleanup and conservation drives are posted here as soon as dates are confirmed. Reach out if your group wants to co-host a cleanup.
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#b8431d] hover:underline"
              >
                Volunteer Enquiry <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : upcoming.length === 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 flex">
                <VolunteerEventCard
                  event={upcoming[0]}
                  variant="horizontal"
                  surfaceClass="bg-[#FFFFFF]"
                />
              </div>
              <div className="lg:col-span-5 flex">
                <ConservationCommitmentsPanel surfaceClass="bg-[#FFFFFF]" />
              </div>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-6 ${
                upcoming.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
              }`}
            >
              {upcoming.map((ev) => (
                <VolunteerEventCard
                  key={ev.id}
                  event={ev}
                  surfaceClass="bg-[#FFFFFF]"
                />
              ))}
            </div>
          )}
        </section>

        {/* Past Highlights */}
        {past.length > 0 && (
          <section className="space-y-6">
            <h2 className="font-editorial text-[clamp(1.6rem,3.2vw,2.2rem)] leading-[1.15] font-semibold text-[#0f291e]">
              Past Event Highlights
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {past.map((ev) => (
                <article
                  key={ev.id}
                  className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 space-y-2"
                >
                  <p className="text-xs text-[#526058]">
                    {formatEventDate(ev.start_date, ev.end_date)} • {ev.location.replace(/,([^\s])/g, ", $1")}
                  </p>
                  <h3 className="font-editorial text-xl font-semibold text-[#0f291e]">
                    {ev.title}
                  </h3>
                  <p className="text-sm text-[#526058]">{ev.short_description}</p>
                  <Link
                    href={`/volunteers/${ev.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f291e] hover:underline pt-1"
                  >
                    Read Summary <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
