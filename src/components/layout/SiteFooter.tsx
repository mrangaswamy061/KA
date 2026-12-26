import Link from "next/link";
import { Mountain, Mail, Phone, ExternalLink, MessageCircle, Star, Globe } from "lucide-react";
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
    <footer className="bg-[#0f291e] text-[#FAF9F6] border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-28 md:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 md:gap-8 lg:gap-10">
          {/* About Kaggadu */}
          <div className="space-y-3.5 pb-6 md:pb-0 border-b border-[#0f291e]/35 md:border-b-0">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {settings.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={settings.logo_url}
                  alt={settings.site_name}
                  className="h-11 w-11 rounded-full object-cover bg-[#FFFFFF] border border-[#CBD5CE]/50 shrink-0"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0f291e] text-[#FFFFFF] shrink-0">
                  <Mountain className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <div>
                <p className="font-editorial text-xl font-semibold text-[#FFFFFF]">
                  {settings.site_name}
                </p>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#CBD5CE]">
                  {settings.tagline}
                </p>
              </div>
            </Link>
            <p className="text-sm text-[#FAF9F6]/80 leading-relaxed">
              {settings.footer_note}
            </p>
            <p className="text-xs text-[#E3E6E2]/80">{settings.office_location}</p>
          </div>

          {/* Adventure Categories */}
          <CollapsibleFooterGroup title="Adventures">
            <ul className="space-y-1.5 md:space-y-2.5 text-sm text-[#FAF9F6]/80">
              <li>
                <Link href="/treks" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Treks
                </Link>
              </li>
              <li>
                <Link href="/trips" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Trips
                </Link>
              </li>
              <li>
                <Link href="/camping" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Camping
                </Link>
              </li>
              <li>
                <Link href="/kids" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  For Kids
                </Link>
              </li>
              <li>
                <Link href="/events" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Upcoming Events Calendar
                </Link>
              </li>
            </ul>
          </CollapsibleFooterGroup>

          {/* Outdoor Store & Community */}
          <CollapsibleFooterGroup title="Outdoor Store & Community">
            <ul className="space-y-1.5 md:space-y-2.5 text-sm text-[#FAF9F6]/80">
              <li>
                <a
                  href={DECATHLON_SHOP_URL}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex min-h-[40px] md:min-h-0 items-center gap-1.5 text-[#FFFFFF] font-medium hover:underline transition-colors"
                >
                  <span>Shop at Decathlon (Outdoor Store)</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link href="/volunteers" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Volunteers Program
                </Link>
              </li>
              <li>
                <Link href="/collaborations" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Collaborations
                </Link>
              </li>
              <li>
                <Link href="/trek-leaders" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Trek Leaders
                </Link>
              </li>
              <li>
                <Link href="/contact" className="inline-flex min-h-[40px] md:min-h-0 items-center hover:text-[#FFFFFF] transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </CollapsibleFooterGroup>

          {/* Contact & Social Media */}
          <CollapsibleFooterGroup title="Contact & Social Media">
            <ul className="space-y-1.5 md:space-y-3 text-sm text-[#FAF9F6]/85">
              {whatsappUrl && (
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-[#FFFFFF] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                    <span>WhatsApp Enquiry</span>
                  </a>
                </li>
              )}
              {settings.contact_phone && (
                <li>
                  <a
                    href={`tel:${settings.contact_phone}`}
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-[#FFFFFF] transition-colors"
                  >
                    <Phone className="h-4 w-4 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                    <span>Primary: {settings.contact_phone}</span>
                  </a>
                </li>
              )}
              {settings.secondary_phone && (
                <li>
                  <a
                    href={`tel:${settings.secondary_phone}`}
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-[#FFFFFF] transition-colors"
                  >
                    <Phone className="h-4 w-4 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                    <span>Secondary: {settings.secondary_phone}</span>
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
                      className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-[#FFFFFF] transition-colors break-all"
                    >
                      {settings.contact_email.includes("@") ? (
                        <Mail className="h-4 w-4 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                      ) : (
                        <Globe className="h-4 w-4 text-[#CBD5CE] shrink-0" aria-hidden="true" />
                      )}
                      <span>{settings.contact_email}</span>
                    </a>
                </li>
              )}
              <li>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-[#FFFFFF] transition-colors"
                >
                  <InstagramIcon className="h-4 w-4 text-[#b8431d] shrink-0" />
                  <span>Follow on Instagram</span>
                </a>
              </li>
              {settings.google_review_url && (
                <li>
                  <a
                    href={settings.google_review_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] md:min-h-0 items-center gap-2 hover:text-[#FFFFFF] transition-colors"
                  >
                    <Star className="h-4 w-4 text-[#b8431d] shrink-0" aria-hidden="true" />
                    <span>Google Review</span>
                  </a>
                </li>
              )}
              {!whatsappUrl &&
                !settings.contact_phone &&
                !settings.contact_email &&
                !settings.instagram_url && (
                  <li className="text-xs text-[#CBD5CE]">
                    Configure contact details in Admin → Website Settings, or reach us via the{" "}
                    <Link href="/contact" className="underline text-[#FFFFFF]">
                      Contact page
                    </Link>
                    .
                  </li>
                )}
            </ul>
          </CollapsibleFooterGroup>
        </div>

        <div className="mt-8 sm:mt-10 pt-6 border-t border-[#0f291e]/35 space-y-4 md:pr-44">
          <p className="text-[11px] sm:text-xs text-[#CBD5CE]/90 leading-relaxed">
            <strong className="text-[#FFFFFF] font-semibold">Affiliate Disclosure:</strong>{" "}
            Some outdoor store links on this site (including Decathlon India) are affiliate links. Purchases made through them help support Kaggadu Adventures at no extra cost to you.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#CBD5CE]">
            <p suppressHydrationWarning>
              © {new Date().getFullYear()} {settings.site_name}. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link href="/privacy-policy" className="inline-flex min-h-[40px] md:min-h-0 items-center py-1.5 hover:text-[#FFFFFF] transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms-and-conditions" className="inline-flex min-h-[40px] md:min-h-0 items-center py-1.5 hover:text-[#FFFFFF] transition-colors">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
