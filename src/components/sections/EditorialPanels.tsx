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
  surfaceClass = "bg-[#F4F5F2]",
}: {
  event: EventRecord;
  variant?: "vertical" | "horizontal";
  surfaceClass?: string;
}) {
  const isHorizontal = variant === "horizontal";

  return (
    <article
      className={`overflow-hidden rounded-xl ${surfaceClass} border border-[#CBD5CE] transition-colors hover:border-[#3E6B48] ${
        isHorizontal ? "grid grid-cols-1 sm:grid-cols-12" : "flex flex-col"
      }`}
    >
      <div
        className={`relative bg-[#CBD5CE]/40 ${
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
        <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#1B2E2B]/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
          Community Drive
        </span>
      </div>
      <div
        className={`flex flex-1 flex-col justify-between p-6 space-y-4 ${
          isHorizontal ? "sm:col-span-7 sm:p-7" : ""
        }`}
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#3E6B48]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {formatEventDate(event.start_date, event.end_date)}
            </span>
            {event.max_participants && (
              <span className="inline-flex items-center gap-1 text-[#1B2E2B]">
                <Users className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
                Up to {event.max_participants} volunteers
              </span>
            )}
          </div>
          <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[#1B2E2B] leading-snug">
            <Link
              href={`/volunteers/${event.slug}`}
              className="hover:text-[#3E6B48] transition-colors"
            >
              {event.title}
            </Link>
          </h3>
          <p className="text-xs text-[#1E2421]/75 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#3E6B48] shrink-0" aria-hidden="true" />
            {event.location}
          </p>
          <p className="text-sm text-[#1E2421]/80 leading-relaxed line-clamp-3">
            {event.short_description}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#CBD5CE]/70">
          <Link
            href={`/volunteers/${event.slug}`}
            className="inline-flex items-center justify-center rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
          >
            View Details
          </Link>
          <Link
            href={`/volunteers/${event.slug}#register`}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D96B27] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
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
  surfaceClass = "bg-[#F4F5F2]",
}: {
  showFooterLink?: boolean;
  surfaceClass?: string;
}) {
  return (
    <aside
      className={`rounded-xl ${surfaceClass} border border-[#CBD5CE] p-6 sm:p-7 flex flex-col justify-between gap-5`}
    >
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3E6B48]">
            How We Give Back
          </p>
          <h3 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
            Conservation in Action
          </h3>
        </div>
        <ul className="space-y-4">
          {CONSERVATION_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3E6B48]/12 text-[#3E6B48]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#1B2E2B]">{item.title}</p>
                  <p className="text-xs text-[#1E2421]/75 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {showFooterLink && (
        <div className="pt-3 border-t border-[#CBD5CE]/80 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3E6B48] hover:underline"
          >
            Co-host a Group Cleanup <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/collaborations"
            className="text-xs font-medium text-[#52615B] hover:text-[#1B2E2B] hover:underline"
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
      className={`overflow-hidden rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] transition-colors hover:border-[#3E6B48] ${
        isHorizontal ? "grid grid-cols-1 sm:grid-cols-12" : "flex flex-col"
      }`}
    >
      <div
        className={`relative bg-[#CBD5CE]/40 ${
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
          <div className="flex h-full items-center justify-center bg-[#CBD5CE]/30 text-[#3E6B48]">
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
          <Heading className="font-editorial text-xl sm:text-2xl font-semibold text-[#1B2E2B]">
            <Link
              href={`/trek-leaders/${leader.slug}`}
              className="hover:text-[#3E6B48] transition-colors"
            >
              {leader.full_name}
            </Link>
          </Heading>
          {leader.specialisation && (
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3E6B48]">
              {leader.specialisation}
            </p>
          )}
          {leader.experience && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F2] border border-[#CBD5CE] px-2.5 py-0.5 text-xs text-[#1B2E2B] font-medium">
              Experience: {leader.experience}
            </p>
          )}
          <p className="text-sm text-[#1E2421]/80 leading-relaxed line-clamp-4">
            {leader.bio}
          </p>
        </div>
        <div className="pt-3 border-t border-[#CBD5CE]/70">
          <Link
            href={`/trek-leaders/${leader.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E6B48] hover:underline"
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
    <aside className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 sm:p-7 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#3E6B48]">
            Trail Leadership Standards
          </p>
          <h3 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
            Every Batch Led With Care
          </h3>
        </div>
        <ul className="space-y-4">
          {GUIDE_STANDARDS.map((std) => {
            const Icon = std.icon;
            return (
              <li key={std.title} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1B2E2B] text-[#FFFFFF]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#1B2E2B]">{std.title}</p>
                  <p className="text-xs text-[#1E2421]/75 leading-relaxed">
                    {std.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="pt-3 border-t border-[#CBD5CE]/80 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/treks"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D96B27] hover:underline"
        >
          Browse Guided Treks <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          href="/contact"
          className="text-xs font-medium text-[#52615B] hover:text-[#1B2E2B] hover:underline"
        >
          Ask About Safety Protocols
        </Link>
      </div>
    </aside>
  );
}
