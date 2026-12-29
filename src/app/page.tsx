import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Star,
  MessageCircle,
  Phone,
  ShieldCheck,
  Leaf,
  BadgeCheck,
  Users,
} from "lucide-react";
import {
  ConservationCommitmentsPanel,
  GuideStandardsPanel,
  TrekLeaderCard,
  VolunteerEventCard,
} from "@/components/sections/EditorialPanels";
import { DecathlonGearSection } from "@/components/sections/DecathlonGearBanner";
import { OfferZoneSection } from "@/components/sections/OfferZoneSection";
import { InstagramIcon, resolveInstagramUrl } from "@/components/ui/InstagramCta";
import { SafeImage } from "@/components/ui/SafeImage";
import { QuickBookButton } from "@/components/booking/QuickBookProvider";
import { eventToQuickBookTarget } from "@/lib/booking/quick-book";
import {
  buildOrganizationJsonLd,
  buildPageMetadata,
  getSiteBaseUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import {
  getPublishedAdventures,
  getPublishedEvents,
  getPublishedTrekLeaders,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import type { Adventure, AdventureCategory, EventRecord } from "@/types/database";
import { getPublishedOffers } from "@/lib/services/offers";
import { EventCalendar } from "@/components/calendar/EventCalendar";
import {
  EVENT_CATEGORY_LABELS,
  getEventCoverImageUrl,
  getEventSeatAvailability,
  pickUpcomingWeekendEvents,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import {
  BOOKING_ADVANCE_PERCENT,
  formatEventDate,
  formatINR,
  getIstTodayDateString,
} from "@/lib/utils/format";

export const revalidate = 60;

const ADVENTURE_CATEGORIES = [
  {
    key: "treks",
    eyebrow: "Peaks & Ridges",
    title: "Treks",
    href: "/treks",
    image: "/images/category-treks.jpg",
    alt: "Misty mountain peak and winding ridge trail in the Western Ghats",
  },
  {
    key: "trips",
    eyebrow: "Coastal & Heritage",
    title: "Trips",
    href: "/trips",
    image: "/images/category-trips.jpg",
    alt: "Palm-fringed coastal cliff overlooking turquoise Arabian Sea waves",
  },
  {
    key: "camping",
    eyebrow: "Forest & Stargazing",
    title: "Camping",
    href: "/camping",
    image: "/images/category-camping.jpg",
    alt: "Canvas tents with warm lantern glow in a quiet forest clearing at dusk",
  },
  {
    key: "kids",
    eyebrow: "Ages 7–14",
    title: "For Kids",
    href: "/kids",
    image: "/images/category-kids.jpg",
    alt: "Children exploring a forest stream with a nature guide",
  },
];

const TRUST_HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Safety-First Guides",
    detail: "Certified local leaders, permits & first-aid",
  },
  {
    icon: BadgeCheck,
    title: `${BOOKING_ADVANCE_PERCENT}% Advance Booking`,
    detail: "Reserve your seat online, pay balance at pickup",
  },
  {
    icon: Users,
    title: "Small Curated Batches",
    detail: "Personal attention & comfortable trail pace",
  },
  {
    icon: Leaf,
    title: "Leave No Trace",
    detail: "Eco-conscious trails & cleanup drives",
  },
];

const KANNADA_TREKKING_POINTS = [
  {
    num: "೧",
    title: "ದೈಹಿಕ ಆರೋಗ್ಯ ಮತ್ತು ಸದೃಢತೆ",
    detail:
      "ಹೃದಯದ ಆರೋಗ್ಯ, ಶ್ವಾಸಕೋಶದ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ದೇಹದ ಶಕ್ತಿಯನ್ನು ನೈಸರ್ಗಿಕವಾಗಿ ಹೆಚ್ಚಿಸುತ್ತದೆ.",
  },
  {
    num: "೨",
    title: "ಮಾನಸಿಕ ನೆಮ್ಮದಿ ಮತ್ತು ಒತ್ತಡ ಮುಕ್ತಿ",
    detail:
      "ಹಸಿರು ಅರಣ್ಯ ಮತ್ತು ಪ್ರಶಾಂತ ಪರಿಸರವು ದೈನಂದಿನ ಒತ್ತಡವನ್ನು ಕಡಿಮೆ ಮಾಡುತ್ತದೆ.",
  },
  {
    num: "೩",
    title: "ಪಶ್ಚಿಮ ಘಟ್ಟದ ಪ್ರಕೃತಿ ದರ್ಶನ",
    detail:
      "ಶೋಲಾ ಕಾಡುಗಳು, ಮಂಜಿನ ಶಿಖರಗಳು ಮತ್ತು ಜಲಪಾತಗಳನ್ನು ಹತ್ತಿರದಿಂದ ನೋಡಿ.",
  },
  {
    num: "೪",
    title: "ಸುರಕ್ಷಿತ ಮಾರ್ಗದರ್ಶನ",
    detail:
      "ಅನುಭವಿ ಮಾರ್ಗದರ್ಶಕರು ಮತ್ತು ಸುರಕ್ಷತಾ ನಿಯಮಗಳೊಂದಿಗೆ ಚಿಂತೆಯಿಲ್ಲದೆ ಚಾರಣ ಮಾಡಿ.",
  },
  {
    num: "೫",
    title: "ತಂಡದ ಸ್ಫೂರ್ತಿ ಮತ್ತು ಆತ್ಮವಿಶ್ವಾಸ",
    detail:
      "ಹೊಸ ಸ್ನೇಹ, ತಂಡದ ಸಹಕಾರ ಮತ್ತು ಪರಿಸರ ಸಂರಕ್ಷಣೆಯ ಅರಿವನ್ನು ಬೆಳೆಸಿ.",
  },
];

const ENGLISH_TREKKING_POINTS = [
  {
    num: "1",
    title: "Strength & Heart Health",
    detail: "Mountain trails naturally build cardio fitness, stamina, and leg strength.",
  },
  {
    num: "2",
    title: "Mental Calm & Digital Detox",
    detail: "Screen-free forest trails ease daily stress and sharpen focus.",
  },
  {
    num: "3",
    title: "Western Ghats Discovery",
    detail: "Experience shola peaks, hidden waterfalls, and rich biodiversity up close.",
  },
  {
    num: "4",
    title: "Safety-First Guided Batches",
    detail: "Experienced local leaders, small groups, and planned safety protocols.",
  },
  {
    num: "5",
    title: "Team Spirit & Eco-Ethics",
    detail: "Build confidence, lifelong friendships, and Leave-No-Trace habits.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getWebsiteSettings();
  return buildPageMetadata({
    absoluteTitle: settings.seo_default_title,
    description: settings.seo_default_description,
    canonicalPath: "/",
    imageUrl: settings.hero_image_url || "/images/hero-western-ghats.jpg",
  });
}

const ADVENTURE_ROUTE_PREFIX: Record<AdventureCategory, string> = {
  trek: "/treks",
  trip: "/trips",
  camping: "/camping",
  kids: "/kids",
};

const ADVENTURE_FALLBACK_IMAGES: Record<AdventureCategory, string> = {
  trek: "/images/category-treks.jpg",
  trip: "/images/category-trips.jpg",
  camping: "/images/category-camping.jpg",
  kids: "/images/category-kids.jpg",
};

type HomepageShowcaseCard =
  | { kind: "event"; event: EventRecord }
  | { kind: "adventure"; adventure: Adventure }
  | {
      kind: "category";
      key: string;
      badge: string;
      title: string;
      location: string;
      href: string;
      image: string;
      alt: string;
      dateText: string;
      priceTopLabel: string;
      priceMain: string;
      ctaLabel: string;
    };

export default async function HomePage() {
  const [settings, allEvents, publishedAdventures, trekLeaders, activeOffers] =
    await Promise.all([
      getWebsiteSettings(),
      getPublishedEvents({ upcomingOnly: true }),
      getPublishedAdventures(),
      getPublishedTrekLeaders(),
      getPublishedOffers(),
    ]);
  const today = getIstTodayDateString();
  const weekendEvents = pickUpcomingWeekendEvents(allEvents, today, 3);
  const showcaseCards: HomepageShowcaseCard[] = weekendEvents.map((event) => ({
    kind: "event",
    event,
  }));

  if (showcaseCards.length < 3) {
    const usedAdventureIds = new Set(
      weekendEvents.map((ev) => ev.adventure_id).filter(Boolean) as string[]
    );
    const pushAdventure = (adv: Adventure | undefined) => {
      if (!adv || showcaseCards.length >= 3 || usedAdventureIds.has(adv.id)) return;
      usedAdventureIds.add(adv.id);
      showcaseCards.push({ kind: "adventure", adventure: adv });
    };

    // Prioritize Kudremukha Peak Trek, then Camping, then other real published trails with photos.
    pushAdventure(
      publishedAdventures.find(
        (a) => a.slug === "kudremukha-peak-trek" || /kudremukha/i.test(a.title)
      )
    );

    const campingAdv = publishedAdventures.find(
      (a) => a.category === "camping" && !usedAdventureIds.has(a.id)
    );
    if (campingAdv) {
      pushAdventure(campingAdv);
    } else if (showcaseCards.length < 3) {
      showcaseCards.push({
        kind: "category",
        key: "featured-camping",
        badge: "Camping",
        title: "Forest Camping",
        location: "Western Ghats, Karnataka · Stargazing & Overnight Stays",
        href: "/camping",
        image: "/images/category-camping.jpg",
        alt: "Canvas tents with warm lantern glow in a quiet forest clearing at dusk",
        dateText: "Dates on Request",
        priceTopLabel: "Batches",
        priceMain: "Custom Dates",
        ctaLabel: "Explore",
      });
    }

    for (const adv of publishedAdventures) {
      if (showcaseCards.length >= 3) break;
      if (adv.cover_image_url) pushAdventure(adv);
    }
    for (const adv of publishedAdventures) {
      if (showcaseCards.length >= 3) break;
      pushAdventure(adv);
    }
  }

  const volunteerEvents = allEvents
    .filter((ev) => ev.category === "volunteer")
    .slice(0, 3);
  const whatsappUrl = buildWhatsAppEnquiryUrl({
    whatsappNumber: settings.whatsapp_number,
  });
  const instagramUrl = resolveInstagramUrl(settings.instagram_url);
  const orgJsonLd = buildOrganizationJsonLd(settings, getSiteBaseUrl());

  return (
    <div className="flex flex-col bg-[#FFFFFF]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(orgJsonLd) }}
      />

      {/* SECTION 01 — FULL-WIDTH HERO IMAGE WITH BOTTOM-ANCHORED COPY */}
      <section
        data-home-hero="true"
        className="relative isolate mt-[60px] sm:mt-[72px] w-full min-h-[410px] sm:min-h-[460px] lg:h-[min(68vh,600px)] flex items-end overflow-hidden bg-[#0B2219]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={settings.hero_image_url?.trim() || "/images/hero-western-ghats.jpg"}
          alt="Trekkers overlooking lush green Western Ghats mountain ridges"
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="absolute inset-0 z-0 h-full w-full object-cover object-[42%_18%] sm:object-[50%_38%] lg:object-[50%_58%]"
        />
        {/* Bottom-only scrim: stronger on compact mobile to protect text over the bright shirt; crystal-clear upper sky on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] sm:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(11, 34, 25, 0.0) 0%, rgba(11, 34, 25, 0.28) 38%, rgba(11, 34, 25, 0.76) 66%, rgba(11, 34, 25, 0.94) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-0 z-[1]"
          style={{
            background:
              "linear-gradient(180deg, rgba(11, 34, 25, 0.0) 0%, rgba(11, 34, 25, 0.04) 44%, rgba(11, 34, 25, 0.62) 72%, rgba(11, 34, 25, 0.92) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-11 sm:pb-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 lg:gap-8 text-[#FFFFFF]">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <p className="inline-flex max-w-full items-center rounded-full border border-white/25 bg-[#0B2219]/55 backdrop-blur-md px-3 py-0.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]">
                  <span className="truncate">
                    {settings.office_location.replace(/,([^\s])/g, ", $1")}
                  </span>
                </p>
                <div className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 rounded-full bg-[#0B2219]/50 px-2.5 py-0.5 sm:rounded-none sm:bg-transparent sm:p-0 text-[10px] sm:text-[11px] font-medium text-white/95 sm:text-white/90 drop-shadow-xs">
                  <span className="whitespace-nowrap">Guided &amp; Safe</span>
                  <span className="whitespace-nowrap">
                    <span aria-hidden="true" className="text-white/55 mr-1.5 sm:mr-2">•</span>
                    {BOOKING_ADVANCE_PERCENT}% Advance Only
                  </span>
                  <span className="whitespace-nowrap">
                    <span aria-hidden="true" className="text-white/55 mr-1.5 sm:mr-2">•</span>
                    Small Curated Groups
                  </span>
                </div>
              </div>
              <h1 className="font-editorial text-[clamp(1.85rem,4.2vw,3.1rem)] font-extrabold tracking-[-0.03em] leading-[1.04] text-[#FFFFFF] drop-shadow-xs">
                {settings.hero_title}
              </h1>
            </div>

            <p className="text-xs sm:text-sm text-white/90 lg:max-w-md lg:text-right leading-relaxed drop-shadow-xs">
              {settings.hero_subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* CLEAN FLOATING CATEGORY BAR */}
      <div className="relative z-20 -mt-6 sm:-mt-7 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1040px] rounded-2xl bg-[#FFFFFF] border border-black/[0.08] shadow-[0_18px_48px_-14px_rgba(11,34,25,0.18)] p-2 sm:p-2.5">
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <div className="flex overflow-x-auto no-scrollbar items-center md:divide-x md:divide-black/[0.07] pr-6 md:pr-0">
                {ADVENTURE_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.key}
                    href={cat.href}
                    className="shrink-0 inline-flex h-11 items-center px-4 md:px-5 text-sm font-semibold text-[#181E1B] hover:text-[#E04F16] transition-colors whitespace-nowrap"
                  >
                    {cat.title}
                  </Link>
                ))}
                <a
                  href="#upcoming-calendar"
                  className="shrink-0 inline-flex h-11 items-center px-4 md:px-5 text-sm font-semibold text-[#181E1B] hover:text-[#E04F16] transition-colors whitespace-nowrap"
                >
                  Calendar
                </a>
              </div>
              <div
                aria-hidden="true"
                className="md:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-[#FFFFFF] to-transparent"
              />
            </div>
            <Link
              href="/events"
              className="inline-flex h-11 sm:h-12 items-center justify-center rounded-xl bg-[#E04F16] px-6 text-sm font-bold text-[#FFFFFF] hover:bg-[#C6400C] active:scale-[0.99] transition-all shadow-[0_8px_20px_-8px_rgba(224,79,22,0.55)] shrink-0 whitespace-nowrap"
            >
              View All Departures
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION 02 — UPCOMING 3 EVENTS & FEATURED EXPERIENCES */}
      <section className="pt-7 sm:pt-9 pb-7 sm:pb-9 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                Book Your Seat
              </p>
              <h2 className="font-editorial text-[clamp(1.45rem,3vw,2.15rem)] font-bold text-[#0B2219] leading-tight">
                Upcoming Weekend Departures
              </h2>
            </div>
            <Link
              href="/events"
              className="shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors whitespace-nowrap"
            >
              See all <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-2 gap-4 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible">
            {showcaseCards.map((card) => {
              if (card.kind === "event") {
                const ev = card.event;
                const href =
                  ev.category === "volunteer"
                    ? `/volunteers/${ev.slug}`
                    : `/events/${ev.slug}`;
                const coverUrl = getEventCoverImageUrl(ev.category, ev.cover_image_url);
                const details = resolveEventBookingDetails(ev);
                const seats = getEventSeatAvailability(ev);
                const dateLabel = formatEventDate(ev.start_date, ev.end_date);
                const cardWhatsappHref = buildWhatsAppEnquiryUrl({
                  whatsappNumber: settings.whatsapp_number,
                  eventName: ev.title,
                  eventDate: dateLabel,
                });

                return (
                  <article
                    key={`ev-${ev.id}`}
                    className="group w-[82vw] max-w-[330px] shrink-0 snap-start md:w-auto md:max-w-none rounded-2xl overflow-hidden border border-black/[0.07] bg-[#FFFFFF] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_18px_40px_-14px_rgba(11,34,25,0.2)] hover:-translate-y-0.5 transition-all flex flex-col"
                  >
                    <Link
                      href={href}
                      className="relative block aspect-[16/10] w-full overflow-hidden bg-[#E5E8E6] shrink-0"
                    >
                      <SafeImage
                        src={coverUrl}
                        fallbackSrc={getEventCoverImageUrl(ev.category, null)}
                        alt={ev.cover_image_alt || ev.title}
                        fill
                        loading="eager"
                        showPlaceholder={false}
                        sizes="(max-width: 768px) 84vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B2219] shadow-xs">
                          {EVENT_CATEGORY_LABELS[ev.category]}
                        </span>
                        {details.difficulty && (
                          <span className="inline-flex items-center rounded-full bg-[#0B2219]/85 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            {details.difficulty}
                          </span>
                        )}
                      </div>
                      {seats.label && (
                        <span
                          className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                            seats.isFull
                              ? "bg-[#181E1B]/90 text-white"
                              : "bg-[#FFF3EE] text-[#C6400C]"
                          }`}
                        >
                          {seats.label}
                        </span>
                      )}
                      <span className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-white drop-shadow-xs">
                        {dateLabel}
                      </span>
                    </Link>

                    <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="font-editorial text-[17px] sm:text-lg font-bold text-[#0B2219] leading-snug line-clamp-2">
                          <Link href={href} className="hover:text-[#E04F16] transition-colors">
                            {ev.title}
                          </Link>
                        </h3>
                        <p className="text-xs text-[#55615B] leading-relaxed">
                          {(ev.location || "Western Ghats, Karnataka").replace(/,([^\s])/g, ", $1")}
                          {details.duration ? ` · ${details.duration}` : ""}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2 mt-auto">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#55615B]">
                            From
                          </span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-lg font-extrabold tracking-tight text-[#0B2219]">
                              {formatINR(ev.price)}
                            </span>
                            {ev.price !== null && ev.price > 0 && (
                              <span className="text-[11px] text-[#55615B] whitespace-nowrap">/ person</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {cardWhatsappHref && (
                            <a
                              href={cardWhatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp enquiry for ${ev.title}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                            >
                              <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            </a>
                          )}
                          <QuickBookButton
                            target={eventToQuickBookTarget(ev)}
                            fallbackHref={href}
                            label="Book Now"
                            fallbackLabel="Details"
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E04F16] px-4 text-xs font-bold text-white hover:bg-[#C6400C] active:scale-[0.98] transition-all whitespace-nowrap"
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              if (card.kind === "adventure") {
                const adv = card.adventure;
                const href = `${ADVENTURE_ROUTE_PREFIX[adv.category]}/${adv.slug}`;
                const fallback = ADVENTURE_FALLBACK_IMAGES[adv.category];
                const cleanDifficulty =
                  adv.difficulty && adv.difficulty.trim().toLowerCase() !== "difficulty"
                    ? adv.difficulty.trim()
                    : null;
                const cardWhatsappHref = buildWhatsAppEnquiryUrl({
                  whatsappNumber: settings.whatsapp_number,
                  eventName: adv.title,
                });

                return (
                  <article
                    key={`adv-${adv.id}`}
                    className="group w-[82vw] max-w-[330px] shrink-0 snap-start md:w-auto md:max-w-none rounded-2xl overflow-hidden border border-black/[0.07] bg-[#FFFFFF] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_18px_40px_-14px_rgba(11,34,25,0.2)] hover:-translate-y-0.5 transition-all flex flex-col"
                  >
                    <Link
                      href={href}
                      className="relative block aspect-[16/10] w-full overflow-hidden bg-[#E5E8E6] shrink-0"
                    >
                      <SafeImage
                        src={adv.cover_image_url || fallback}
                        fallbackSrc={fallback}
                        alt={adv.cover_image_alt || adv.title}
                        fill
                        loading="eager"
                        showPlaceholder={false}
                        sizes="(max-width: 768px) 84vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B2219] shadow-xs">
                          {EVENT_CATEGORY_LABELS[adv.category]}
                        </span>
                        {cleanDifficulty && (
                          <span className="inline-flex items-center rounded-full bg-[#0B2219]/85 backdrop-blur-sm px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            {cleanDifficulty}
                          </span>
                        )}
                      </div>
                      <span className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-white drop-shadow-xs">
                        Dates on Request
                      </span>
                    </Link>

                    <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="font-editorial text-[17px] sm:text-lg font-bold text-[#0B2219] leading-snug line-clamp-2">
                          <Link href={href} className="hover:text-[#E04F16] transition-colors">
                            {adv.title}
                          </Link>
                        </h3>
                        <p className="text-xs text-[#55615B] leading-relaxed">
                          {(adv.location || "Western Ghats, Karnataka").replace(/,([^\s])/g, ", $1")}
                          {adv.duration ? ` · ${adv.duration}` : ""}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2 mt-auto">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#55615B]">
                            From
                          </span>
                          <div className="flex items-baseline gap-1">
                            <span className="text-lg font-extrabold tracking-tight text-[#0B2219]">
                              {formatINR(adv.price)}
                            </span>
                            {adv.price !== null && adv.price > 0 && (
                              <span className="text-[11px] text-[#55615B] whitespace-nowrap">/ person</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {cardWhatsappHref && (
                            <a
                              href={cardWhatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp enquiry for ${adv.title}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                            >
                              <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            </a>
                          )}
                          <Link
                            href={href}
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B2219] px-3.5 sm:px-4 text-xs font-bold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
                          >
                            View Details
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              const cardWhatsappHref = buildWhatsAppEnquiryUrl({
                whatsappNumber: settings.whatsapp_number,
                eventName: card.title,
              });

              return (
                <article
                  key={card.key}
                  className="group w-[82vw] max-w-[330px] shrink-0 snap-start md:w-auto md:max-w-none rounded-2xl overflow-hidden border border-black/[0.07] bg-[#FFFFFF] shadow-[0_8px_28px_-14px_rgba(11,34,25,0.14)] hover:shadow-[0_18px_40px_-14px_rgba(11,34,25,0.2)] hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <Link
                    href={card.href}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-[#E5E8E6] shrink-0"
                  >
                    <SafeImage
                      src={card.image}
                      fallbackSrc={card.image}
                      alt={card.alt}
                      fill
                      loading="eager"
                      showPlaceholder={false}
                      sizes="(max-width: 768px) 84vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B2219] shadow-xs">
                        {card.badge}
                      </span>
                    </div>
                    <span className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-white drop-shadow-xs">
                      {card.dateText}
                    </span>
                  </Link>

                  <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
                    <div className="space-y-1.5">
                      <h3 className="font-editorial text-[17px] sm:text-lg font-bold text-[#0B2219] leading-snug line-clamp-2">
                        <Link href={card.href} className="hover:text-[#E04F16] transition-colors">
                          {card.title}
                        </Link>
                      </h3>
                      <p className="text-xs text-[#55615B] leading-relaxed">
                        {card.location}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2 mt-auto">
                      <div className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#55615B]">
                          {card.priceTopLabel}
                        </span>
                        <span className="text-base font-extrabold tracking-tight text-[#0B2219]">
                          {card.priceMain}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {cardWhatsappHref && (
                          <a
                            href={cardWhatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp enquiry for ${card.title}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F6F7F6] text-[#0B2219] hover:bg-[#0B2219] hover:text-white transition-colors"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        <Link
                          href={card.href}
                          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B2219] px-4 text-xs font-bold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
                        >
                          {card.ctaLabel}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 02B — OFFER ZONE (Hidden automatically when no active admin offers exist) */}
      <OfferZoneSection
        offers={activeOffers}
        whatsappNumber={settings.whatsapp_number}
      />

      {/* SECTION 03 — TRUST STRIP */}
      <section aria-label="Why book with Kaggadu Adventures" className="bg-[#F6F7F6] border-y border-black/[0.05]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {TRUST_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFFFF] border border-black/[0.06] text-[#E04F16] shadow-2xs">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#0B2219] leading-tight">
                      {item.title}
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#55615B] leading-snug mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 04 — BROWSE BY CATEGORY */}
      <section id="adventure-categories" className="py-7 sm:py-9 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                Curated Experiences
              </p>
              <h2 className="font-editorial text-[clamp(1.45rem,3vw,2.15rem)] font-bold text-[#0B2219]">
                Explore by Adventure Style
              </h2>
            </div>
            <Link
              href="/treks"
              className="hidden sm:inline-flex items-center gap-1 text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors"
            >
              Browse all <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {ADVENTURE_CATEGORIES.map((cat) => (
              <Link
                key={cat.key}
                href={cat.href}
                className="group relative aspect-[4/3] sm:aspect-[4/4.2] lg:aspect-[4/3.6] overflow-hidden rounded-2xl bg-[#0B2219] flex flex-col justify-end p-4 sm:p-5 shadow-[0_8px_24px_-12px_rgba(11,34,25,0.22)]"
              >
                <SafeImage
                  src={cat.image}
                  fallbackSrc={cat.image}
                  alt={cat.alt}
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B2219]/90 via-[#0B2219]/25 to-transparent"
                />
                <div className="relative z-10 text-white space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">
                    {cat.eyebrow}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-editorial text-lg sm:text-2xl font-bold leading-tight">
                      {cat.title}
                    </h3>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm group-hover:bg-[#E04F16] transition-colors">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 05 — INTERACTIVE CALENDAR */}
      <section id="upcoming-calendar" className="py-8 sm:py-10 bg-[#F6F7F6] border-y border-black/[0.05]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                Live Departure Schedule
              </p>
              <h2 className="font-editorial text-[clamp(1.45rem,3vw,2.15rem)] font-bold text-[#0B2219]">
                Pick a Date &amp; Go
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors self-start sm:self-auto"
            >
              Full calendar <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <EventCalendar
            events={allEvents}
            whatsappNumber={settings.whatsapp_number}
          />
        </div>
      </section>

      {/* SECTION 06 — VOLUNTEERS */}
      <section className="py-8 sm:py-10 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1 max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                Conservation &amp; Community
              </p>
              <h2 className="font-editorial text-[clamp(1.45rem,3vw,2.15rem)] font-bold text-[#0B2219]">
                Give Back to the Trails
              </h2>
            </div>
            <Link
              href="/volunteers"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors self-start sm:self-auto"
            >
              Volunteers program <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {volunteerEvents.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl bg-[#F6F7F6] border border-black/[0.06] overflow-hidden">
              <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[190px]">
                <SafeImage
                  src="/images/volunteer-cleanup.jpg"
                  fallbackSrc="/images/volunteer-cleanup.jpg"
                  alt="Volunteers planting saplings and cleaning forest trails"
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-center space-y-3">
                <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#0B2219]">
                  Upcoming Trail Cleanups &amp; Plantation Drives
                </h3>
                <p className="text-sm text-[#55615B] leading-relaxed">
                  Join our community for plastic cleanup sweeps, trail restoration, and native sapling drives across the Western Ghats.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    href="/volunteers"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E04F16] px-5 text-xs font-bold text-white hover:bg-[#C6400C] transition-colors"
                  >
                    Explore Volunteer Drives
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex h-10 items-center rounded-full border border-black/12 bg-white px-5 text-xs font-semibold text-[#0B2219] hover:border-[#0B2219]/30 transition-colors"
                  >
                    Register Interest
                  </Link>
                </div>
              </div>
            </div>
          ) : volunteerEvents.length === 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 flex">
                <VolunteerEventCard event={volunteerEvents[0]} variant="horizontal" />
              </div>
              <div className="lg:col-span-5 flex">
                <ConservationCommitmentsPanel surfaceClass="bg-[#F6F7F6]" />
              </div>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-6 ${
                volunteerEvents.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"
              }`}
            >
              {volunteerEvents.map((ev) => (
                <VolunteerEventCard key={ev.id} event={ev} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 07 — TREK LEADERS */}
      <section className="py-8 sm:py-10 bg-[#F6F7F6] border-y border-black/[0.05]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                Experienced Guides
              </p>
              <h2 className="font-editorial text-[clamp(1.45rem,3vw,2.15rem)] font-bold text-[#0B2219]">
                Meet Your Trek Leaders
              </h2>
            </div>
            <Link
              href="/trek-leaders"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors self-start sm:self-auto"
            >
              All leaders <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {trekLeaders.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-black/[0.06] p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-xl">
                <h3 className="font-editorial text-xl font-bold text-[#0B2219]">
                  Guided by Local Western Ghats Leaders
                </h3>
                <p className="text-sm text-[#55615B]">
                  Every batch is led by trained trek leaders focused on safety, trail etiquette, and nature interpretation.
                </p>
              </div>
              <Link
                href="/trek-leaders"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0B2219] px-5 text-xs font-bold text-white shrink-0"
              >
                View Leaders <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : trekLeaders.length === 1 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 flex">
                <TrekLeaderCard leader={trekLeaders[0]} variant="horizontal" />
              </div>
              <div className="lg:col-span-5 flex">
                <GuideStandardsPanel />
              </div>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-6 ${
                trekLeaders.length === 2 ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {trekLeaders.slice(0, 6).map((leader) => (
                <TrekLeaderCard key={leader.id} leader={leader} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 08 — COMPACT BILINGUAL TREKKING BENEFITS */}
      <section className="py-8 sm:py-10 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
                Why Trek With Kaggadu
              </p>
              <h2 className="font-editorial text-[clamp(1.45rem,3vw,2.15rem)] font-bold text-[#0B2219]">
                Benefits of Trekking · <span className="font-kannada font-bold">ಚಾರಣದ ಪ್ರಯೋಜನಗಳು</span>
              </h2>
            </div>
            <Link
              href="/treks"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors self-start sm:self-auto"
            >
              Explore treks <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-black/[0.07] bg-[#F6F7F6] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/[0.07]">
                <h3 className="font-kannada text-base sm:text-lg font-bold text-[#0B2219]">
                  ಚಾರಣದ ಪ್ರಯೋಜನಗಳು
                </h3>
                <span className="rounded-full bg-[#0B2219] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  ಕನ್ನಡ
                </span>
              </div>
              <ol className="font-kannada space-y-2.5">
                {KANNADA_TREKKING_POINTS.map((pt) => (
                  <li key={pt.num} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B2219] text-[12px] font-bold leading-none text-white pt-[1px]">
                      {pt.num}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0B2219] leading-snug">{pt.title}</p>
                      <p className="text-xs text-[#55615B] leading-relaxed">{pt.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-black/[0.07] bg-[#F6F7F6] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/[0.07]">
                <h3 className="font-editorial text-base sm:text-lg font-bold text-[#0B2219]">
                  Trekking Benefits
                </h3>
                <span className="rounded-full bg-[#E04F16] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  English
                </span>
              </div>
              <ol className="space-y-2.5">
                {ENGLISH_TREKKING_POINTS.map((pt) => (
                  <li key={pt.num} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E04F16] text-[12px] font-bold leading-none text-white">
                      {pt.num}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0B2219] leading-snug">{pt.title}</p>
                      <p className="text-xs text-[#55615B] leading-relaxed">{pt.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 09 — COMPACT PARTNER GEAR STRIP */}
      <DecathlonGearSection />

      {/* SECTION 10 — FINAL CTA CARD */}
      <section className="py-7 sm:py-9 bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B2219] text-white px-5 py-8 sm:px-10 sm:py-10 text-center space-y-4 shadow-[0_24px_56px_-20px_rgba(11,34,25,0.4)]">
            <p className="inline-flex items-center rounded-full bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F2855A]">
              Ready for the Western Ghats?
            </p>
            <h2 className="font-editorial text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.1] font-bold max-w-2xl mx-auto">
              Your Next Story Starts Here
            </h2>
            <p className="text-sm sm:text-base text-white/80 max-w-xl mx-auto">
              Pick a weekend departure, reserve your seat with a {BOOKING_ADVANCE_PERCENT}% advance, and let our guides handle the rest.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/events"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#E04F16] px-7 text-sm font-bold text-white hover:bg-[#C6400C] transition-colors shadow-[0_8px_20px_-8px_rgba(224,79,22,0.65)]"
              >
                Explore Departures
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/12 border border-white/15 px-5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/12 border border-white/15 px-5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <InstagramIcon className="h-4 w-4 text-[#F2855A]" />
                Instagram
              </a>
              <a
                href={settings.google_review_url || "https://g.page/r/Cbm5xxD4yuq-EAI/review"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/12 border border-white/15 px-5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <Star className="h-4 w-4 text-[#FACC15]" aria-hidden="true" />
                Leave a Review
              </a>
            </div>
            {(settings.contact_phone || settings.secondary_phone) && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-xs text-white/75">
                <span className="uppercase tracking-[0.14em] text-[10px] font-bold text-white/55">
                  Helpline:
                </span>
                {settings.contact_phone && (
                  <a
                    href={`tel:${settings.contact_phone}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1 font-semibold text-white hover:bg-white/18 transition-colors"
                  >
                    <Phone className="h-3 w-3 text-[#F2855A]" aria-hidden="true" />
                    {settings.contact_phone}
                  </a>
                )}
                {settings.secondary_phone && (
                  <a
                    href={`tel:${settings.secondary_phone}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1 font-semibold text-white hover:bg-white/18 transition-colors"
                  >
                    <Phone className="h-3 w-3 text-[#F2855A]" aria-hidden="true" />
                    {settings.secondary_phone}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
