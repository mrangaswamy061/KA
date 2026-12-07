import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublishedAdventureBySlug,
  getPublishedAdventures,
  getWebsiteSettings,
} from "@/lib/services/public-data";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { AdventureDetailView } from "@/components/adventure-cards/AdventureDetailView";

export const revalidate = 60;

export async function generateStaticParams() {
  const items = await getPublishedAdventures("kids");
  return items.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedAdventureBySlug("kids", slug);
  if (!result) return { title: "Program Not Found" };

  return buildPageMetadata({
    title: result.adventure.title,
    description: result.adventure.short_description || result.adventure.description,
    canonicalPath: `/kids/${slug}`,
    imageUrl: result.adventure.cover_image_url || "/images/category-kids.jpg",
  });
}

export default async function KidsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [result, settings] = await Promise.all([
    getPublishedAdventureBySlug("kids", slug),
    getWebsiteSettings(),
  ]);

  if (!result) notFound();

  return (
    <AdventureDetailView
      adventure={result.adventure}
      gallery={result.gallery}
      upcomingEvents={result.upcomingEvents}
      settings={settings}
    />
  );
}
