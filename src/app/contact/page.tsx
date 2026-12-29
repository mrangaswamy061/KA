import type { Metadata } from "next";
import { Mail, Phone, MapPin, Star, Globe } from "lucide-react";
import { getWebsiteSettings } from "@/lib/services/public-data";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ContactEnquiryForm } from "@/components/forms/EnquiryForms";
import { InstagramIcon, resolveInstagramUrl } from "@/components/ui/InstagramCta";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Us",
  description:
    "Get in touch with Kaggadu Adventures for trek enquiries, custom group departures, kids programs, or volunteer opportunities.",
  canonicalPath: "/contact",
  imageUrl: "/images/hero-western-ghats.jpg",
});

export default async function ContactPage() {
  const settings = await getWebsiteSettings();
  const instagramUrl = resolveInstagramUrl(settings.instagram_url);

  return (
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-20 bg-[#F6F7F6]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B2219]">
            Get in Touch
          </p>
          <h1 className="font-editorial text-[clamp(2rem,4.5vw,3rem)] leading-[1.1] font-semibold text-[#0B2219]">
            Contact Us
          </h1>
          <p className="text-base text-[#526058] leading-relaxed">
            Have a question about an upcoming trek, camping trip, kids’ program, or group departure? Reach out using the form or connect with us directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-start">
          <div className="lg:col-span-5 min-w-0 space-y-6">
            <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 sm:p-8 space-y-5">
              <h2 className="font-editorial text-2xl font-semibold text-[#0B2219]">
                Direct Contact
              </h2>
              <ul className="space-y-3 text-sm text-[#1A241F]/85">
                <li className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-[#0B2219] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{settings.office_location}</span>
                </li>
                {settings.contact_phone && (
                  <li className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-[#0B2219] shrink-0" aria-hidden="true" />
                    <a href={`tel:${settings.contact_phone}`} className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:underline">
                      Primary: {settings.contact_phone}
                    </a>
                  </li>
                )}
                {settings.secondary_phone && (
                  <li className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-[#0B2219] shrink-0" aria-hidden="true" />
                    <a href={`tel:${settings.secondary_phone}`} className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:underline">
                      Secondary: {settings.secondary_phone}
                    </a>
                  </li>
                )}
                {settings.contact_email && (
                  <li className="flex items-center gap-3">
                    {settings.contact_email.includes("@") ? (
                      <Mail className="h-4 w-4 text-[#0B2219] shrink-0" aria-hidden="true" />
                    ) : (
                      <Globe className="h-4 w-4 text-[#0B2219] shrink-0" aria-hidden="true" />
                    )}
                    <a
                      href={
                        settings.contact_email.includes("@")
                          ? `mailto:${settings.contact_email}`
                          : `https://${settings.contact_email.replace(/^https?:\/\//, "")}`
                      }
                      target={settings.contact_email.includes("@") ? undefined : "_blank"}
                      rel={settings.contact_email.includes("@") ? undefined : "noopener noreferrer"}
                      className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:underline break-all"
                    >
                      {settings.contact_email}
                    </a>
                  </li>
                )}
                <li className="flex items-center gap-3">
                  <InstagramIcon className="h-4 w-4 text-[#831843] shrink-0" />
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:underline"
                  >
                    @kaggadu_adventures
                  </a>
                </li>
                {settings.google_review_url && (
                  <li className="flex items-center gap-3">
                    <Star className="h-4 w-4 text-[#E04F16] shrink-0" aria-hidden="true" />
                    <a
                      href={settings.google_review_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:underline"
                    >
                      Leave a Google Review
                    </a>
                  </li>
                )}
              </ul>

              <div className="pt-4 border-t border-black/5 space-y-3">
                <WhatsAppButton
                  whatsappNumber={settings.whatsapp_number}
                  label="Chat on WhatsApp"
                  className="w-full"
                />
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Follow Kaggadu Adventures on Instagram"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#831843] to-[#E04F16] px-5 py-3 text-sm font-semibold text-[#FFFFFF] hover:brightness-110 transition-all shadow-xs"
                >
                  <InstagramIcon className="h-4 w-4 shrink-0" />
                  <span>Follow Us on Instagram</span>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 min-w-0">
            <ContactEnquiryForm />
          </div>
        </div>
      </div>
    </div>
  );
}
