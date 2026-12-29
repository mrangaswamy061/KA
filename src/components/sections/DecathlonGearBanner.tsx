import {
  ArrowUpRight,
  Backpack,
  Compass,
  ExternalLink,
  Footprints,
  Tent,
} from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";

export const DECATHLON_SHOP_URL = "https://decathlonindia.pxf.io/qW70aN";

const GEAR_ESSENTIALS = [
  { icon: Footprints, title: "Trekking Shoes" },
  { icon: Backpack, title: "Backpacks & Rain Covers" },
  { icon: Tent, title: "Tents & Sleeping Gear" },
  { icon: Compass, title: "Layers & Poles" },
];

export function DecathlonGearSection() {
  return (
    <section
      aria-label="Buy Decathlon Trekking and Outdoor Gear"
      className="py-7 sm:py-9 bg-[#F6F7F6] border-y border-black/[0.05]"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#FFFFFF] border border-black/[0.07] shadow-[0_10px_30px_-14px_rgba(11,34,25,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 relative aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[200px] bg-[#EBF3FA]">
            <SafeImage
              src="/images/trekking-gear.jpg"
              fallbackSrc="/images/category-treks.jpg"
              alt="Trekking daypack, hiking boots, rain jacket, trekking pole, headlamp, and water bottle"
              fill
              loading="lazy"
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
            <span className="absolute top-3.5 left-3.5 inline-flex items-center rounded-xl bg-white/95 px-2.5 py-1 shadow-sm">
              <SafeImage
                src="/images/decathlon-logo.jpg"
                fallbackSrc="/images/decathlon-logo.jpg"
                alt="Decathlon logo"
                width={84}
                height={36}
                showPlaceholder={false}
                className="h-6 w-auto object-contain"
              />
            </span>
          </div>

          <div className="lg:col-span-7 p-5 sm:p-6 space-y-3">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0066B8]">
                Official Partner Store · Decathlon India
              </p>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#0B2219]">
                Gear Up Before You Hit the Trail
              </h2>
              <p className="text-sm text-[#55615B] leading-relaxed max-w-xl">
                Pick up trail-ready footwear, backpacks, rainwear, and camp essentials before your batch departure.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {GEAR_ESSENTIALS.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.title}
                    href={DECATHLON_SHOP_URL}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0066B8]/15 bg-[#F4F9FD] px-3 py-1.5 text-xs font-semibold text-[#004A87] hover:bg-[#0066B8] hover:text-white transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.title}</span>
                    <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </a>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={DECATHLON_SHOP_URL}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0066B8] px-6 text-sm font-bold text-white hover:bg-[#004F8F] transition-colors shadow-xs"
              >
                <span>Shop at Decathlon</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
              <span className="text-xs text-[#55615B]">
                Get discount through Kaggadu
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DecathlonGearCallout({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl bg-[#FFFFFF] border border-black/[0.07] shadow-[0_6px_24px_-12px_rgba(11,34,25,0.12)] overflow-hidden ${
        compact
          ? "p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          : "p-5 space-y-4"
      }`}
    >
      {!compact && (
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#EAF4FC]">
          <SafeImage
            src="/images/trekking-gear.jpg"
            fallbackSrc="/images/category-treks.jpg"
            alt="Trekking gear essentials including backpack, boots, jacket, headlamp, and bottle"
            fill
            loading="lazy"
            sizes="(max-width: 1024px) 100vw, 28vw"
            className="object-cover"
          />
        </div>
      )}

      <div className="flex items-center gap-3.5 min-w-0">
        {compact && (
          <div className="relative h-14 w-18 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-xl bg-[#EAF4FC]">
            <SafeImage
              src="/images/trekking-gear.jpg"
              fallbackSrc="/images/category-treks.jpg"
              alt="Trekking gear essentials"
              fill
              loading="lazy"
              sizes="96px"
              className="object-cover"
            />
          </div>
        )}
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-black/[0.06] bg-white px-1.5 py-0.5">
              <SafeImage
                src="/images/decathlon-logo.jpg"
                fallbackSrc="/images/decathlon-logo.jpg"
                alt="Decathlon logo"
                width={68}
                height={32}
                showPlaceholder={false}
                className="h-5 w-auto object-contain"
              />
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#0066B8]">
              Partner Gear Store
            </p>
          </div>
          <h3 className="font-editorial text-base sm:text-lg font-bold text-[#0B2219]">
            Need trekking shoes, bags, or rainwear?
          </h3>
          <p className="text-xs text-[#55615B]">
            Get discount through Kaggadu on Decathlon India.
          </p>
        </div>
      </div>

      <a
        href={DECATHLON_SHOP_URL}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#0066B8] px-5 text-xs font-bold text-white hover:bg-[#004F8F] transition-colors shrink-0 ${
          compact ? "w-full sm:w-auto" : "w-full"
        }`}
      >
        <span>Shop Decathlon</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}
