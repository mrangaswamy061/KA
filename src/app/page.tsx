import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  Calendar,
  Clock,
  Star,
  MessageCircle,
  Phone,
  Users,
  ShieldCheck,
  Compass,
  Leaf,
} from "lucide-react";
import {
  ConservationCommitmentsPanel,
  GuideStandardsPanel,
  TrekLeaderCard,
  VolunteerEventCard,
} from "@/components/sections/EditorialPanels";
import { DecathlonGearSection } from "@/components/sections/DecathlonGearBanner";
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
  getPublishedEvents,
  getPublishedTrekLeaders,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import { EventCalendar } from "@/components/calendar/EventCalendar";
import { TripSpecsAccordion } from "@/components/adventure-cards/TripSpecsAccordion";
import {
  EVENT_CATEGORY_LABELS,
  getEventCoverImageUrl,
  getEventSeatAvailability,
  pickUpcomingWeekendEvents,
  resolveEventBookingDetails,
} from "@/lib/events/weekend";
import {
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
    description: "Explore mountain trails, peaks and hidden landscapes.",
    href: "/treks",
    image: "/images/category-treks.jpg",
    alt: "Misty mountain peak and winding ridge trail in the Western Ghats",
  },
  {
    key: "trips",
    eyebrow: "Coastal & Heritage",
    title: "Trips",
    description:
      "Discover beautiful destinations, coastal escapes and unforgettable journeys.",
    href: "/trips",
    image: "/images/category-trips.jpg",
    alt: "Palm-fringed coastal cliff overlooking turquoise Arabian Sea waves",
  },
  {
    key: "camping",
    eyebrow: "Forest & Stargazing",
    title: "Camping",
    description:
      "Experience peaceful nights, campfires and the beauty of the outdoors.",
    href: "/camping",
    image: "/images/category-camping.jpg",
    alt: "Canvas tents with warm lantern glow in a quiet forest clearing at dusk",
  },
  {
    key: "kids",
    eyebrow: "Ages 7–14",
    title: "For Kids",
    description:
      "Introduce children to nature through guided outdoor learning and adventure programs.",
    href: "/kids",
    image: "/images/category-kids.jpg",
    alt: "Children exploring a forest stream with a nature guide",
  },
];

const TRUST_HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Safety-First Batches",
    detail: "Certified guides, permits & first-aid support",
  },
  {
    icon: Users,
    title: "Small Curated Groups",
    detail: "Personal attention & unhurried trail pace",
  },
  {
    icon: Compass,
    title: "Local Trail Expertise",
    detail: "Deep Western Ghats & Malnad familiarity",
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
      "ಬೆಟ್ಟ-ಗುಡ್ಡಗಳ ಚಾರಣವು ಹೃದಯದ ಆರೋಗ್ಯ, ಶ್ವಾಸಕೋಶದ ಸಾಮರ್ಥ್ಯ ಮತ್ತು ದೇಹದ ಶಕ್ತಿಯನ್ನು ನೈಸರ್ಗಿಕವಾಗಿ ಹೆಚ್ಚಿಸುತ್ತದೆ.",
  },
  {
    num: "೨",
    title: "ಮಾನಸಿಕ ನೆಮ್ಮದಿ ಮತ್ತು ಒತ್ತಡ ಮುಕ್ತಿ",
    detail:
      "ಹಸಿರು ಅರಣ್ಯ, ಶುದ್ಧ ಗಾಳಿ ಮತ್ತು ಪ್ರಶಾಂತ ಪರಿಸರವು ದೈನಂದಿನ ಒತ್ತಡವನ್ನು ಕಡಿಮೆ ಮಾಡಿ ಮನಸ್ಸಿಗೆ ಶಾಂತಿ ನೀಡುತ್ತದೆ.",
  },
  {
    num: "೩",
    title: "ಪಶ್ಚಿಮ ಘಟ್ಟದ ಪ್ರಕೃತಿ ದರ್ಶನ",
    detail:
      "ಶೋಲಾ ಕಾಡುಗಳು, ಮಂಜು ಕವಿದ ಶಿಖರಗಳು, ಜಲಪಾತಗಳು ಮತ್ತು ಅಪೂರ್ವ ಜೀವವೈವಿಧ್ಯತೆಯನ್ನು ಹತ್ತಿರದಿಂದ ನೋಡಬಹುದು.",
  },
  {
    num: "೪",
    title: "ಸುರಕ್ಷಿತ ಮಾರ್ಗದರ್ಶನ",
    detail:
      "ಅನುಭವಿ ಚಾರಣ ಮಾರ್ಗದರ್ಶಕರು ಮತ್ತು ಸುರಕ್ಷತಾ ನಿಯಮಗಳೊಂದಿಗೆ ಚಿಂತೆಯಿಲ್ಲದೆ ಚಾರಣ ಆನಂದಿಸಿ.",
  },
  {
    num: "೫",
    title: "ತಂಡದ ಸ್ಫೂರ್ತಿ ಮತ್ತು ಆತ್ಮವಿಶ್ವಾಸ",
    detail:
      "ಹೊಸ ಸ್ನೇಹ, ತಂಡದ ಸಹಕಾರ, ಆತ್ಮವಿಶ್ವಾಸ ಮತ್ತು ಪರಿಸರ ಸಂರಕ್ಷಣೆಯ ಅರಿವನ್ನು ಬೆಳೆಸಿಕೊಳ್ಳಿ.",
  },
];

const ENGLISH_TREKKING_POINTS = [
  {
    num: "1",
    title: "Strength, Stamina & Heart Health",
    detail:
      "Mountain trails naturally build cardiovascular fitness, lung capacity, leg strength, and lasting endurance.",
  },
  {
    num: "2",
    title: "Mental Calm & Digital Detox",
    detail:
      "Screen-free forest trails and fresh mountain air ease daily stress, sharpen focus, and refresh your mind.",
  },
  {
    num: "3",
    title: "Western Ghats Nature Discovery",
    detail:
      "Experience misty shola peaks, hidden waterfalls, forest streams, and rich biodiversity up close.",
  },
  {
    num: "4",
    title: "Safety-First Guided Batches",
    detail:
      "Trek confidently with experienced local leaders, curated small groups, and planned safety protocols.",
  },
  {
    num: "5",
    title: "Team Spirit & Eco-Ethics",
    detail:
      "Build self-confidence, lifelong friendships, and responsible Leave-No-Trace outdoor habits.",
  },
];

const BENEFIT_LANGUAGE_BLOCKS = [
  {
    key: "kannada",
    heading: "ಚಾರಣದ ಪ್ರಯೋಜನಗಳು",
    isKannada: true,
    cardClass: "border-black/5 bg-[#FFFFFF] shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]",
    headerBorderClass: "border-[#E3E6E2]",
    headingClass: "text-base sm:text-lg font-bold text-[#0f291e]",
    numBadgeClass: "bg-[#0f291e] text-[#FFFFFF]",
    detailClass: "text-[#1A241F]/80",
    points: KANNADA_TREKKING_POINTS,
  },
  {
    key: "english",
    heading: "Trekking Benefits",
    isKannada: false,
    cardClass: "border-black/5 bg-[#FFFFFF] shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)]",
    headerBorderClass: "border-[#E3E6E2]",
    headingClass: "font-editorial text-base sm:text-lg font-bold text-[#0f291e]",
    numBadgeClass: "bg-[#b8431d] text-[#FFFFFF]",
    detailClass: "text-[#1A241F]/80",
    points: ENGLISH_TREKKING_POINTS,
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

export default async function HomePage() {
  const [settings, allEvents, trekLeaders] = await Promise.all([
    getWebsiteSettings(),
    getPublishedEvents({ upcomingOnly: true }),
    getPublishedTrekLeaders(),
  ]);
  const today = getIstTodayDateString();
  const weekendEvents = pickUpcomingWeekendEvents(allEvents, today, 3);
  const volunteerEvents = allEvents
    .filter((ev) => ev.category === "volunteer")
    .slice(0, 3);
  const whatsappUrl = buildWhatsAppEnquiryUrl({
    whatsappNumber: settings.whatsapp_number,
  });
  const instagramUrl = resolveInstagramUrl(settings.instagram_url);
  const orgJsonLd = buildOrganizationJsonLd(settings, getSiteBaseUrl());

  return (
    <div className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(orgJsonLd) }}
      />
      {/* SECTION 01 — HERO */}
      <section
        data-home-hero="true"
        className="relative isolate min-h-[64vh] sm:min-h-[76vh] flex items-end pb-16 sm:pb-24 pt-24 sm:pt-32 overflow-hidden bg-[#0f291e]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={settings.hero_image_url?.trim() || "/images/hero-western-ghats.jpg"}
          alt="Trekkers overlooking lush green Western Ghats mountain ridges"
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="absolute inset-0 z-0 h-full w-full object-cover object-[50%_30%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "linear-gradient(to top, rgba(15, 41, 30, 0.88) 0%, rgba(15, 41, 30, 0.48) 50%, rgba(15, 41, 30, 0.26) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4 sm:space-y-5 text-[#FFFFFF]">
            <p className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-full border border-white/25 bg-[#0f291e]/80 px-3 sm:px-3.5 py-1.5 text-[10px] sm:text-xs font-medium uppercase tracking-[0.07em] sm:tracking-[0.18em] text-[#FAF9F6]">
              <MapPin className="h-3.5 w-3.5 text-[#b8431d] shrink-0" aria-hidden="true" />
              <span className="truncate">{settings.office_location.replace(/,([^\s])/g, ", $1")}</span>
            </p>
            <h1 className="font-editorial text-[clamp(2.35rem,6vw,4rem)] font-semibold tracking-tight leading-[1.04] text-[#FFFFFF]">
              {settings.hero_title}
            </h1>
            <p className="text-sm sm:text-lg text-[#FAF9F6]/90 max-w-2xl leading-relaxed">
              {settings.hero_subtitle}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <a
                href="#adventure-categories"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#b8431d] px-7 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-lg shadow-[#0f291e]/25"
              >
                Explore Adventures
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
              <a
                href="#upcoming-calendar"
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-white/65 bg-[#0f291e]/70 px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0f291e]/85 transition-colors text-center"
              >
                Upcoming Events
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/20 bg-[#1A241F]/95 px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1A241F] transition-colors text-center"
                >
                  <MessageCircle className="h-4 w-4 text-[#FFFFFF] shrink-0" aria-hidden="true" />
                  WhatsApp Us
                </a>
              )}
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Kaggadu Adventures on Instagram"
                className="hidden sm:inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-white/25 bg-gradient-to-r from-[#831843] to-[#b8431d] px-5 py-3 text-sm font-semibold text-[#FFFFFF] hover:brightness-110 transition-all text-center shadow-sm"
              >
                <InstagramIcon className="h-4 w-4 shrink-0" />
                Instagram
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING WEEKEND DEPARTURES SHELF */}
      <section aria-label="Upcoming Weekend Departures" className="relative z-20 -mt-10 sm:-mt-12 pb-8 sm:pb-12">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.06em] sm:tracking-[0.16em] text-[#FAF9F6] drop-shadow-xs">
              <Calendar className="h-3.5 w-3.5 text-[#b8431d] shrink-0" aria-hidden="true" />
              <span className="truncate sm:hidden">Weekend Departures</span>
              <span className="hidden sm:inline">Upcoming Weekend Departures</span>
            </p>
            <Link
              href="/events"
              className="shrink-0 whitespace-nowrap inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#0f291e]/80 px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.06em] sm:tracking-wider text-[#FAF9F6] hover:bg-[#0f291e] transition-colors"
            >
              Full Schedule <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4 pb-2 gap-3.5 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible">
            {Array.from({ length: 3 }).map((_, idx) => {
              const ev = weekendEvents[idx];
              if (!ev) {
                const hidePlaceholderOnMobile = weekendEvents.length > 0 || idx > 0;
                return (
                  <div
                    key={`weekend-slot-${idx}`}
                    className={`${
                      hidePlaceholderOnMobile ? "hidden md:flex" : "flex w-full md:w-auto"
                    } rounded-2xl overflow-hidden border border-black/5 bg-[#FFFFFF] shadow-[0_12px_36px_-10px_rgba(23,23,23,0.12)] flex-col text-[#1A241F]`}
                  >
                    <div className="relative h-32 w-full bg-[#0f291e]/15">
                      <SafeImage
                        src="/images/hero-western-ghats.jpg"
                        fallbackSrc="/images/hero-western-ghats.jpg"
                        alt={`Upcoming weekend departure slot ${idx + 1}`}
                        fill
                        loading="eager"
                        showPlaceholder={false}
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                      />
                      <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#0f291e]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
                        Weekend Slot {idx + 1}
                      </span>
                    </div>
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <h2 className="font-editorial text-lg font-semibold text-[#0f291e] leading-snug">
                          New Weekend Batch Coming Soon
                        </h2>
                        <p className="text-xs text-[#526058] line-clamp-2">
                          Guided Western Ghats weekend departures are published regularly.
                        </p>
                      </div>
                      <Link
                        href="/contact"
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#b8431d] hover:underline"
                      >
                        Enquire for Weekend Dates
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                );
              }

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
                  key={ev.id}
                  className={`group rounded-2xl overflow-hidden border border-black/5 bg-[#FFFFFF] shadow-[0_12px_36px_-10px_rgba(23,23,23,0.14)] flex flex-col text-[#1A241F] hover:shadow-[0_18px_42px_-12px_rgba(23,23,23,0.2)] transition-all shrink-0 snap-start md:w-auto md:max-w-none ${
                    weekendEvents.length === 1
                      ? "w-full"
                      : "w-[84vw] max-w-[330px]"
                  }`}
                >
                  <Link href={href} className="relative h-32 sm:h-36 w-full bg-[#0f291e]/15 overflow-hidden block">
                    <SafeImage
                      src={coverUrl}
                      fallbackSrc={getEventCoverImageUrl(ev.category, null)}
                      alt={ev.cover_image_alt || ev.title}
                      fill
                      loading="eager"
                      showPlaceholder={false}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0f291e]/80 via-transparent to-transparent"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#0f291e]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
                      {EVENT_CATEGORY_LABELS[ev.category]}
                    </span>
                    {details.difficulty && (
                      <span className="absolute top-3 right-3 inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#0f291e]">
                        {details.difficulty}
                      </span>
                    )}
                    <span className="absolute bottom-2.5 left-3 text-xs font-semibold text-[#FFFFFF]">
                      {dateLabel}
                    </span>
                  </Link>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <h2 className="font-editorial text-lg font-semibold leading-snug text-[#0f291e] line-clamp-1">
                        <Link href={href} className="hover:text-[#0f291e] transition-colors">
                          {ev.title}
                        </Link>
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526058]">
                        <span className="inline-flex items-center gap-1 truncate max-w-full">
                          <MapPin className="h-3.5 w-3.5 text-[#0f291e] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {(ev.location || "Western Ghats, Karnataka").replace(/,([^\s])/g, ", $1")}
                          </span>
                        </span>
                        {details.duration && (
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <Clock className="h-3.5 w-3.5 text-[#0f291e]" aria-hidden="true" />
                            {details.duration}
                          </span>
                        )}
                        {seats.label && (
                          <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-[#0f291e]">
                            <Users className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                            {seats.label}
                          </span>
                        )}
                      </div>
                      <TripSpecsAccordion
                        variant="light"
                        fitnessRequirements={details.fitnessRequirements || details.ageRequirement}
                        inclusions={details.inclusions}
                        exclusions={details.exclusions}
                        itinerary={details.itinerary}
                        bookHref={ev.status === "published" ? `${href}#register` : href}
                        bookLabel={ev.status === "published" ? "Book Adventure" : "View Details"}
                        quickBookTarget={eventToQuickBookTarget(ev)}
                      />
                    </div>
                    <div className="pt-3 border-t border-black/6 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-base font-bold text-[#0f291e]">
                          {formatINR(ev.price)}
                        </span>
                        {ev.price !== null && ev.price > 0 && (
                          <span className="text-[11px] text-[#526058] ml-1">/ person</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {cardWhatsappHref && (
                          <a
                            href={cardWhatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`WhatsApp enquiry for ${ev.title}`}
                            className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-[#0f291e]/30 bg-[#FAF9F6] text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
                          >
                            <MessageCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <QuickBookButton
                          target={eventToQuickBookTarget(ev)}
                          fallbackHref={href}
                          label="Book Now"
                          fallbackLabel="View Details"
                          className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl bg-[#b8431d] px-4 py-2 sm:py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 02 — ADVENTURE CATEGORIES (COMPACT) */}
      <section
        id="adventure-categories"
        className="py-8 sm:py-12 bg-[#FFFFFF] border-y border-black/5"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
                Curated Experiences
              </p>
              <h2 className="font-editorial text-[clamp(1.4rem,3.2vw,2.1rem)] leading-[1.15] font-semibold text-[#0f291e]">
                Find Your Next Adventure
              </h2>
            </div>
            <Link
              href="/events"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f291e] hover:underline shrink-0"
            >
              View Schedule <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {ADVENTURE_CATEGORIES.map((cat) => (
              <Link
                key={cat.key}
                href={cat.href}
                className="group relative aspect-[4/3] sm:aspect-[16/11] lg:aspect-[5/4] overflow-hidden rounded-xl sm:rounded-2xl bg-[#0f291e] shadow-[0_8px_22px_-8px_rgba(23,23,23,0.18)] flex flex-col justify-end p-3 sm:p-4"
              >
                <SafeImage
                  src={cat.image}
                  fallbackSrc={cat.image}
                  alt={cat.alt}
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0f291e]/95 via-[#0f291e]/35 to-transparent"
                />
                <div className="relative z-10 space-y-0.5 sm:space-y-1 text-[#FFFFFF]">
                  <span className="inline-block rounded-full bg-white/15 backdrop-blur-md px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#FAF9F6]">
                    {cat.eyebrow}
                  </span>
                  <h3 className="font-editorial text-base sm:text-xl font-semibold leading-tight">
                    {cat.title}
                  </h3>
                  <p className="hidden md:block text-[11px] text-[#FAF9F6]/85 leading-snug line-clamp-1">
                    {cat.description}
                  </p>
                  <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-[#b8431d] group-hover:bg-[#963414] px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#FFFFFF] transition-colors shadow-xs">
                    Explore {cat.title}
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04 — UPCOMING EVENTS CALENDAR */}
      <section id="upcoming-calendar" className="py-12 sm:py-20 lg:py-24 bg-[#FAF9F6]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
                Live Departure Schedule
              </p>
              <h2 className="font-editorial text-[clamp(1.65rem,4vw,2.75rem)] leading-[1.12] font-semibold text-[#0f291e]">
                Mark Your Next Adventure
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 text-sm font-semibold text-[#0f291e] hover:underline self-start sm:self-auto"
            >
              View all events <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <EventCalendar
            events={allEvents}
            whatsappNumber={settings.whatsapp_number}
          />
        </div>
      </section>

      {/* SECTION 04.5 — DECATHLON TREK & CAMPING GEAR */}
      <DecathlonGearSection />

      {/* SECTION 05 — VOLUNTEER EVENTS */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#FFFFFF] border-y border-black/5">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
                Conservation &amp; Community
              </p>
              <h2 className="font-editorial text-[clamp(1.65rem,4vw,2.75rem)] leading-[1.12] font-semibold text-[#0f291e]">
                Give Back to Nature
              </h2>
              <p className="text-sm sm:text-base text-[#1A241F]/80 leading-relaxed">
                Be part of something meaningful. Join our community initiatives and help protect the natural environment.
              </p>
            </div>
            <Link
              href="/volunteers"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#0f291e]/30 bg-[#FAF9F6] px-5 py-2.5 text-sm font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors shrink-0 self-start md:self-auto"
            >
              Volunteers Program
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {volunteerEvents.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl bg-[#FAF9F6] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-10">
              <div className="lg:col-span-5 relative aspect-[4/3] overflow-hidden rounded-xl">
                <SafeImage
                  src="/images/volunteer-cleanup.jpg"
                  fallbackSrc="/images/volunteer-cleanup.jpg"
                  alt="Volunteers planting saplings and cleaning forest trails"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-editorial text-2xl font-semibold text-[#0f291e]">
                  Upcoming Conservation Drives
                </h3>
                <p className="text-sm sm:text-base text-[#526058] leading-relaxed">
                  Our community leads plastic cleanup drives, trek trail cleanups, native sapling plantations, and environmental awareness programs. New volunteer dates are published here as soon as they are scheduled.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/volunteers"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b8431d] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
                  >
                    Explore Volunteer Initiatives
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0f291e]/30 bg-[#0f291e]/5 px-6 py-2.5 text-sm font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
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
                <ConservationCommitmentsPanel />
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

      {/* SECTION 06 — TREK LEADERS */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#FAF9F6]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e]">
                Experienced Guides
              </p>
              <h2 className="font-editorial text-[clamp(1.65rem,4vw,2.75rem)] leading-[1.12] font-semibold text-[#0f291e]">
                The People Behind the Journey
              </h2>
            </div>
            <Link
              href="/trek-leaders"
              className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 text-sm font-semibold text-[#0f291e] hover:underline self-start sm:self-auto"
            >
              All Trek Leaders <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {trekLeaders.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h3 className="font-editorial text-2xl font-semibold text-[#0f291e]">
                  Meet Our Trek Leaders
                </h3>
                <p className="text-sm sm:text-base text-[#526058]">
                  Our treks and outdoor journeys are led by experienced Western Ghats guides trained in trail safety and nature interpretation.
                </p>
              </div>
              <Link
                href="/trek-leaders"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0f291e] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1A241F] transition-colors shrink-0 shadow-xs"
              >
                View Trek Leaders <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
              className={`grid grid-cols-1 gap-8 ${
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

      {/* SECTION 07 — GOOGLE REVIEW */}
      <section className="py-12 sm:py-16 bg-[#FFFFFF] border-t border-black/5">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#FAF9F6] border border-black/5 shadow-[0_6px_28px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-10 lg:p-12 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0f291e] inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
                Community Feedback
              </p>
              <h2 className="font-editorial text-[clamp(1.5rem,3.5vw,2.25rem)] leading-[1.15] font-semibold text-[#0f291e]">
                Share Your Kaggadu Experience
              </h2>
              <p className="text-sm sm:text-base text-[#1A241F]/80">
                Trekked, camped, or volunteered with us? Your review helps fellow nature lovers discover Kaggadu Adventures.
              </p>
            </div>
            <a
              href={
                settings.google_review_url ||
                "https://g.page/r/Cbm5xxD4yuq-EAI/review"
              }
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#0f291e] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1A241F] transition-colors shrink-0 shadow-xs"
            >
              <Star className="h-4 w-4 text-[#b8431d]" aria-hidden="true" />
              Leave a Google Review
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 07.2 — WHY TREK WITH KAGGADU (KANNADA & ENGLISH) */}
      <section className="py-12 sm:py-20 lg:py-24 bg-[#FAF9F6] border-t border-black/5">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
          {/* Top Row: Editorial Intro + Sunrise Trail Photo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 sm:space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-kannada inline-flex items-center rounded-full bg-[#0f291e]/10 px-3 py-1 text-[11px] sm:text-xs font-semibold text-[#0f291e]">
                    ಚಾರಣದ ವಿವರ ಮತ್ತು ಪ್ರಯೋಜನಗಳು
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#b8431d]/10 px-3 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#963414]">
                    Benefits of Trekking
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="font-editorial text-[clamp(1.65rem,4vw,2.6rem)] font-semibold text-[#0f291e] leading-[1.15]">
                  Why Trek With Kaggadu Adventures
                </h2>
                <p className="font-kannada text-base sm:text-xl font-bold text-[#0f291e] leading-snug">
                  ಪ್ರಕೃತಿಯೊಂದಿಗೆ ನಡೆಯಿರಿ — ಚಾರಣದ ವಿವರ ಮತ್ತು ಪ್ರಯೋಜನಗಳು
                </p>
              </div>

              <p className="text-sm sm:text-base text-[#1A241F]/80 leading-relaxed max-w-xl">
                {settings.intro_body}
              </p>

              <div className="pt-1 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                <Link
                  href="/treks"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#b8431d] px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs text-center"
                >
                  Explore Treks
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href="/events"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#0f291e]/15 bg-[#FFFFFF] px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors text-center shadow-xs"
                >
                  Upcoming Batches
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-black/5 bg-[#E3E6E2]/40 shadow-[0_8px_28px_-8px_rgba(23,23,23,0.12)]">
                <SafeImage
                  src={settings.intro_image_url}
                  fallbackSrc="/images/intro-trail.jpg"
                  alt="Trekkers watching golden sunrise over misty Western Ghats mountain ridges"
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0f291e]/60 via-transparent to-transparent"
                />
                <p className="absolute bottom-4 left-4 right-4 text-xs font-medium uppercase tracking-[0.18em] text-[#FAF9F6]">
                  {settings.supporting_tagline}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Row: Full-Width Kannada & English Point-Wise Benefit Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {BENEFIT_LANGUAGE_BLOCKS.map((block) => (
              <div
                key={block.key}
                className={`rounded-2xl border overflow-hidden shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] flex flex-col ${block.cardClass}`}
              >
                <div
                  className={`h-1.5 w-full ${
                    block.isKannada ? "bg-[#0f291e]" : "bg-[#b8431d]"
                  }`}
                  aria-hidden="true"
                />
                <div className="p-5 sm:p-8 space-y-4 sm:space-y-5 flex-1">
                  <div
                    className={`pb-3 border-b flex items-center justify-between gap-3 ${block.headerBorderClass}`}
                  >
                    <h3
                      className={`${block.isKannada ? "font-kannada " : ""}text-lg sm:text-xl font-bold text-[#0f291e]`}
                    >
                      {block.heading}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                        block.isKannada
                          ? "bg-[#0f291e]/12 text-[#0f291e]"
                          : "bg-[#b8431d]/12 text-[#b8431d]"
                      }`}
                    >
                      {block.isKannada ? "ಕನ್ನಡ" : "English"}
                    </span>
                  </div>
                  <ol className={`space-y-4 ${block.isKannada ? "font-kannada" : ""}`}>
                    {block.points.map((pt) => (
                      <li key={pt.num} className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 ${block.numBadgeClass}`}
                        >
                          {pt.num}
                        </span>
                        <div className="space-y-0.5">
                          <p className="text-sm sm:text-[15px] font-bold text-[#0f291e]">
                            {pt.title}
                          </p>
                          <p className={`text-xs sm:text-sm leading-relaxed ${block.detailClass}`}>
                            {pt.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST & QUALITY BAR */}
      <section aria-label="Kaggadu Adventures Standards" className="bg-[#FFFFFF] border-t border-black/5">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {TRUST_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0f291e]/10 text-[#0f291e]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[#0f291e] leading-snug">{item.title}</p>
                    <p className="text-[11px] sm:text-xs text-[#526058] leading-snug">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 08 — CALL TO ACTION */}
      <section className="py-14 sm:py-24 bg-[#0f291e] text-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
          <h2 className="font-editorial text-[clamp(1.85rem,4.5vw,3rem)] leading-[1.12] font-semibold max-w-2xl mx-auto">
            Your Next Story Starts Here
          </h2>
          <p className="text-sm sm:text-lg text-[#FAF9F6]/85 max-w-xl mx-auto">
            The mountains are calling. Discover your next experience with Kaggadu Adventures.
          </p>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2.5 sm:gap-4 pt-1 sm:pt-2 max-w-xl sm:max-w-none mx-auto">
            <Link
              href="/events"
              className="col-span-2 sm:col-span-1 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#b8431d] px-7 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-sm"
            >
              Explore Adventures
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/20 bg-[#1A241F] px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#0f291e] transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-[#FFFFFF] shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow Kaggadu Adventures on Instagram"
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/20 bg-gradient-to-r from-[#831843] to-[#b8431d] px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:brightness-110 transition-all shadow-sm ${
                !whatsappUrl ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <InstagramIcon className="h-4 w-4 shrink-0" />
              <span>Follow Instagram</span>
            </a>
            <Link
              href="/contact"
              className="col-span-2 sm:col-span-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/40 px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-white/10 transition-colors"
            >
              Contact Us
            </Link>
          </div>
          {(settings.contact_phone || settings.secondary_phone) && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs sm:text-sm text-[#CBD5CE]">
              <span className="w-full sm:w-auto uppercase tracking-[0.16em] text-[11px] font-semibold text-[#CBD5CE]/80">
                Direct Helpline:
              </span>
              {settings.contact_phone && (
                <a
                  href={`tel:${settings.contact_phone}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-[#FFFFFF]/5 px-3.5 py-1.5 font-medium text-[#FFFFFF] hover:border-[#b8431d] hover:bg-[#b8431d] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#FFFFFF]" aria-hidden="true" />
                  {settings.contact_phone}
                </a>
              )}
              {settings.secondary_phone && (
                <a
                  href={`tel:${settings.secondary_phone}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-[#FFFFFF]/5 px-3.5 py-1.5 font-medium text-[#FFFFFF] hover:border-[#b8431d] hover:bg-[#b8431d] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#FFFFFF]" aria-hidden="true" />
                  {settings.secondary_phone}
                </a>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
