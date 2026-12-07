import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  Calendar,
  Sparkles,
  Star,
  MessageCircle,
  Phone,
} from "lucide-react";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import {
  getPublishedEvents,
  getPublishedTrekLeaders,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import { EventCalendar } from "@/components/calendar/EventCalendar";
import {
  EVENT_CATEGORY_LABELS,
  getEventCoverImageUrl,
  pickUpcomingWeekendEvents,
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
    title: "TREKS",
    description: "Explore mountain trails, peaks and hidden landscapes.",
    href: "/treks",
    image: "/images/category-treks.jpg",
    alt: "Misty mountain peak and winding ridge trail in the Western Ghats",
  },
  {
    key: "trips",
    title: "TRIPS",
    description:
      "Discover beautiful destinations, coastal escapes and unforgettable journeys.",
    href: "/trips",
    image: "/images/category-trips.jpg",
    alt: "Palm-fringed coastal cliff overlooking turquoise Arabian Sea waves",
  },
  {
    key: "camping",
    title: "CAMPING",
    description:
      "Experience peaceful nights, campfires and the beauty of the outdoors.",
    href: "/camping",
    image: "/images/category-camping.jpg",
    alt: "Canvas tents with warm lantern glow in a quiet forest clearing at dusk",
  },
  {
    key: "kids",
    title: "FOR KIDS",
    description:
      "Introduce children to nature through guided outdoor learning and adventure programs.",
    href: "/kids",
    image: "/images/category-kids.jpg",
    alt: "Children exploring a forest stream with a nature guide",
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
    heading: "ಕನ್ನಡ — ಚಾರಣದ ಪ್ರಯೋಜನಗಳು",
    badge: "ಕನ್ನಡ",
    isKannada: true,
    cardClass: "border-[#EAB308] bg-[#FEF08A]/85",
    headerBorderClass: "border-[#CA8A04]/40",
    headingClass: "text-base sm:text-lg font-bold text-[#991B1B]",
    badgeClass: "bg-[#B91C1C] text-[#FEF08A]",
    numBadgeClass: "bg-[#B91C1C] text-[#FEF08A]",
    detailClass: "text-[#7F1D1D]",
    points: KANNADA_TREKKING_POINTS,
  },
  {
    key: "english",
    heading: "English — Trekking Benefits",
    badge: "English",
    isKannada: false,
    cardClass: "border-[#B91C1C] bg-[#FEF2F2]",
    headerBorderClass: "border-[#B91C1C]/25",
    headingClass: "font-editorial text-base sm:text-lg font-bold text-[#991B1B]",
    badgeClass: "bg-[#FACC15] border border-[#CA8A04] uppercase tracking-wider text-[#991B1B]",
    numBadgeClass: "bg-[#FACC15] border border-[#CA8A04] text-[#991B1B]",
    detailClass: "text-[#7F1D1D]/95",
    points: ENGLISH_TREKKING_POINTS,
  },
];

export default async function HomePage() {
  const [settings, allEvents, trekLeaders] = await Promise.all([
    getWebsiteSettings(),
    getPublishedEvents(),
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

  return (
    <div className="flex flex-col">
      {/* SECTION 01 — HERO */}
      <section
        data-home-hero="true"
        className="relative min-h-[82vh] flex items-end pb-16 sm:pb-24 pt-20 sm:pt-24 overflow-hidden bg-[#18372D]"
      >
        <Image
          src={settings.hero_image_url || "/images/hero-western-ghats.jpg"}
          alt="Western Ghats mountain ridges at sunrise"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#18372D]/95 via-[#18372D]/55 to-[#18372D]/35"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="max-w-3xl space-y-3.5 text-[#FFFDF8]">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#FFFDF8]/30 bg-[#18372D]/50 px-3.5 py-1 text-xs font-medium uppercase tracking-[0.2em] text-[#F6F4ED]">
              <MapPin className="h-3.5 w-3.5 text-[#A8B8A0]" aria-hidden="true" />
              {settings.office_location}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05]">
              {settings.hero_title}
            </h1>
            <p className="text-sm sm:text-base text-[#F6F4ED]/90 max-w-2xl leading-relaxed">
              {settings.hero_subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#adventure-categories"
                className="inline-flex items-center gap-2 rounded-md bg-[#FFFDF8] px-5 py-2.5 text-sm font-semibold text-[#18372D] hover:bg-[#F6F4ED] transition-colors"
              >
                EXPLORE ADVENTURES
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#upcoming-calendar"
                className="inline-flex items-center gap-2 rounded-md border border-[#FFFDF8]/60 bg-transparent px-5 py-2.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#FFFDF8]/10 transition-colors"
              >
                UPCOMING EVENTS
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-[#A8B8A0]/70 bg-[#244B3C]/80 px-5 py-2.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#244B3C] transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-[#A8B8A0]" aria-hidden="true" />
                  WHATSAPP US
                </a>
              )}
            </div>
          </div>

          {/* 3 Upcoming Weekend Events right below Hero Title */}
          <div className="pt-4 border-t border-[#FFFDF8]/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A8B8A0] inline-flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Upcoming Weekend Events
              </p>
              <Link
                href="/events"
                className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#FFFDF8]/90 hover:text-[#FFFDF8] hover:underline"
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
                      className="rounded-xl overflow-hidden border border-[#FFFDF8]/20 bg-[#18372D]/80 backdrop-blur-md flex flex-col text-[#FFFDF8]"
                    >
                      <div className="relative h-28 w-full bg-[#244B3C]">
                        <Image
                          src="/images/hero-western-ghats.jpg"
                          alt={`Upcoming weekend departure slot ${idx + 1}`}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover opacity-80"
                        />
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-[#18372D]/85 border border-[#A8B8A0]/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A8B8A0]">
                          Weekend Slot {idx + 1}
                        </span>
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div className="space-y-1">
                          <h2 className="font-editorial text-lg font-semibold text-[#FFFDF8] leading-snug">
                            New Weekend Batch Coming Soon
                          </h2>
                          <p className="text-xs text-[#F6F4ED]/75 line-clamp-2">
                            Guided Western Ghats weekend departures are published regularly.
                          </p>
                        </div>
                        <Link
                          href="/contact"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8B8A0] hover:text-[#FFFDF8] pt-1"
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
                return (
                  <article
                    key={ev.id}
                    className="group rounded-xl overflow-hidden border border-[#FFFDF8]/20 bg-[#18372D]/85 backdrop-blur-md flex flex-col text-[#FFFDF8] hover:border-[#A8B8A0] transition-colors"
                  >
                    <Link href={href} className="relative h-28 w-full bg-[#244B3C] overflow-hidden block">
                      <Image
                        src={coverUrl}
                        alt={ev.cover_image_alt || ev.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#18372D]/70 via-transparent to-transparent"
                      />
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-[#18372D]/85 border border-[#A8B8A0]/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F6F4ED]">
                        {EVENT_CATEGORY_LABELS[ev.category]}
                      </span>
                      <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-[#FFFDF8]">
                        {formatEventDate(ev.start_date, ev.end_date)}
                      </span>
                    </Link>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-1">
                        <h2 className="font-editorial text-lg font-semibold leading-snug text-[#FFFDF8] line-clamp-1">
                          {ev.title}
                        </h2>
                        <p className="text-xs text-[#F6F4ED]/80 flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#A8B8A0] shrink-0" aria-hidden="true" />
                          <span className="truncate">{ev.location || "Western Ghats, Karnataka"}</span>
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#FFFDF8]/15 flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#FFFDF8]">
                          {formatINR(ev.price)}
                        </span>
                        <Link
                          href={href}
                          className="inline-flex items-center gap-1 rounded-md bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#18372D] hover:bg-[#F6F4ED] transition-colors"
                        >
                          {ev.status === "published" ? "Register" : "View Details"}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 — TREKKING DETAILS & BENEFITS (KANNADA & ENGLISH — YELLOW & RED) */}
      <section className="py-20 sm:py-28 bg-[#F6F4ED]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-5">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl border-2 border-[#EAB308]/70 bg-[#E9E9E2] shadow-sm">
                <Image
                  src={settings.intro_image_url || "/images/intro-trail.jpg"}
                  alt="Trekkers walking through a misty Western Ghats forest trail"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-6">
              {/* Dual Yellow & Red Kannada Flag Accent + Bilingual Tags */}
              <div className="space-y-3">
                <div className="flex h-1.5 w-32 rounded-full overflow-hidden shadow-xs" aria-hidden="true">
                  <span className="w-1/2 bg-[#EAB308]" />
                  <span className="w-1/2 bg-[#C81E1E]" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-kannada inline-flex items-center rounded-full bg-[#FACC15] border border-[#CA8A04] px-3.5 py-1 text-xs font-bold text-[#991B1B]">
                    ಚಾರಣದ ವಿವರ ಮತ್ತು ಪ್ರಯೋಜನಗಳು
                  </span>
                  <span className="inline-flex items-center rounded-full bg-[#B91C1C] border border-[#991B1B] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#FEF08A]">
                    Benefits & Details of Trekking
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#991B1B] leading-tight">
                  <span className="underline decoration-[#EAB308] decoration-4 underline-offset-4">
                    Why Trek With Kaggadu Adventures
                  </span>
                </h2>
                <p className="font-kannada text-lg sm:text-xl font-bold text-[#B91C1C] leading-snug">
                  ಪ್ರಕೃತಿಯೊಂದಿಗೆ ನಡೆಯಿರಿ — ಚಾರಣದ ವಿವರ ಮತ್ತು ಪ್ರಯೋಜನಗಳು
                </p>
              </div>

              {/* Separate Point-Wise Kannada & English Sections (Yellow & Red Combination) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {BENEFIT_LANGUAGE_BLOCKS.map((block) => (
                  <div
                    key={block.key}
                    className={`rounded-xl border-2 p-5 shadow-xs space-y-4 ${block.cardClass}`}
                  >
                    <div
                      className={`flex items-center justify-between gap-2 pb-2.5 border-b ${block.headerBorderClass}`}
                    >
                      <h3
                        className={`${block.isKannada ? "font-kannada " : ""}${block.headingClass}`}
                      >
                        {block.heading}
                      </h3>
                      <span
                        className={`${
                          block.isKannada ? "font-kannada " : ""
                        }rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0 ${block.badgeClass}`}
                      >
                        {block.badge}
                      </span>
                    </div>
                    <ol className={`space-y-3 ${block.isKannada ? "font-kannada" : ""}`}>
                      {block.points.map((pt) => (
                        <li key={pt.num} className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shrink-0 ${block.numBadgeClass}`}
                          >
                            {pt.num}
                          </span>
                          <div className="space-y-0.5">
                            <p className="text-sm font-bold text-[#991B1B]">{pt.title}</p>
                            <p className={`text-xs sm:text-sm leading-relaxed ${block.detailClass}`}>
                              {pt.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/treks"
                  className="inline-flex items-center gap-2 rounded-md bg-[#B91C1C] px-6 py-3 text-sm font-semibold text-[#FEF08A] hover:bg-[#991B1B] transition-colors"
                >
                  Explore All Treks
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 rounded-md border border-[#CA8A04] bg-[#FEF08A]/80 px-5 py-3 text-sm font-semibold text-[#991B1B] hover:bg-[#FACC15] transition-colors"
                >
                  View Upcoming Batches
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03 — ADVENTURE CATEGORIES */}
      <section
        id="adventure-categories"
        className="py-20 sm:py-28 bg-[#FFFDF8] border-y border-[#E9E9E2]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C735A]">
              Curated Experiences
            </p>
            <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#18372D]">
              FIND YOUR NEXT ADVENTURE.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ADVENTURE_CATEGORIES.map((cat) => (
              <article
                key={cat.key}
                className="group flex flex-col overflow-hidden rounded-xl bg-[#F6F4ED] border border-[#E9E9E2] transition-colors hover:border-[#A8B8A0]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E9E9E2]">
                  <Image
                    src={cat.image}
                    alt={cat.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-editorial text-xl font-semibold text-[#18372D]">
                      {cat.title}
                    </h3>
                    <p className="text-sm text-[#262B27]/80 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                  <Link
                    href={cat.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#244B3C] hover:text-[#18372D]"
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
      <section id="upcoming-calendar" className="py-20 sm:py-28 bg-[#F6F4ED]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C735A]">
                Live Departure Schedule
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#18372D]">
                MARK YOUR NEXT ADVENTURE.
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#244B3C] hover:underline"
            >
              View all events <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <EventCalendar events={allEvents} />
        </div>
      </section>

      {/* SECTION 05 — VOLUNTEER EVENTS */}
      <section className="py-20 sm:py-28 bg-[#FFFDF8] border-y border-[#E9E9E2]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C735A]">
                Conservation & Community
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#18372D]">
                GIVE BACK TO NATURE.
              </h2>
              <p className="text-base text-[#262B27]/80 leading-relaxed">
                Be part of something meaningful. Join our community initiatives and help protect the natural environment.
              </p>
            </div>
            <Link
              href="/volunteers"
              className="inline-flex items-center gap-2 rounded-md border border-[#244B3C] px-5 py-2.5 text-sm font-semibold text-[#244B3C] hover:bg-[#244B3C] hover:text-[#FFFDF8] transition-colors shrink-0"
            >
              Volunteers Program
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {volunteerEvents.length === 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-xl bg-[#F6F4ED] border border-[#E9E9E2] p-6 sm:p-10">
              <div className="lg:col-span-5 relative aspect-[4/3] overflow-hidden rounded-lg">
                <Image
                  src="/images/volunteer-cleanup.jpg"
                  alt="Volunteers planting saplings and cleaning forest trails"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="lg:col-span-7 space-y-4">
                <h3 className="font-editorial text-2xl font-semibold text-[#18372D]">
                  Upcoming Conservation Drives
                </h3>
                <p className="text-sm sm:text-base text-[#262B27]/80 leading-relaxed">
                  Our community leads plastic cleanup drives, trek trail cleanups, native sapling plantations, and environmental awareness programs. New volunteer dates are published here as soon as they are scheduled.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/volunteers"
                    className="inline-flex items-center gap-2 rounded-md bg-[#244B3C] px-5 py-2.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#18372D] transition-colors"
                  >
                    Explore Volunteer Initiatives
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-md border border-[#244B3C] px-5 py-2.5 text-sm font-semibold text-[#244B3C] hover:bg-[#244B3C] hover:text-[#FFFDF8] transition-colors"
                  >
                    Register Interest
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {volunteerEvents.map((ev) => (
                <article
                  key={ev.id}
                  className="flex flex-col overflow-hidden rounded-xl bg-[#F6F4ED] border border-[#E9E9E2]"
                >
                  <div className="relative aspect-[4/3] bg-[#E9E9E2]">
                    <Image
                      src={ev.cover_image_url || "/images/volunteer-cleanup.jpg"}
                      alt={ev.cover_image_alt || ev.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#8C735A]">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{formatEventDate(ev.start_date, ev.end_date)}</span>
                      </div>
                      <h3 className="font-editorial text-xl font-semibold text-[#18372D]">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#262B27]/75 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#8C735A]" aria-hidden="true" />
                        {ev.location}
                      </p>
                      <p className="text-sm text-[#262B27]/80 line-clamp-3">
                        {ev.short_description}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Link
                        href={`/volunteers/${ev.slug}`}
                        className="inline-flex items-center justify-center rounded-md border border-[#244B3C] px-3.5 py-2 text-xs font-semibold text-[#244B3C] hover:bg-[#244B3C] hover:text-[#FFFDF8] transition-colors"
                      >
                        View Details
                      </Link>
                      <Link
                        href={`/volunteers/${ev.slug}#register`}
                        className="inline-flex items-center justify-center rounded-md bg-[#244B3C] px-3.5 py-2 text-xs font-semibold text-[#FFFDF8] hover:bg-[#18372D] transition-colors"
                      >
                        Register as Volunteer
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 06 — TREK LEADERS */}
      <section className="py-20 sm:py-28 bg-[#F6F4ED]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C735A]">
                Experienced Guides
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#18372D]">
                THE PEOPLE BEHIND THE JOURNEY.
              </h2>
            </div>
            <Link
              href="/trek-leaders"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#244B3C] hover:underline"
            >
              All Trek Leaders <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {trekLeaders.length === 0 ? (
            <div className="rounded-xl bg-[#FFFDF8] border border-[#E9E9E2] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h3 className="font-editorial text-2xl font-semibold text-[#18372D]">
                  Meet Our Trek Leaders
                </h3>
                <p className="text-sm sm:text-base text-[#262B27]/80">
                  Our treks and outdoor journeys are led by experienced Western Ghats guides trained in trail safety and nature interpretation.
                </p>
              </div>
              <Link
                href="/trek-leaders"
                className="inline-flex items-center gap-2 rounded-md bg-[#244B3C] px-5 py-2.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#18372D] transition-colors shrink-0"
              >
                View Trek Leaders <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {trekLeaders.slice(0, 6).map((leader) => (
                <article
                  key={leader.id}
                  className="flex flex-col overflow-hidden rounded-xl bg-[#FFFDF8] border border-[#E9E9E2]"
                >
                  <div className="relative aspect-[4/3] bg-[#E9E9E2]">
                    {leader.avatar_url ? (
                      <Image
                        src={leader.avatar_url}
                        alt={leader.avatar_alt || leader.full_name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-[#A8B8A0]/25 text-[#244B3C]">
                        <Sparkles className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h3 className="font-editorial text-xl font-semibold text-[#18372D]">
                        {leader.full_name}
                      </h3>
                      {leader.specialisation && (
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#8C735A]">
                          {leader.specialisation}
                        </p>
                      )}
                      {leader.experience && (
                        <p className="text-xs text-[#244B3C] font-medium">
                          Experience: {leader.experience}
                        </p>
                      )}
                      <p className="text-sm text-[#262B27]/80 line-clamp-3">
                        {leader.bio}
                      </p>
                    </div>
                    <Link
                      href={`/trek-leaders/${leader.slug}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#244B3C] hover:underline pt-2"
                    >
                      View Profile <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 07 — GOOGLE REVIEW */}
      <section className="py-16 sm:py-20 bg-[#FFFDF8] border-t border-[#E9E9E2]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl bg-[#F6F4ED] border border-[#E9E9E2] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C735A] inline-flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-[#8C735A]" aria-hidden="true" />
                Community Feedback
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#18372D]">
                Share Your Kaggadu Experience.
              </h2>
              <p className="text-sm sm:text-base text-[#262B27]/80">
                Trekked, camped, or volunteered with us? Your review helps fellow nature lovers discover Kaggadu Adventures.
              </p>
            </div>
            <a
              href={
                settings.google_review_url ||
                "https://g.page/r/Cbm5xxD4yuq-EAE/review"
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#244B3C] px-6 py-3.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#18372D] transition-colors shrink-0"
            >
              <Star className="h-4 w-4" aria-hidden="true" />
              Leave a Google Review
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 08 — CALL TO ACTION */}
      <section className="py-20 sm:py-28 bg-[#244B3C] text-[#FFFDF8]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="font-editorial text-3xl sm:text-5xl font-semibold max-w-2xl mx-auto leading-tight">
            YOUR NEXT STORY STARTS HERE.
          </h2>
          <p className="text-base sm:text-lg text-[#F6F4ED]/85 max-w-xl mx-auto">
            The mountains are calling. Discover your next experience with Kaggadu Adventures.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-md bg-[#FFFDF8] px-6 py-3.5 text-sm font-semibold text-[#18372D] hover:bg-[#F6F4ED] transition-colors"
            >
              Explore Adventures
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-md border border-[#FFFDF8]/60 px-6 py-3.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#FFFDF8]/10 transition-colors"
            >
              Contact Us
            </Link>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-[#A8B8A0]/60 bg-[#18372D] px-6 py-3.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#18372D]/80 transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-[#A8B8A0]" aria-hidden="true" />
                Enquire on WhatsApp
              </a>
            )}
            {settings.contact_phone && (
              <a
                href={`tel:${settings.contact_phone}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#FFFDF8]/40 px-5 py-3.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#FFFDF8]/10 transition-colors"
              >
                <Phone className="h-4 w-4 text-[#A8B8A0]" aria-hidden="true" />
                Call {settings.contact_phone}
              </a>
            )}
            {settings.secondary_phone && (
              <a
                href={`tel:${settings.secondary_phone}`}
                className="inline-flex items-center gap-2 rounded-md border border-[#FFFDF8]/40 px-5 py-3.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#FFFDF8]/10 transition-colors"
              >
                <Phone className="h-4 w-4 text-[#A8B8A0]" aria-hidden="true" />
                Call {settings.secondary_phone}
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
