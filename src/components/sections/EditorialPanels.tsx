import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Leaf,
  ShieldCheck,
  Trees,
  Users,
} from "lucide-react";
import type { EventRecord, TrekLeader } from "@/types/database";
import { formatEventDate } from "@/lib/utils/format";
import { SafeImage } from "@/components/ui/SafeImage";

const CONSERVATION_PILLARS = [
  {
    icon: Leaf,
    title: "Trail & Plastic Cleanups",
    detail:
      "Regular volunteer sweeps removing non-biodegradable litter from ridges and stream banks.",
  },
  {
    icon: Trees,
    title: "Native Sapling Drives",
    detail:
      "Community-led planting of indigenous shola and forest species to restore habitats.",
  },
  {
    icon: ShieldCheck,
    title: "Zero-Plastic Eco-Ethics",
    detail:
      "Reusable gear, waste segregation, and Leave-No-Trace education across every batch.",
  },
];

const GUIDE_STANDARDS = [
  {
    icon: ShieldCheck,
    title: "First-Aid & Trail Safety",
    detail:
      "First-aid kits, sweep-and-lead coordination, and clear emergency protocols.",
  },
  {
    icon: Compass,
    title: "Western Ghats Expertise",
    detail:
      "Local terrain knowledge, seasonal weather tracking, permits, and ecology.",
  },
  {
    icon: Users,
    title: "Small, Unhurried Batches",
    detail:
      "Supportive pacing for both first-time trekkers and experienced hikers.",
  },
];

export function VolunteerEventCard({
  event,
  variant = "vertical",
  surfaceClass = "bg-[#FFFFFF]",
}: {
  event: EventRecord;
  variant?: "vertical" | "horizontal";
  surfaceClass?: string;
}) {
  const isHorizontal = variant === "horizontal";

  return (
    <article
      className={`group overflow-hidden rounded-2xl ${surfaceClass} border border-black/[0.07] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_16px_38px_-14px_rgba(11,34,25,0.2)] transition-all ${
        isHorizontal ? "grid grid-cols-1 sm:grid-cols-12 w-full" : "flex flex-col"
      }`}
    >
      <div
        className={`relative bg-[#E5E8E6] overflow-hidden ${
          isHorizontal
            ? "sm:col-span-5 aspect-[16/10] sm:aspect-auto sm:min-h-[260px]"
            : "aspect-[16/10]"
        }`}
      >
        <SafeImage
          src={event.cover_image_url}
          fallbackSrc="/images/volunteer-cleanup.jpg"
          alt={event.cover_image_alt || event.title}
          fill
          loading="lazy"
          sizes={
            isHorizontal
              ? "(max-width: 640px) 100vw, 30vw"
              : "(max-width: 768px) 100vw, 33vw"
          }
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B2219] shadow-xs">
          Volunteer Drive
        </span>
      </div>
      <div
        className={`flex flex-1 flex-col justify-between p-5 space-y-4 ${
          isHorizontal ? "sm:col-span-7 sm:p-6" : ""
        }`}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#55615B]">
            <span className="text-[#E04F16]">
              {formatEventDate(event.start_date, event.end_date)}
            </span>
            {event.max_participants && (
              <span>· Up to {event.max_participants} volunteers</span>
            )}
          </div>
          <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#0B2219] leading-snug">
            <Link
              href={`/volunteers/${event.slug}`}
              className="hover:text-[#E04F16] transition-colors"
            >
              {event.title}
            </Link>
          </h3>
          <p className="text-xs text-[#55615B]">
            {event.location.replace(/,([^\s])/g, ", $1")}
          </p>
          <p className="text-sm text-[#55615B] leading-relaxed line-clamp-2">
            {event.short_description}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-black/[0.06] mt-auto">
          <Link
            href={`/volunteers/${event.slug}`}
            className="inline-flex h-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] px-4 text-xs font-semibold text-[#0B2219] hover:border-[#0B2219]/25 transition-colors"
          >
            Details
          </Link>
          <Link
            href={`/volunteers/${event.slug}#register`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#E04F16] px-5 text-xs font-bold text-white hover:bg-[#C6400C] transition-colors"
          >
            Join Drive
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ConservationCommitmentsPanel({
  showFooterLink = true,
  surfaceClass = "bg-[#FFFFFF]",
}: {
  showFooterLink?: boolean;
  surfaceClass?: string;
}) {
  return (
    <aside
      className={`w-full rounded-2xl ${surfaceClass} border border-black/[0.07] p-5 sm:p-6 flex flex-col justify-between gap-5`}
    >
      <div className="space-y-4">
        <div className="space-y-0.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#E04F16]">
            How We Give Back
          </p>
          <h3 className="font-editorial text-lg font-bold text-[#0B2219]">
            Conservation in Action
          </h3>
        </div>
        <ul className="space-y-3.5">
          {CONSERVATION_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECF4F0] text-[#0B2219]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#0B2219]">{item.title}</p>
                  <p className="text-xs text-[#55615B] leading-relaxed">{item.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {showFooterLink && (
        <div className="pt-3 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2219] hover:text-[#E04F16] transition-colors"
          >
            Co-host a Cleanup <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/collaborations"
            className="text-xs font-medium text-[#55615B] hover:text-[#0B2219] hover:underline"
          >
            CSR Partnerships
          </Link>
        </div>
      )}
    </aside>
  );
}

export function TrekLeaderCard({
  leader,
  variant = "vertical",
  headingLevel = "h3",
}: {
  leader: TrekLeader;
  variant?: "vertical" | "horizontal";
  headingLevel?: "h2" | "h3";
}) {
  const isHorizontal = variant === "horizontal";
  const Heading = headingLevel;

  return (
    <article
      className={`group overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/[0.07] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_16px_38px_-14px_rgba(11,34,25,0.2)] transition-all ${
        isHorizontal ? "grid grid-cols-1 sm:grid-cols-12 w-full" : "flex flex-col"
      }`}
    >
      <div
        className={`relative bg-[#E5E8E6] overflow-hidden ${
          isHorizontal
            ? "sm:col-span-5 aspect-[16/10] sm:aspect-auto sm:min-h-[240px]"
            : "aspect-[4/3]"
        }`}
      >
        {leader.avatar_url ? (
          <SafeImage
            src={leader.avatar_url}
            fallbackSrc="/images/intro-trail.jpg"
            alt={leader.avatar_alt || leader.full_name}
            fill
            loading="lazy"
            sizes={
              isHorizontal
                ? "(max-width: 640px) 100vw, 25vw"
                : "(max-width: 768px) 100vw, 33vw"
            }
            className="object-cover object-[50%_18%] transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[#ECF4F0] text-[#0B2219] font-editorial text-3xl font-bold">
            {leader.full_name.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>
      <div
        className={`p-5 space-y-2.5 flex-1 flex flex-col justify-between ${
          isHorizontal ? "sm:col-span-7 sm:p-6" : ""
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {leader.experience && (
              <span className="inline-flex items-center rounded-full bg-[#ECF4F0] px-2.5 py-0.5 text-[10px] font-bold text-[#0B2219]">
                {/^\d+\+?$/.test(leader.experience.trim())
                  ? `${leader.experience.trim()} yrs exp`
                  : leader.experience}
              </span>
            )}
          </div>
          <Heading className="font-editorial text-lg sm:text-xl font-bold text-[#0B2219]">
            <Link
              href={`/trek-leaders/${leader.slug}`}
              className="hover:text-[#E04F16] transition-colors"
            >
              {leader.full_name}
            </Link>
          </Heading>
          {leader.specialisation && (
            <p className="text-xs font-semibold text-[#E04F16]">
              {leader.specialisation}
            </p>
          )}
          <p className="text-sm text-[#55615B] leading-relaxed line-clamp-3">
            {leader.bio}
          </p>
        </div>
        <div className="pt-3 border-t border-black/[0.06] mt-auto">
          <Link
            href={`/trek-leaders/${leader.slug}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2219] hover:text-[#E04F16] transition-colors"
          >
            View Profile <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function GuideStandardsPanel() {
  return (
    <aside className="w-full rounded-2xl bg-[#FFFFFF] border border-black/[0.07] p-5 sm:p-6 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="space-y-0.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#E04F16]">
            Safety &amp; Standards
          </p>
          <h3 className="font-editorial text-lg font-bold text-[#0B2219]">
            Every Batch Led With Care
          </h3>
        </div>
        <ul className="space-y-3.5">
          {GUIDE_STANDARDS.map((std) => {
            const Icon = std.icon;
            return (
              <li key={std.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B2219] text-white">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#0B2219]">{std.title}</p>
                  <p className="text-xs text-[#55615B] leading-relaxed">{std.detail}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="pt-3 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/treks"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#E04F16] hover:underline"
        >
          Browse Guided Treks <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          href="/contact"
          className="text-xs font-medium text-[#55615B] hover:text-[#0B2219] hover:underline"
        >
          Safety Protocols
        </Link>
      </div>
    </aside>
  );
}
