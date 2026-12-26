"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Home, MessageCircle } from "lucide-react";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";

/**
 * Renders the floating WhatsApp CTA on desktop viewports and a sticky mobile
 * action bar (Home + Booking + WhatsApp) below 768px with safe-area padding.
 */
export function FloatingWhatsAppCta({
  whatsappNumber,
}: {
  whatsappNumber?: string | null;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const whatsappUrl = buildWhatsAppEnquiryUrl({ whatsappNumber });
  const isHome = pathname === "/";
  const isEventOrVolunteerDetail = Boolean(
    pathname && /^\/(events|volunteers)\/[^/]+/.test(pathname)
  );
  const isAdventureDetail = Boolean(
    pathname && /^\/(treks|trips|camping|kids)\/[^/]+/.test(pathname)
  );

  const primaryAction = isEventOrVolunteerDetail
    ? { href: "#register", label: "Book Now", isAnchor: true }
    : isAdventureDetail
    ? { href: "#adventure-book", label: "Book / Dates", isAnchor: true }
    : { href: "/events", label: "Book Adventure", isAnchor: false };

  return (
    <>
      {/* Desktop Floating WhatsApp Button */}
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Kaggadu Adventures on WhatsApp"
          className="hidden md:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 rounded-full bg-[#1A241F] px-5 py-3 text-sm font-semibold text-[#FFFFFF] shadow-xl border border-white/20 hover:bg-[#0f291e] transition-colors"
        >
          <MessageCircle className="h-4 w-4 text-[#FAF9F6]" aria-hidden="true" />
          <span>WhatsApp Us</span>
        </a>
      )}

      {/* Mobile Floating App Dock */}
      <nav
        aria-label="Mobile bottom quick actions"
        className="md:hidden fixed bottom-2.5 inset-x-3 z-40 rounded-2xl border border-white/12 bg-[#0f291e]/95 backdrop-blur-xl p-2 shadow-[0_14px_34px_-8px_rgba(23,23,23,0.5)] pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <Link
            href="/"
            aria-label="Go to Home"
            onClick={(e) => {
              if (isHome) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              isHome
                ? "border-white/30 bg-[#FFFFFF] text-[#0f291e]"
                : "border-white/15 bg-[#1A241F] text-[#FFFFFF] hover:bg-[#FFFFFF]/15"
            }`}
          >
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only min-[360px]:not-sr-only min-[360px]:ml-1.5">
              Home
            </span>
          </Link>

          {primaryAction.isAnchor ? (
            <a
              href={primaryAction.href}
              className="flex-1 min-w-0 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#b8431d] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs whitespace-nowrap"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{primaryAction.label}</span>
            </a>
          ) : (
            <Link
              href={primaryAction.href}
              className="flex-1 min-w-0 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#b8431d] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs whitespace-nowrap"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{primaryAction.label}</span>
            </Link>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Enquire via WhatsApp"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#1A241F] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#0f291e] transition-colors shrink-0 whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>
      </nav>
    </>
  );
}
