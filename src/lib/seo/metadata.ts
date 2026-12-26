import type { Metadata } from "next";
import type {
  Adventure,
  EventRecord,
  TrekLeader,
  WebsiteSettings,
} from "../../types/database";
import {
  getEventCoverImageUrl,
  type SeatAvailabilityInfo,
} from "../events/weekend.ts";

const CATEGORY_FALLBACK_IMAGES = {
  trek: "/images/category-treks.jpg",
  trip: "/images/category-trips.jpg",
  camping: "/images/category-camping.jpg",
  kids: "/images/category-kids.jpg",
} as const;

const CATEGORY_LABELS = {
  trek: { label: "Treks", path: "/treks" },
  trip: { label: "Trips", path: "/trips" },
  camping: { label: "Camping", path: "/camping" },
  kids: { label: "For Kids", path: "/kids" },
} as const;

/**
 * Resolves the canonical public origin URL for metadata, sitemap, and JSON-LD.
 */
export function getSiteBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_ENV === "production"
      ? "https://www.kaggadu.com"
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

/**
 * Builds consistent canonical, Open Graph, and Twitter card metadata for any route.
 */
export function buildPageMetadata(input: {
  title?: string;
  absoluteTitle?: string;
  description: string;
  canonicalPath: string;
  imageUrl?: string | null;
  type?: "website" | "article";
}): Metadata {
  const ogTitle = input.absoluteTitle || input.title || "Kaggadu Adventures";
  const image = input.imageUrl?.trim() || "/images/hero-western-ghats.jpg";
  const meta: Metadata = {
    description: input.description,
    alternates: { canonical: input.canonicalPath },
    openGraph: {
      type: input.type || "website",
      title: ogTitle,
      description: input.description,
      url: input.canonicalPath,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: input.description,
      images: [image],
    },
  };

  if (input.absoluteTitle) {
    meta.title = { absolute: input.absoluteTitle };
  } else if (input.title) {
    meta.title = input.title;
  }

  return meta;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function toAbsoluteUrl(urlOrPath: string, baseUrl: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  return `${baseUrl}${urlOrPath.startsWith("/") ? "" : "/"}${urlOrPath}`;
}

export function buildOrganizationJsonLd(
  settings: WebsiteSettings,
  baseUrl: string
): Record<string, unknown> {
  const sameAs = [settings.instagram_url, settings.google_review_url].filter(
    Boolean
  );
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "TouristInformationCenter"],
        "@id": `${baseUrl}#organization`,
        name: settings.site_name,
        alternateName: [
          "Kaggadu",
          "Kaggadu Trek and Camping",
          "Kagadu",
          "Kagadu Adventures",
          "Kaggadhu",
          "Kaggadoo",
        ],
        url: baseUrl,
        description: settings.seo_default_description,
        logo: toAbsoluteUrl(
          settings.logo_url || "/images/kaggadu-logo.png",
          baseUrl
        ),
        telephone: settings.contact_phone || undefined,
        email: settings.contact_email?.includes("@")
          ? settings.contact_email
          : undefined,
        address: {
          "@type": "PostalAddress",
          addressLocality: settings.office_location,
          addressRegion: "Karnataka",
          addressCountry: "IN",
        },
        sameAs: sameAs.length > 0 ? sameAs : undefined,
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}#website`,
        url: baseUrl,
        name: settings.site_name,
        alternateName: [
          "Kaggadu",
          "Kagadu",
          "Kagadu Adventures",
          "Kaggadu Treks",
          "kaggadu.com",
        ],
        description: settings.seo_default_description,
        publisher: { "@id": `${baseUrl}#organization` },
      },
    ],
  };
}

export function buildAdventureJsonLd(
  adventure: Adventure,
  upcomingEvents: EventRecord[],
  settings: WebsiteSettings,
  baseUrl: string
): Record<string, unknown> {
  const catMeta = CATEGORY_LABELS[adventure.category];
  const itemUrl = `${baseUrl}${catMeta.path}/${adventure.slug}`;
  const imageUrl = toAbsoluteUrl(
    adventure.cover_image_url || CATEGORY_FALLBACK_IMAGES[adventure.category],
    baseUrl
  );

  const openEvent =
    upcomingEvents.find((e) => e.status === "published") ?? upcomingEvents[0];
  const offerPrice = openEvent?.price ?? adventure.price;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: catMeta.label,
            item: `${baseUrl}${catMeta.path}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: adventure.title,
            item: itemUrl,
          },
        ],
      },
      {
        "@type": "TouristTrip",
        name: adventure.title,
        description: adventure.short_description || adventure.description,
        url: itemUrl,
        image: imageUrl,
        touristType:
          adventure.category === "kids"
            ? "Families and Children"
            : "Adventure & Nature Travellers",
        provider: {
          "@type": "Organization",
          name: settings.site_name,
          url: baseUrl,
        },
        ...(offerPrice !== null
          ? {
              offers: {
                "@type": "Offer",
                price: offerPrice,
                priceCurrency: "INR",
                url: itemUrl,
                availability: openEvent
                  ? openEvent.status === "fully_booked"
                    ? "https://schema.org/SoldOut"
                    : "https://schema.org/InStock"
                  : undefined,
              },
            }
          : {}),
        ...(adventure.itinerary && adventure.itinerary.length > 0
          ? {
              itinerary: {
                "@type": "ItemList",
                itemListElement: adventure.itinerary.map((step, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: `${step.day}: ${step.title}`,
                  description: step.description,
                })),
              },
            }
          : {}),
      },
    ],
  };
}

export function buildEventJsonLd(
  event: EventRecord,
  settings: WebsiteSettings,
  baseUrl: string,
  seats: SeatAvailabilityInfo
): Record<string, unknown> {
  const isVolunteer = event.category === "volunteer";
  const sectionPath = isVolunteer ? "/volunteers" : "/events";
  const sectionName = isVolunteer ? "Volunteers Program" : "Events Calendar";
  const eventUrl = `${baseUrl}${sectionPath}/${event.slug}`;
  const cover = toAbsoluteUrl(
    getEventCoverImageUrl(event.category, event.cover_image_url),
    baseUrl
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: sectionName,
            item: `${baseUrl}${sectionPath}`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: event.title,
            item: eventUrl,
          },
        ],
      },
      {
        "@type": "Event",
        name: event.title,
        url: eventUrl,
        image: cover,
        startDate: event.start_date,
        endDate: event.end_date || event.start_date,
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus:
          event.status === "cancelled"
            ? "https://schema.org/EventCancelled"
            : "https://schema.org/EventScheduled",
        location: {
          "@type": "Place",
          name: event.location,
          ...(event.latitude !== null && event.longitude !== null
            ? {
                geo: {
                  "@type": "GeoCoordinates",
                  latitude: event.latitude,
                  longitude: event.longitude,
                },
              }
            : {}),
        },
        description: event.short_description || event.description,
        organizer: {
          "@type": "Organization",
          name: settings.site_name,
          url: baseUrl,
        },
        ...(event.price !== null
          ? {
              offers: {
                "@type": "Offer",
                price: event.price,
                priceCurrency: "INR",
                url: `${eventUrl}#register`,
                availability:
                  event.status === "published" && !seats.isFull
                    ? "https://schema.org/InStock"
                    : "https://schema.org/SoldOut",
              },
            }
          : {}),
      },
    ],
  };
}

export function buildTrekLeaderJsonLd(
  leader: TrekLeader,
  baseUrl: string
): Record<string, unknown> {
  const leaderUrl = `${baseUrl}/trek-leaders/${leader.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Trek Leaders",
            item: `${baseUrl}/trek-leaders`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: leader.full_name,
            item: leaderUrl,
          },
        ],
      },
      {
        "@type": "Person",
        name: leader.full_name,
        url: leaderUrl,
        jobTitle: leader.specialisation || "Trek Leader",
        description: leader.bio,
        image: leader.avatar_url
          ? toAbsoluteUrl(leader.avatar_url, baseUrl)
          : undefined,
      },
    ],
  };
}
