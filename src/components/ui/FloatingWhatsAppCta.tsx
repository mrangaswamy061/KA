"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calendar,
  Compass,
  Home,
  MessageCircle,
  Mountain,
} from "lucide-react";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";

/**
 * Floating WhatsApp pill on desktop + sleek frosted-glass app tab bar on mobile.
 * On detail pages, mobile switches to a direct Book Now + WhatsApp action bar.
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
  const isExplore =
    pathname?.startsWith("/treks") ||
    pathname?.startsWith("/trips") ||
    pathname?.startsWith("/camping") ||
    pathname?.startsWith("/kids");
  const isEvents = pathname === "/events";
  const isEventOrVolunteerDetail = Boolean(
    pathname && /^\/(events|volunteers)\/[^/]+/.test(pathname)
  );
  const isAdventureDetail = Boolean(
    pathname && /^\/(treks|trips|camping|kids)\/[^/]+/.test(pathname)
  );

  return (
    <>
      {/* Desktop Floating WhatsApp Pill */}
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Kaggadu Adventures on WhatsApp"
          className="hidden md:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 rounded-full bg-[#0B2219] px-5 py-3 text-sm font-semibold text-[#FFFFFF] shadow-[0_12px_30px_-8px_rgba(11,34,25,0.45)] border border-white/15 hover:bg-[#143326] hover:-translate-y-0.5 transition-all"
        >
          <span className="h-2 w-2 rounded-full bg-[#25D366]" aria-hidden="true" />
          <MessageCircle className="h-4 w-4 text-[#FFFFFF]" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      )}

      {/* Mobile Detail Page Sticky Booking Bar */}
      {isEventOrVolunteerDetail || isAdventureDetail ? (
        <nav
          aria-label="Quick booking actions"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-xl border-t border-black/[0.08] px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-8px_rgba(11,34,25,0.12)]"
        >
          <div className="mx-auto flex max-w-lg items-center gap-2.5">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Enquire via WhatsApp"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full border border-black/12 bg-[#F6F7F6] px-4 text-sm font-semibold text-[#0B2219]"
              >
                <MessageCircle className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}
            <a
              href={isEventOrVolunteerDetail ? "#register" : "#adventure-book"}
              className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#E04F16] px-5 text-sm font-bold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors shadow-[0_6px_16px_-6px_rgba(224,79,22,0.5)]"
            >
              <Mountain className="h-4 w-4" aria-hidden="true" />
              <span>{isEventOrVolunteerDetail ? "Book Now" : "Check Dates & Book"}</span>
            </a>
          </div>
        </nav>
      ) : (
        /* Mobile Airbnb-style Translucent Tab Bar */
        <nav
          aria-label="Mobile bottom navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-xl border-t border-black/[0.08] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_-8px_rgba(11,34,25,0.1)]"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 items-center">
            <Link
              href="/"
              onClick={(e) => {
                if (isHome) {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
                isHome ? "text-[#E04F16]" : "text-[#55615B]"
              }`}
            >
              <Home className="h-5 w-5" aria-hidden="true" />
              <span>Home</span>
            </Link>

            <Link
              href="/treks"
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
                isExplore ? "text-[#E04F16]" : "text-[#55615B]"
              }`}
            >
              <Compass className="h-5 w-5" aria-hidden="true" />
              <span>Explore</span>
            </Link>

            <Link
              href="/events"
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
                isEvents ? "text-[#E04F16]" : "text-[#55615B]"
              }`}
            >
              <Calendar className="h-5 w-5" aria-hidden="true" />
              <span>Calendar</span>
            </Link>

            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold text-[#55615B] hover:text-[#0B2219] transition-colors"
              >
                <MessageCircle className="h-5 w-5 text-[#16A34A]" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            ) : (
              <Link
                href="/contact"
                className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold text-[#55615B]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Contact</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
