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
  {
    icon: Footprints,
    title: "Trekking Shoes & Socks",
    detail: "High-grip trail footwear and cushioned socks for wet Western Ghats ridges.",
  },
  {
    icon: Backpack,
    title: "Backpacks & Rain Covers",
    detail: "Daypacks, hydration bladders, and waterproof covers for monsoon treks.",
  },
  {
    icon: Tent,
    title: "Tents & Sleeping Gear",
    detail: "Lightweight tents, sleeping bags, headlamps, and camp accessories.",
  },
  {
    icon: Compass,
    title: "Apparel & Trail Layers",
    detail: "Quick-dry tees, fleece layers, ponchos, and trekking poles.",
  },
];

export function DecathlonGearSection() {
  return (
    <section
      aria-label="Buy Decathlon Trekking and Outdoor Gear"
      className="py-12 sm:py-16 lg:py-20 bg-[#FAF9F6] border-t border-black/5"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl overflow-hidden bg-[#FFFFFF] border border-[#0077C8]/15 shadow-[0_14px_38px_-12px_rgba(0,82,155,0.16)]">
          {/* Blue & White Showcase Banner with Trekking Gear Photo */}
          <div className="bg-gradient-to-br from-[#004B8D] via-[#006BBF] to-[#0082C3] text-[#FFFFFF] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={DECATHLON_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  aria-label="Decathlon Outdoor Store"
                  className="relative overflow-hidden inline-flex items-center justify-center rounded-xl bg-[#FFFFFF] px-3 py-1.5 shadow-sm hover:opacity-95 transition-opacity"
                >
                  <SafeImage
                    src="/images/decathlon-logo.jpg"
                    fallbackSrc="/images/decathlon-logo.jpg"
                    alt="Decathlon logo"
                    width={108}
                    height={56}
                    showPlaceholder={false}
                    className="h-9 sm:h-10 w-auto object-contain"
                  />
                </a>
                <p className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#FFFFFF]/15 border border-[#FFFFFF]/25 px-3.5 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[#FFFFFF]">
                  <span>For Trekkers • Decathlon Outdoor Store</span>
                </p>
              </div>

              <h2 className="font-editorial text-[clamp(1.65rem,3.8vw,2.65rem)] leading-[1.12] font-semibold text-[#FFFFFF]">
                Buy Your Trekking Gear Here.
              </h2>

              <p className="text-sm sm:text-base text-[#FFFFFF]/90 leading-relaxed max-w-xl">
                Trekkers, kit up before you hit the trail. Buy reliable trekking shoes, rain jackets, backpacks, headlamps, and camping essentials through our official Decathlon partner link.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <a
                  href={DECATHLON_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#FFFFFF] px-7 py-3 text-sm font-bold text-[#00529B] hover:bg-[#EAF4FC] active:scale-[0.99] transition-all shadow-md shrink-0"
                >
                  <span>Buy Trekking Gear at Decathlon</span>
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                <p className="text-[11px] text-[#E6F2FA] text-center sm:text-left">
                  Get discount through Kaggadu
                </p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <a
                href={DECATHLON_SHOP_URL}
                target="_blank"
                rel="noopener noreferrer sponsored"
                aria-label="Buy trekking gear on Decathlon India"
                className="group block rounded-2xl bg-[#FFFFFF] p-1.5 shadow-xl transition-transform hover:scale-[1.01]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#EAF4FC]">
                  <SafeImage
                    src="/images/trekking-gear.jpg"
                    fallbackSrc="/images/category-treks.jpg"
                    alt="Blue trekking daypack, waterproof hiking boots, white-and-blue rain jacket, trekking pole, headlamp, and water bottle on slate mountain rock"
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-[#FFFFFF]/95 px-3 py-1 text-[11px] font-semibold text-[#00529B] shadow-sm">
                    Shop All Trail Gear
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </span>
                </div>
              </a>
            </div>
          </div>

          {/* 4 White & Ice-Blue Gear Categories Grid */}
          <div className="bg-[#FFFFFF] p-5 sm:p-8 lg:p-10 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {GEAR_ESSENTIALS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.title}
                  href={DECATHLON_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="group rounded-2xl bg-[#F4F9FD] border border-[#0077C8]/12 p-4 flex flex-col justify-between gap-3 transition-all hover:bg-[#FFFFFF] hover:border-[#0077C8]/35 hover:shadow-md min-w-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFFFF] border border-[#0077C8]/15 text-[#006BBF] group-hover:bg-[#0070C0] group-hover:text-[#FFFFFF] transition-colors shadow-xs">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[#006BBF]/70 group-hover:text-[#00529B] transition-colors shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#003E75] group-hover:text-[#0070C0] transition-colors">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#334E68] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </a>
              );
            })}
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
      className={`rounded-2xl bg-[#FFFFFF] border border-[#0077C8]/15 shadow-[0_8px_28px_-10px_rgba(0,82,155,0.14)] overflow-hidden ${
        compact
          ? "p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          : "p-5 sm:p-6 space-y-4"
      }`}
    >
      {!compact && (
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-[#EAF4FC] border border-[#0077C8]/10">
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

      <div className="flex items-start gap-3.5 min-w-0">
        {compact && (
          <div className="relative h-16 w-20 sm:h-20 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-[#EAF4FC] border border-[#0077C8]/15">
            <SafeImage
              src="/images/trekking-gear.jpg"
              fallbackSrc="/images/category-treks.jpg"
              alt="Trekking gear essentials"
              fill
              loading="lazy"
              sizes="112px"
              className="object-cover"
            />
          </div>
        )}
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative overflow-hidden inline-flex items-center rounded-lg border border-[#0077C8]/15 bg-[#FFFFFF] px-2 py-0.5 shadow-2xs">
              <SafeImage
                src="/images/decathlon-logo.jpg"
                fallbackSrc="/images/decathlon-logo.jpg"
                alt="Decathlon logo"
                width={76}
                height={40}
                showPlaceholder={false}
                className="h-6 w-auto object-contain"
              />
            </span>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#006BBF]">
              For Trekkers • Decathlon Store
            </p>
          </div>
          <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#003E75]">
            Buy Your Trekking Gear Here.
          </h3>
          <p className="text-xs sm:text-sm text-[#334E68] leading-relaxed">
            Buy trail-ready trekking shoes, rainwear, backpacks, headlamps, and camping gear on Decathlon India.
          </p>
        </div>
      </div>

      <div className={`space-y-1.5 shrink-0 ${compact ? "w-full sm:w-auto" : "w-full"}`}>
        <a
          href={DECATHLON_SHOP_URL}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0070C0] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#00529B] active:scale-[0.99] transition-all shadow-xs shrink-0 ${
            compact ? "w-full sm:w-auto" : "w-full"
          }`}
        >
          <span>Buy Gear at Decathlon</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
        <p className="text-[11px] text-[#52657A] text-center sm:text-left">
          Get discount through Kaggadu
        </p>
      </div>
    </div>
  );
}
