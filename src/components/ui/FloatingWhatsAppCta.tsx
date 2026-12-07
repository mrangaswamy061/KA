"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, MessageCircle } from "lucide-react";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";

/**
 * Renders the floating WhatsApp CTA on desktop viewports and a sticky mobile
 * action bar (Booking + WhatsApp) below 768px with safe-area padding.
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
          className="hidden md:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 rounded-full bg-[#3E6B48] px-4 py-3 text-sm font-semibold text-[#FFFFFF] shadow-lg border border-[#CBD5CE]/40 hover:bg-[#1B2E2B] transition-colors"
        >
          <MessageCircle className="h-4 w-4 text-[#F4F5F2]" aria-hidden="true" />
          <span>WhatsApp Us</span>
        </a>
      )}

      {/* Mobile Sticky Booking & WhatsApp Action Bar */}
      <div
        role="region"
        aria-label="Quick booking actions"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#CBD5CE] bg-[#FFFFFF]/95 backdrop-blur-md px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(27,46,43,0.1)]"
      >
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          {primaryAction.isAnchor ? (
            <a
              href={primaryAction.href}
              className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#D96B27] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{primaryAction.label}</span>
            </a>
          ) : (
            <Link
              href={primaryAction.href}
              className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#D96B27] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors shadow-xs"
            >
              <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{primaryAction.label}</span>
            </Link>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Enquire via WhatsApp"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors shrink-0"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </>
  );
}
