import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter, Noto_Sans_Kannada } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { getSiteBaseUrl } from "@/lib/seo/metadata";
import { getWebsiteSettings } from "@/lib/services/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ConditionalFooter } from "@/components/layout/ConditionalFooter";
import { FloatingWhatsAppCta } from "@/components/ui/FloatingWhatsAppCta";
import { NavigationProgress } from "@/components/ui/NavigationProgress";
import { QuickBookProvider } from "@/components/booking/QuickBookProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kannada",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getWebsiteSettings();
  const siteUrl = getSiteBaseUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: settings.seo_default_title,
      template: `%s | ${settings.site_name}`,
    },
    description: settings.seo_default_description,
    keywords: [
      "Kaggadu Adventures",
      "Kaggadu",
      "Kagadu Adventures",
      "Kagadu",
      "Kaggadu Trek and Camping",
      "Western Ghats treks",
      "Karnataka trekking",
      "Kudremukha trek",
      "Kudremukh trek",
      "Kurinjal trek",
      "Gokarna trek",
      "camping Karnataka",
      "kids nature camp",
      "Tumakuru trekking",
    ],
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
      : undefined,
    openGraph: {
      type: "website",
      siteName: settings.site_name,
      title: settings.seo_default_title,
      description: settings.seo_default_description,
      images: [settings.hero_image_url || "/images/hero-western-ghats.jpg"],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.seo_default_title,
      description: settings.seo_default_description,
      images: [settings.hero_image_url || "/images/hero-western-ghats.jpg"],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getWebsiteSettings();
  const rawGaId = settings.google_analytics_id?.trim() || "";
  const gaId = /^(G|GT|UA|AW)-[A-Z0-9-]+$/i.test(rawGaId) ? rawGaId : null;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} ${inter.variable} ${notoKannada.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFFFF] text-[#181E1B] overflow-x-clip">
        <NavigationProgress />
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        )}
        <QuickBookProvider whatsappNumber={settings.whatsapp_number}>
          <SiteHeader settings={settings} />
          <main className="flex-1">{children}</main>
          <ConditionalFooter settings={settings} />
          <FloatingWhatsAppCta whatsappNumber={settings.whatsapp_number} />
        </QuickBookProvider>
      </body>
    </html>
  );
}
