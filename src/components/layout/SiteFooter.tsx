import Link from "next/link";
import {
  Mountain,
  Mail,
  Phone,
  ExternalLink,
  MessageCircle,
  Star,
  Globe,
} from "lucide-react";
import type { WebsiteSettings } from "@/types/database";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import { DECATHLON_SHOP_URL } from "@/components/sections/DecathlonGearBanner";
import { InstagramIcon, resolveInstagramUrl } from "@/components/ui/InstagramCta";
import { CollapsibleFooterGroup } from "@/components/layout/CollapsibleFooterGroup";

export function SiteFooter({ settings }: { settings: WebsiteSettings }) {
  const whatsappUrl = buildWhatsAppEnquiryUrl({
    whatsappNumber: settings.whatsapp_number,
  });
  const instagramUrl = resolveInstagramUrl(settings.instagram_url);

  return (
    <footer className="bg-[#0B2219] text-[#F6F7F6] border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-9 sm:pt-10 pb-24 md:pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 md:gap-8 lg:gap-10">
          {/* Brand */}
          <div className="space-y-4 pb-6 md:pb-0 border-b border-white/10 md:border-b-0">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {settings.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logo_url}
                  alt={settings.site_name}
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-10 rounded-full object-cover bg-[#FFFFFF] border border-white/20 shrink-0"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#FFFFFF] shrink-0">
                  <Mountain className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <div>
                <p className="font-editorial text-lg font-bold text-[#FFFFFF] leading-tight">
                  {settings.site_name}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F2855A]">
                  {settings.tagline}
                </p>
              </div>
            </Link>
            <p className="text-sm text-white/75 leading-relaxed">
              {settings.footer_note}
            </p>
            <p className="text-xs text-white/60">{settings.office_location}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-[#E04F16] transition-colors"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-[#E04F16] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {settings.google_review_url && (
                <a
                  href={settings.google_review_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Leave a Google Review"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-[#E04F16] transition-colors"
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  Review Us
                </a>
              )}
            </div>
          </div>

          {/* Adventures */}
          <CollapsibleFooterGroup title="Adventures">
            <ul className="space-y-1.5 md:space-y-2.5 text-sm text-white/75">
              <li>
                <Link href="/treks" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Treks
                </Link>
              </li>
              <li>
                <Link href="/trips" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Trips
                </Link>
              </li>
              <li>
                <Link href="/camping" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Camping
                </Link>
              </li>
              <li>
                <Link href="/kids" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  For Kids
                </Link>
              </li>
              <li>
                <Link href="/events" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Upcoming Events Calendar
                </Link>
              </li>
            </ul>
          </CollapsibleFooterGroup>

          {/* Community & Gear */}
          <CollapsibleFooterGroup title="Community & Gear">
            <ul className="space-y-1.5 md:space-y-2.5 text-sm text-white/75">
              <li>
                <a
                  href={DECATHLON_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex min-h-[40px] md:min-h-0 items-center gap-1.5 text-white font-medium hover:underline transition-colors"
                >
                  <span>Decathlon Gear Store</span>
                  <ExternalLink className="h-3.5 w-3.5 text-white/60 shrink-0" aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link href="/volunteers" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Volunteers Program
                </Link>
              </li>
              <li>
                <Link href="/collaborations" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Collaborations
                </Link>
              </li>
              <li>
                <Link href="/trek-leaders" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Trek Leaders
                </Link>
              </li>
              <li>
                <Link href="/contact" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </CollapsibleFooterGroup>

          {/* Contact */}
          <CollapsibleFooterGroup title="Get in Touch">
            <ul className="space-y-1.5 md:space-y-3 text-sm text-white/80">
              {settings.contact_phone && (
                <li>
                  <a
                    href={`tel:${settings.contact_phone}`}
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-white transition-colors"
                  >
                    <Phone className="h-4 w-4 text-[#F2855A] shrink-0" aria-hidden="true" />
                    <span>{settings.contact_phone}</span>
                  </a>
                </li>
              )}
              {settings.secondary_phone && (
                <li>
                  <a
                    href={`tel:${settings.secondary_phone}`}
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-white transition-colors"
                  >
                    <Phone className="h-4 w-4 text-[#F2855A] shrink-0" aria-hidden="true" />
                    <span>{settings.secondary_phone}</span>
                  </a>
                </li>
              )}
              {settings.contact_email && (
                <li>
                  <a
                    href={
                      settings.contact_email.includes("@")
                        ? `mailto:${settings.contact_email}`
                        : `https://${settings.contact_email.replace(/^https?:\/\//, "")}`
                    }
                    target={settings.contact_email.includes("@") ? undefined : "_blank"}
                    rel={settings.contact_email.includes("@") ? undefined : "noopener noreferrer"}
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-white transition-colors break-all"
                  >
                    {settings.contact_email.includes("@") ? (
                      <Mail className="h-4 w-4 text-[#F2855A] shrink-0" aria-hidden="true" />
                    ) : (
                      <Globe className="h-4 w-4 text-[#F2855A] shrink-0" aria-hidden="true" />
                    )}
                    <span>{settings.contact_email}</span>
                  </a>
                </li>
              )}
              {whatsappUrl && (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-white transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-[#F2855A] shrink-0" aria-hidden="true" />
                    <span>WhatsApp Support</span>
                  </a>
                </li>
              )}
            </ul>
          </CollapsibleFooterGroup>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 space-y-2.5 md:pr-44">
          <p className="text-[11px] sm:text-xs text-white/55 leading-relaxed">
            <strong className="text-white/80 font-semibold">Affiliate Disclosure:</strong>{" "}
            Some outdoor store links on this site (including Decathlon India) are affiliate links. Purchases help support Kaggadu Adventures at no extra cost to you.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/65">
            <p suppressHydrationWarning>
              © {new Date().getFullYear()} {settings.site_name}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link href="/privacy-policy" className="inline-flex min-h-[38px] md:min-h-0 items-center hover:text-white transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms-and-conditions" className="inline-flex min-h-[38px] md:min-h-0 items-center hover:text-white transition-colors">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
