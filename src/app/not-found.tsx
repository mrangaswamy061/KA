import {
  getPublishedAdventures,
  getPublishedEvents,
} from "@/lib/services/public-data";
import {
  NotFoundSuggestions,
  type SuggestedRouteItem,
} from "@/components/seo/NotFoundSuggestions";

const CORE_ROUTES: SuggestedRouteItem[] = [
  {
    title: "Treks & Mountain Trails",
    subtitle: "Category",
    href: "/treks",
    searchText: "treks trecks trek mountain peaks trails western ghats kudremukha kurinjal",
  },
  {
    title: "Upcoming Events Calendar",
    subtitle: "Schedule & Booking",
    href: "/events",
    searchText: "events evnts book booking register calendar departures",
  },
  {
    title: "Trips & Coastal Escapes",
    subtitle: "Category",
    href: "/trips",
    searchText: "trips trip coastal heritage travel weekend getaway",
  },
  {
    title: "Camping & Stargazing",
    subtitle: "Category",
    href: "/camping",
    searchText: "camping camp campfire tents forest stargazing",
  },
  {
    title: "For Kids Programs",
    subtitle: "Category",
    href: "/kids",
    searchText: "kids children nature camp learning outdoor",
  },
  {
    title: "Contact Kaggadu Adventures",
    subtitle: "Support",
    href: "/contact",
    searchText: "contact phone whatsapp email enquiry tumakuru",
  },
];

const CATEGORY_PREFIX = {
  trek: "/treks",
  trip: "/trips",
  camping: "/camping",
  kids: "/kids",
} as const;

export default async function NotFound() {
  const [adventures, events] = await Promise.all([
    getPublishedAdventures().catch(() => []),
    getPublishedEvents({ upcomingOnly: true }).catch(() => []),
  ]);

  const items: SuggestedRouteItem[] = [
    ...adventures.map((adv) => ({
      title: adv.title,
      subtitle: adv.location || adv.category,
      href: `${CATEGORY_PREFIX[adv.category]}/${adv.slug}`,
      searchText: `${adv.title} ${adv.slug} ${adv.location} ${adv.category}`,
    })),
    ...events.map((ev) => ({
      title: ev.title,
      subtitle: ev.location || "Scheduled Batch",
      href: `${ev.category === "volunteer" ? "/volunteers" : "/events"}/${ev.slug}`,
      searchText: `${ev.title} ${ev.slug} ${ev.location} ${ev.category}`,
    })),
    ...CORE_ROUTES,
  ];

  return (
    <div className="pt-24 sm:pt-28 pb-20 bg-[#F6F7F6] min-h-[75vh] flex items-center">
      <div className="mx-auto w-full max-w-[760px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_8px_30px_-10px_rgba(23,23,23,0.1)] p-6 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E04F16]">
              Page Not Found
            </p>
            <h1 className="font-editorial text-[clamp(1.75rem,4.5vw,2.5rem)] leading-[1.12] font-semibold text-[#0B2219]">
              Looks like this trail link drifted off the path.
            </h1>
            <p className="text-sm sm:text-base text-[#526058] leading-relaxed">
              The address might have a small spelling mistake or may have moved. Try one of the matching destinations or pages below.
            </p>
          </div>

          <NotFoundSuggestions items={items} />
        </div>
      </div>
    </div>
  );
}
