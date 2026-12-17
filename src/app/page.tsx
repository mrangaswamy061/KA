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
import { SafeImage } from "@/components/ui/SafeImage";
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
    title: "TREKS",
    description: "Explore mountain trails, peaks and hidden landscapes.",
    href: "/treks",
    image: "/images/category-treks.jpg",
    alt: "Misty mountain peak and winding ridge trail in the Western Ghats",
  },
  {
    key: "trips",
    eyebrow: "Coastal & Heritage",
    title: "TRIPS",
    description:
      "Discover beautiful destinations, coastal escapes and unforgettable journeys.",
    href: "/trips",
    image: "/images/category-trips.jpg",
    alt: "Palm-fringed coastal cliff overlooking turquoise Arabian Sea waves",
  },
  {
    key: "camping",
    eyebrow: "Forest & Stargazing",
    title: "CAMPING",
    description:
      "Experience peaceful nights, campfires and the beauty of the outdoors.",
    href: "/camping",
    image: "/images/category-camping.jpg",
    alt: "Canvas tents with warm lantern glow in a quiet forest clearing at dusk",
  },
  {
    key: "kids",
    eyebrow: "Ages 7–14",
    title: "FOR KIDS",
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
    cardClass: "border-[#3E6B48]/35 bg-[#FFFFFF]",
    headerBorderClass: "border-[#CBD5CE]",
    headingClass: "text-base sm:text-lg font-bold text-[#1B2E2B]",
    numBadgeClass: "bg-[#3E6B48] text-[#FFFFFF]",
    detailClass: "text-[#1E2421]/80",
    points: KANNADA_TREKKING_POINTS,
  },
  {
    key: "english",
    heading: "Trekking Benefits",
    isKannada: false,
    cardClass: "border-[#D96B27]/35 bg-[#FFFFFF]",
    headerBorderClass: "border-[#CBD5CE]",
    headingClass: "font-editorial text-base sm:text-lg font-bold text-[#1B2E2B]",
    numBadgeClass: "bg-[#D96B27] text-[#FFFFFF]",
    detailClass: "text-[#1E2421]/80",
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
        className="relative min-h-[82vh] flex items-end pb-16 sm:pb-24 pt-24 sm:pt-28 overflow-hidden bg-[#1B2E2B]"
      >
        <SafeImage
          src={settings.hero_image_url}
          fallbackSrc="/images/hero-western-ghats.jpg"
          alt="Trekkers overlooking lush green Western Ghats mountain ridges"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_30%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1B2E2B]/95 via-[#1B2E2B]/55 to-[#1B2E2B]/25"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-6 animate-editorial-in">
          <div className="max-w-3xl space-y-4 text-[#FFFFFF]">
            <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#CBD5CE]/35 bg-[#1B2E2B]/75 backdrop-blur-xs px-3.5 py-1 text-[11px] sm:text-xs font-medium uppercase tracking-[0.14em] sm:tracking-[0.2em] text-[#F4F5F2]">
              <MapPin className="h-3.5 w-3.5 text-[#D96B27] shrink-0" aria-hidden="true" />
              <span className="truncate">{settings.office_location}</span>
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05]">
              {settings.hero_title}
            </h1>
            <p className="text-sm sm:text-base text-[#F4F5F2]/90 max-w-2xl leading-relaxed">
              {settings.hero_subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#adventure-categories"
                className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-5 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-sm"
              >
                EXPLORE ADVENTURES
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#upcoming-calendar"
                className="inline-flex items-center gap-2 rounded-md border border-[#FFFFFF]/75 bg-[#1B2E2B]/55 backdrop-blur-xs px-5 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1B2E2B]/80 transition-colors"
              >
                UPCOMING EVENTS
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#3E6B48] bg-[#3E6B48]/95 px-5 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-[#FFFFFF]" aria-hidden="true" />
                  WHATSAPP US
                </a>
              )}
            </div>
          </div>

          {/* 3 Upcoming Weekend Events right below Hero Title */}
          <div className="pt-4 border-t border-[#FFFFFF]/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#CBD5CE] inline-flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
                Upcoming Weekend Events
              </p>
              <Link
                href="/events"
                className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#F4F5F2] hover:text-[#FFFFFF] hover:underline"
              >
                View Full Schedule <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, idx) => {
                const ev = weekendEvents[idx];
                if (!ev) {
                  return (
                    <div
                      key={`weekend-slot-${idx}`}
                      className="rounded-xl overflow-hidden border border-[#CBD5CE]/25 bg-[#1B2E2B]/85 backdrop-blur-md flex flex-col text-[#FFFFFF]"
                    >
                      <div className="relative h-28 w-full bg-[#3E6B48]/40">
                        <SafeImage
                          src="/images/hero-western-ghats.jpg"
                          fallbackSrc="/images/hero-western-ghats.jpg"
                          alt={`Upcoming weekend departure slot ${idx + 1}`}
                          fill
                          loading="eager"
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover opacity-80"
                        />
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-[#1B2E2B]/90 border border-[#CBD5CE]/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#CBD5CE]">
                          Weekend Slot {idx + 1}
                        </span>
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div className="space-y-1">
                          <h2 className="font-editorial text-lg font-semibold text-[#FFFFFF] leading-snug">
                            New Weekend Batch Coming Soon
                          </h2>
                          <p className="text-xs text-[#F4F5F2]/80 line-clamp-2">
                            Guided Western Ghats weekend departures are published regularly.
                          </p>
                        </div>
                        <Link
                          href="/contact"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D96B27] hover:underline pt-1"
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
                    className="group rounded-xl overflow-hidden border border-[#CBD5CE]/25 bg-[#1B2E2B]/88 backdrop-blur-md flex flex-col text-[#FFFFFF] hover:border-[#D96B27] transition-colors"
                  >
                    <Link href={href} className="relative h-28 w-full bg-[#3E6B48]/40 overflow-hidden block">
                      <SafeImage
                        src={coverUrl}
                        fallbackSrc={getEventCoverImageUrl(ev.category, null)}
                        alt={ev.cover_image_alt || ev.title}
                        fill
                        loading="eager"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#1B2E2B]/85 via-transparent to-transparent"
                      />
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-[#1B2E2B]/90 border border-[#CBD5CE]/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4F5F2]">
                        {EVENT_CATEGORY_LABELS[ev.category]}
                      </span>
                      {details.difficulty && (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center rounded-full bg-[#1B2E2B]/90 border border-[#CBD5CE]/35 px-2 py-0.5 text-[10px] font-semibold text-[#F4F5F2]">
                          {details.difficulty}
                        </span>
                      )}
                      <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-[#FFFFFF]">
                        {dateLabel}
                      </span>
                    </Link>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-1.5">
                        <h2 className="font-editorial text-lg font-semibold leading-snug text-[#FFFFFF] line-clamp-1">
                          {ev.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#F4F5F2]/85">
                          <span className="inline-flex items-center gap-1 truncate max-w-full">
                            <MapPin className="h-3 w-3 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                            <span className="truncate">{ev.location || "Western Ghats, Karnataka"}</span>
                          </span>
                          {details.duration && (
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <Clock className="h-3 w-3 text-[#CBD5CE]" aria-hidden="true" />
                              {details.duration}
                            </span>
                          )}
                          {seats.label && (
                            <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-[#F4F5F2]">
                              <Users className="h-3 w-3 text-[#D96B27]" aria-hidden="true" />
                              {seats.label}
                            </span>
                          )}
                        </div>
                        <TripSpecsAccordion
                          variant="dark"
                          fitnessRequirements={details.fitnessRequirements || details.ageRequirement}
                          inclusions={details.inclusions}
                          exclusions={details.exclusions}
                          itinerary={details.itinerary}
                          bookHref={ev.status === "published" ? `${href}#register` : href}
                          bookLabel={ev.status === "published" ? "Book Adventure" : "View Details"}
                        />
                      </div>
                      <div className="pt-2 border-t border-[#FFFFFF]/15 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-[#FFFFFF]">
                            {formatINR(ev.price)}
                          </span>
                          {ev.price !== null && ev.price > 0 && (
                            <span className="text-[10px] text-[#F4F5F2]/75 ml-1">/ person</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {cardWhatsappHref && (
                            <a
                              href={cardWhatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`WhatsApp enquiry for ${ev.title}`}
                              className="inline-flex items-center justify-center rounded-md border border-[#CBD5CE]/45 bg-[#3E6B48]/85 p-1.5 text-[#FFFFFF] hover:bg-[#3E6B48] transition-colors"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <Link
                            href={ev.status === "published" ? `${href}#register` : href}
                            className="inline-flex items-center gap-1 rounded-md bg-[#D96B27] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                          >
                            {ev.status === "published" ? "Book / Register" : "View Details"}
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
        </div>
      </section>

      {/* TRUST & QUALITY BAR */}
      <section aria-label="Kaggadu Adventures Standards" className="bg-[#FFFFFF] border-b border-[#CBD5CE]/80">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {TRUST_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F4F5F2] border border-[#CBD5CE] text-[#3E6B48]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#1B2E2B]">{item.title}</p>
                    <p className="text-xs text-[#52615B] leading-snug">{item.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 02 — TREKKING DETAILS & BENEFITS (KANNADA & ENGLISH) */}
      <section className="py-16 sm:py-24 bg-[#F4F5F2]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
          {/* Top Row: Editorial Intro + Sunrise Trail Photo */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-3">
                <div className="flex h-1.5 w-28 rounded-full overflow-hidden shadow-xs" aria-hidden="true">
                  <span className="w-1/2 bg-[#3E6B48]" />
                  <span className="w-1/2 bg-[#D96B27]" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-kannada inline-flex items-center rounded-full bg-[#3E6B48]/12 border border-[#3E6B48]/35 px-3.5 py-1 text-xs font-semibold text-[#1B2E2B]">
                    ಚಾರಣದ ವಿವರ ಮತ್ತು ಪ್ರಯೋಜನಗಳು
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#D96B27]/12 border border-[#D96B27]/35 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#1B2E2B]">
                    Benefits & Details of Trekking
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#1B2E2B] leading-[1.15]">
                  Why Trek With Kaggadu Adventures
                </h2>
                <p className="font-kannada text-lg sm:text-xl font-bold text-[#3E6B48] leading-snug">
                  ಪ್ರಕೃತಿಯೊಂದಿಗೆ ನಡೆಯಿರಿ — ಚಾರಣದ ವಿವರ ಮತ್ತು ಪ್ರಯೋಜನಗಳು
                </p>
              </div>

              <p className="text-sm sm:text-base text-[#1E2421]/80 leading-relaxed max-w-xl">
                {settings.intro_body}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  href="/treks"
                  className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
                >
                  Explore All Treks
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-5 py-3 text-sm font-semibold text-[#1B2E2B] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                >
                  View Upcoming Batches
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#CBD5CE] bg-[#CBD5CE]/30 shadow-sm">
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
                  className="absolute inset-0 bg-gradient-to-t from-[#1B2E2B]/55 via-transparent to-transparent"
                />
                <p className="absolute bottom-4 left-4 right-4 text-xs font-medium uppercase tracking-[0.18em] text-[#F4F5F2]">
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
                className={`rounded-2xl border overflow-hidden shadow-xs flex flex-col ${block.cardClass}`}
              >
                <div
                  className={`h-1.5 w-full ${
                    block.isKannada ? "bg-[#3E6B48]" : "bg-[#D96B27]"
                  }`}
                  aria-hidden="true"
                />
                <div className="p-6 sm:p-8 space-y-5 flex-1">
                  <div
                    className={`pb-3 border-b flex items-center justify-between gap-3 ${block.headerBorderClass}`}
                  >
                    <h3
                      className={`${block.isKannada ? "font-kannada " : ""}text-lg sm:text-xl font-bold text-[#1B2E2B]`}
                    >
                      {block.heading}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                        block.isKannada
                          ? "bg-[#3E6B48]/12 text-[#3E6B48]"
                          : "bg-[#D96B27]/12 text-[#D96B27]"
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
                          <p className="text-sm sm:text-[15px] font-bold text-[#1B2E2B]">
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

      {/* SECTION 03 — ADVENTURE CATEGORIES */}
      <section
        id="adventure-categories"
        className="py-20 sm:py-28 bg-[#FFFFFF] border-y border-[#CBD5CE]/70"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
              Curated Experiences
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1B2E2B]">
              FIND YOUR NEXT ADVENTURE.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ADVENTURE_CATEGORIES.map((cat) => (
              <article
                key={cat.key}
                className="group flex flex-col overflow-hidden rounded-xl bg-[#F4F5F2] border border-[#CBD5CE] transition-all hover:border-[#3E6B48] hover:shadow-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#CBD5CE]/40">
                  <SafeImage
                    src={cat.image}
                    fallbackSrc={cat.image}
                    alt={cat.alt}
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-[#1B2E2B]/85 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F4F5F2]">
                    {cat.eyebrow}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                      {cat.title}
                    </h3>
                    <p className="text-sm text-[#1E2421]/80 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                  <Link
                    href={cat.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E6B48] hover:text-[#1B2E2B]"
                  >
                    Explore {cat.title}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04 — UPCOMING EVENTS CALENDAR */}
      <section id="upcoming-calendar" className="py-20 sm:py-28 bg-[#F4F5F2]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
                Live Departure Schedule
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1B2E2B]">
                MARK YOUR NEXT ADVENTURE.
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E6B48] hover:underline"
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

      {/* SECTION 05 — VOLUNTEER EVENTS */}
      <section className="py-20 sm:py-28 bg-[#FFFFFF] border-y border-[#CBD5CE]/70">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
                Conservation & Community
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1B2E2B]">
                GIVE BACK TO NATURE.
              </h2>
              <p className="text-base text-[#1E2421]/80 leading-relaxed">
                Be part of something meaningful. Join our community initiatives and help protect the natural environment.
              </p>
            </div>
            <Link
              href="/volunteers"
              className="inline-flex items-center gap-2 rounded-md border border-[#3E6B48] px-5 py-2.5 text-sm font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors shrink-0"
            >
              Volunteers Program
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {volunteerEvents.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-xl bg-[#F4F5F2] border border-[#CBD5CE] p-6 sm:p-10">
              <div className="lg:col-span-5 relative aspect-[4/3] overflow-hidden rounded-lg">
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
                <h3 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                  Upcoming Conservation Drives
                </h3>
                <p className="text-sm sm:text-base text-[#1E2421]/80 leading-relaxed">
                  Our community leads plastic cleanup drives, trek trail cleanups, native sapling plantations, and environmental awareness programs. New volunteer dates are published here as soon as they are scheduled.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/volunteers"
                    className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                  >
                    Explore Volunteer Initiatives
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-md border border-[#3E6B48] px-5 py-2.5 text-sm font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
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
      <section className="py-20 sm:py-28 bg-[#F4F5F2]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
                Experienced Guides
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#1B2E2B]">
                THE PEOPLE BEHIND THE JOURNEY.
              </h2>
            </div>
            <Link
              href="/trek-leaders"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E6B48] hover:underline"
            >
              All Trek Leaders <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {trekLeaders.length === 0 ? (
            <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h3 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                  Meet Our Trek Leaders
                </h3>
                <p className="text-sm sm:text-base text-[#1E2421]/80">
                  Our treks and outdoor journeys are led by experienced Western Ghats guides trained in trail safety and nature interpretation.
                </p>
              </div>
              <Link
                href="/trek-leaders"
                className="inline-flex items-center gap-2 rounded-md bg-[#1B2E2B] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] transition-colors shrink-0"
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
      <section className="py-16 sm:py-20 bg-[#FFFFFF] border-t border-[#CBD5CE]/70">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl bg-[#F4F5F2] border border-[#CBD5CE] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48] inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
                Community Feedback
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#1B2E2B]">
                Share Your Kaggadu Experience.
              </h2>
              <p className="text-sm sm:text-base text-[#1E2421]/80">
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
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#1B2E2B] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] transition-colors shrink-0"
            >
              <Star className="h-4 w-4 text-[#D96B27]" aria-hidden="true" />
              Leave a Google Review
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 08 — CALL TO ACTION */}
      <section className="py-20 sm:py-28 bg-[#1B2E2B] text-[#FFFFFF]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="font-editorial text-3xl sm:text-5xl font-semibold max-w-2xl mx-auto leading-tight">
            YOUR NEXT STORY STARTS HERE.
          </h2>
          <p className="text-base sm:text-lg text-[#F4F5F2]/85 max-w-xl mx-auto">
            The mountains are calling. Discover your next experience with Kaggadu Adventures.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-md bg-[#D96B27] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-sm"
            >
              Explore Adventures
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#CBD5CE]/40 bg-[#3E6B48] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#2F5438] transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-[#FFFFFF]" aria-hidden="true" />
                Enquire on WhatsApp
              </a>
            )}
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-md border border-[#FFFFFF]/60 px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#FFFFFF]/10 transition-colors"
            >
              Contact Us
            </Link>
          </div>
          {(settings.contact_phone || settings.secondary_phone) && (
            <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs sm:text-sm text-[#CBD5CE]">
              <span className="uppercase tracking-[0.16em] text-[11px] font-semibold text-[#CBD5CE]/80">
                Direct Helpline:
              </span>
              {settings.contact_phone && (
                <a
                  href={`tel:${settings.contact_phone}`}
                  className="inline-flex items-center gap-1.5 font-medium text-[#FFFFFF] hover:text-[#D96B27] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
                  {settings.contact_phone}
                </a>
              )}
              {settings.secondary_phone && (
                <a
                  href={`tel:${settings.secondary_phone}`}
                  className="inline-flex items-center gap-1.5 font-medium text-[#FFFFFF] hover:text-[#D96B27] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#D96B27]" aria-hidden="true" />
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
