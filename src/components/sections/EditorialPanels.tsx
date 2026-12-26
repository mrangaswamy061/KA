import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Compass,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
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
      "Regular volunteer sweeps removing non-biodegradable litter from Western Ghats ridges and stream banks.",
  },
  {
    icon: Trees,
    title: "Native Sapling Drives",
    detail:
      "Community-led planting and care of indigenous shola and forest species to restore fragile habitats.",
  },
  {
    icon: ShieldCheck,
    title: "Zero-Plastic Eco-Ethics",
    detail:
      "Reusable gear, waste segregation, and Leave-No-Trace education across every batch we lead.",
  },
];

const GUIDE_STANDARDS = [
  {
    icon: ShieldCheck,
    title: "First-Aid & Trail Safety",
    detail:
      "Equipped with trail first-aid kits, sweep-and-lead coordination, and clear emergency protocols.",
  },
  {
    icon: Compass,
    title: "Western Ghats Expertise",
    detail:
      "Deep familiarity with local terrain, seasonal weather shifts, forest permits, and flora & fauna.",
  },
  {
    icon: Users,
    title: "Inclusive, Unhurried Pacing",
    detail:
      "Small curated batches so first-time trekkers and seasoned hikers alike feel supported on every climb.",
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
      className={`overflow-hidden rounded-2xl ${surfaceClass} border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] transition-all hover:shadow-[0_12px_32px_-12px_rgba(23,23,23,0.14)] ${
        isHorizontal ? "grid grid-cols-1 sm:grid-cols-12" : "flex flex-col"
      }`}
    >
      <div
        className={`relative bg-[#E3E6E2]/60 ${
          isHorizontal
            ? "sm:col-span-5 aspect-[4/3] sm:aspect-auto sm:min-h-[280px]"
            : "aspect-[4/3]"
        }`}
      >
        <SafeImage
          src={event.cover_image_url}
          fallbackSrc="/images/volunteer-cleanup.jpg"
          alt={event.cover_image_alt || event.title}
          fill
          loading="eager"
          sizes={
            isHorizontal
              ? "(max-width: 640px) 100vw, 30vw"
              : "(max-width: 768px) 100vw, 33vw"
          }
          className="object-cover"
        />
        <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#0f291e]/90 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
          Community Drive
        </span>
      </div>
      <div
        className={`flex flex-1 flex-col justify-between p-6 space-y-4 ${
          isHorizontal ? "sm:col-span-7 sm:p-7" : ""
        }`}
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#0f291e]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatEventDate(event.start_date, event.end_date)}
            </span>
            {event.max_participants && (
              <span className="inline-flex items-center gap-1 text-[#0f291e]">
                <Users className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                Up to {event.max_participants} volunteers
              </span>
            )}
          </div>
          <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e] leading-snug">
            <Link
              href={`/volunteers/${event.slug}`}
              className="hover:text-[#0f291e] transition-colors"
            >
              {event.title}
            </Link>
          </h3>
          <p className="text-xs text-[#526058] flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#0f291e] shrink-0" aria-hidden="true" />
            {event.location.replace(/,([^\s])/g, ", $1")}
          </p>
          <p className="text-sm text-[#1A241F]/80 leading-relaxed line-clamp-3">
            {event.short_description}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 pt-3 border-t border-black/5">
          <Link
            href={`/volunteers/${event.slug}`}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-4 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
          >
            View Details
          </Link>
          <Link
            href={`/volunteers/${event.slug}#register`}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-[#b8431d] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
          >
            Register as Volunteer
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
      className={`rounded-2xl ${surfaceClass} border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-7 flex flex-col justify-between gap-5`}
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0f291e]">
            How We Give Back
          </p>
          <h3 className="font-editorial text-xl font-semibold text-[#0f291e]">
            Conservation in Action
          </h3>
        </div>
        <ul className="space-y-4">
          {CONSERVATION_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f291e]/10 text-[#0f291e]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#0f291e]">{item.title}</p>
                  <p className="text-xs text-[#526058] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {showFooterLink && (
        <div className="pt-3 border-t border-black/5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-[#0f291e] hover:underline"
          >
            Co-host a Group Cleanup <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/collaborations"
            className="inline-flex min-h-[44px] sm:min-h-0 items-center text-xs font-medium text-[#526058] hover:text-[#0f291e] hover:underline"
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
      className={`overflow-hidden rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] transition-all hover:shadow-[0_12px_32px_-12px_rgba(23,23,23,0.14)] ${
        isHorizontal ? "grid grid-cols-1 sm:grid-cols-12" : "flex flex-col"
      }`}
    >
      <div
        className={`relative bg-[#E3E6E2]/60 ${
          isHorizontal
            ? "sm:col-span-5 aspect-[4/3] sm:aspect-auto sm:min-h-[260px]"
            : "aspect-[4/3]"
        }`}
      >
        {leader.avatar_url ? (
          <SafeImage
            src={leader.avatar_url}
            fallbackSrc="/images/intro-trail.jpg"
            alt={leader.avatar_alt || leader.full_name}
            fill
            loading="eager"
            sizes={
              isHorizontal
                ? "(max-width: 640px) 100vw, 25vw"
                : "(max-width: 768px) 100vw, 33vw"
            }
            className="object-cover object-[50%_18%]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[#E3E6E2]/40 text-[#0f291e]">
            <Sparkles className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
      </div>
      <div
        className={`p-6 space-y-3 flex-1 flex flex-col justify-between ${
          isHorizontal ? "sm:col-span-7 sm:p-7" : ""
        }`}
      >
        <div className="space-y-2">
          <Heading className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
            <Link
              href={`/trek-leaders/${leader.slug}`}
              className="hover:text-[#0f291e] transition-colors"
            >
              {leader.full_name}
            </Link>
          </Heading>
          {leader.specialisation && (
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f291e]">
              {leader.specialisation}
            </p>
          )}
          {leader.experience && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF9F6] border border-black/10 px-3 py-0.5 text-xs text-[#0f291e] font-medium">
              Experience: {leader.experience}
            </p>
          )}
          <p className="text-sm text-[#526058] leading-relaxed line-clamp-4">
            {leader.bio}
          </p>
        </div>
        <div className="pt-3 border-t border-black/5">
          <Link
            href={`/trek-leaders/${leader.slug}`}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-sm font-semibold text-[#0f291e] hover:underline"
          >
            View Leader Profile <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function GuideStandardsPanel() {
  return (
    <aside className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-7 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0f291e]">
            Trail Leadership Standards
          </p>
          <h3 className="font-editorial text-xl font-semibold text-[#0f291e]">
            Every Batch Led With Care
          </h3>
        </div>
        <ul className="space-y-4">
          {GUIDE_STANDARDS.map((std) => {
            const Icon = std.icon;
            return (
              <li key={std.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f291e] text-[#FFFFFF]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#0f291e]">{std.title}</p>
                  <p className="text-xs text-[#526058] leading-relaxed">
                    {std.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="pt-3 border-t border-black/5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/treks"
          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs font-semibold text-[#b8431d] hover:underline"
        >
          Browse Guided Treks <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          href="/contact"
          className="inline-flex min-h-[44px] sm:min-h-0 items-center text-xs font-medium text-[#526058] hover:text-[#0f291e] hover:underline"
        >
          Ask About Safety Protocols
        </Link>
      </div>
    </aside>
  );
}
