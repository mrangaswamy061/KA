import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import { formatOfferValidUntil } from "@/lib/offers/helpers";
import { formatINR } from "@/lib/utils/format";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import type { OfferRecord } from "@/types/database";
import { OfferCouponButton } from "./OfferCouponButton";

function resolveOfferCta(
  offer: OfferRecord,
  whatsappNumber?: string | null
): { href: string; external: boolean; label: string } {
  const label = offer.cta_label?.trim() || "Claim Offer";
  const url = offer.cta_url?.trim();
  if (url) {
    if (url.startsWith("/") && !url.startsWith("//")) {
      return { href: url, external: false, label };
    }
    if (/^https?:\/\//i.test(url)) {
      return { href: url, external: true, label };
    }
  }
  const wa = buildWhatsAppEnquiryUrl({
    whatsappNumber: whatsappNumber || undefined,
    eventName: `Offer: ${offer.title}${offer.coupon_code ? ` (Code: ${offer.coupon_code})` : ""}`,
  });
  if (wa) {
    return { href: wa, external: true, label };
  }
  return { href: "/events", external: false, label };
}

export function OfferZoneSection({
  offers,
  whatsappNumber,
  compact = false,
}: {
  offers: OfferRecord[];
  whatsappNumber?: string | null;
  compact?: boolean;
}) {
  // Strictly show nothing when no real active admin offers exist (zero fabricated deals).
  if (offers.length === 0) return null;

  const isSingle = offers.length === 1;

  return (
    <section
      id="offer-zone"
      aria-labelledby="offer-zone-heading"
      className={compact ? "py-2" : "py-10 sm:py-14 bg-[#F6F7F6] border-y border-black/[0.05]"}
    >
      <div className={compact ? "space-y-4" : "mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6"}>
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E04F16]">
              Limited-Time Deals
            </p>
            <h2
              id="offer-zone-heading"
              className="font-editorial text-[clamp(1.35rem,3vw,2.1rem)] font-bold text-[#0B2219] leading-tight"
            >
              Offer Zone
            </h2>
          </div>
          {!compact && (
            <Link
              href="/events"
              className="shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#0B2219] hover:text-[#E04F16] transition-colors whitespace-nowrap"
            >
              Browse departures <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        <div
          className={
            isSingle
              ? "grid grid-cols-1"
              : offers.length === 2
              ? "grid grid-cols-1 md:grid-cols-2 gap-5"
              : "flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-2 gap-4 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible"
          }
        >
          {offers.map((offer) => {
            const validLabel = formatOfferValidUntil(offer.valid_until);
            const cta = resolveOfferCta(offer, whatsappNumber);
            const hasImage = Boolean(offer.cover_image_url?.trim());

            const ctaClass =
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#E04F16] px-5 text-xs font-bold text-white hover:bg-[#C6400C] active:scale-[0.98] transition-all whitespace-nowrap shrink-0";

            return (
              <article
                key={offer.id}
                className={`rounded-2xl border border-black/[0.08] bg-[#FFFFFF] overflow-hidden shadow-[0_8px_28px_-14px_rgba(11,34,25,0.12)] flex flex-col ${
                  isSingle && hasImage
                    ? "md:flex-row"
                    : !isSingle && offers.length >= 3
                    ? "w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none"
                    : ""
                }`}
              >
                {hasImage && offer.cover_image_url && (
                  <div
                    className={`relative bg-[#E5E8E6] shrink-0 overflow-hidden ${
                      isSingle
                        ? "aspect-[16/9] md:aspect-auto md:w-[38%] md:min-h-[200px]"
                        : "aspect-[16/9] w-full"
                    }`}
                  >
                    <SafeImage
                      src={offer.cover_image_url}
                      fallbackSrc="/images/category-treks.jpg"
                      alt={offer.title}
                      fill
                      loading="lazy"
                      sizes={isSingle ? "(max-width: 768px) 100vw, 38vw" : "(max-width: 768px) 84vw, 33vw"}
                      className="object-cover"
                    />
                  </div>
                )}

                <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {offer.badge && (
                        <span className="inline-flex items-center rounded-full bg-[#0B2219] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          {offer.badge}
                        </span>
                      )}
                      {offer.discount_text && (
                        <span className="inline-flex items-center rounded-full bg-[#FFF3EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C6400C]">
                          {offer.discount_text}
                        </span>
                      )}
                      {validLabel && (
                        <span className="text-[11px] font-medium text-[#55615B]">
                          Valid till {validLabel}
                        </span>
                      )}
                    </div>

                    <h3
                      className={`font-editorial font-bold text-[#0B2219] leading-snug ${
                        isSingle ? "text-xl sm:text-2xl" : "text-lg"
                      }`}
                    >
                      {offer.title}
                    </h3>

                    {offer.description && (
                      <p className="text-sm text-[#55615B] leading-relaxed">
                        {offer.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3 mt-auto">
                    <div className="flex flex-wrap items-center gap-3">
                      {(offer.offer_price !== null || offer.original_price !== null) && (
                        <div className="flex items-baseline gap-2">
                          {offer.offer_price !== null && (
                            <span className="text-lg font-extrabold tracking-tight text-[#0B2219]">
                              {formatINR(offer.offer_price)}
                            </span>
                          )}
                          {offer.original_price !== null && (
                            <span className="text-xs font-medium text-[#55615B] line-through">
                              {formatINR(offer.original_price)}
                            </span>
                          )}
                        </div>
                      )}

                      {offer.coupon_code && (
                        <OfferCouponButton code={offer.coupon_code} />
                      )}
                    </div>

                    {cta.external ? (
                      <a
                        href={cta.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={ctaClass}
                      >
                        {cta.label}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link href={cta.href} className={ctaClass}>
                        {cta.label}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
