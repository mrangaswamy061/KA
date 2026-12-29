import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import {
  getPublishedTrekLeaderBySlug,
  getPublishedTrekLeaders,
} from "@/lib/services/public-data";
import {
  buildPageMetadata,
  buildTrekLeaderJsonLd,
  getSiteBaseUrl,
  serializeJsonLd,
} from "@/lib/seo/metadata";

export const revalidate = 60;

export async function generateStaticParams() {
  const leaders = await getPublishedTrekLeaders();
  return leaders.map((leader) => ({ slug: leader.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const leader = await getPublishedTrekLeaderBySlug(slug);
  if (!leader) return { title: "Leader Not Found" };

  return buildPageMetadata({
    title: leader.full_name,
    description: `${leader.full_name} — ${leader.specialisation || "Kaggadu Adventures Trek Leader"}`,
    canonicalPath: `/trek-leaders/${slug}`,
    imageUrl: leader.avatar_url || "/images/intro-trail.jpg",
  });
}

export default async function TrekLeaderDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const leader = await getPublishedTrekLeaderBySlug(slug);
  if (!leader) notFound();
  const leaderJsonLd = buildTrekLeaderJsonLd(leader, getSiteBaseUrl());

  return (
    <div className="pt-20 sm:pt-24 pb-20 bg-[#F6F7F6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(leaderJsonLd) }}
      />
      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8 space-y-8">
        <Link
          href="/trek-leaders"
          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 text-sm font-medium text-[#0B2219] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Trek Leaders
        </Link>

        <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 relative aspect-[4/5] overflow-hidden rounded-xl bg-[#1A241F]/10">
            {leader.avatar_url ? (
              <SafeImage
                src={leader.avatar_url}
                fallbackSrc="/images/intro-trail.jpg"
                alt={leader.avatar_alt || leader.full_name}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover object-[50%_18%]"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[#0B2219]">
                <Sparkles className="h-10 w-10" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="md:col-span-7 space-y-4">
            <h1 className="font-editorial text-[clamp(1.65rem,4.5vw,2.25rem)] leading-tight font-semibold text-[#0B2219]">
              {leader.full_name}
            </h1>
            {leader.specialisation && (
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E04F16]">
                {leader.specialisation}
              </p>
            )}
            {leader.experience && (
              <p className="text-sm font-semibold text-[#0B2219]">
                Experience: {leader.experience}
              </p>
            )}
            <p className="text-base text-[#1A241F]/85 whitespace-pre-line leading-relaxed">
              {leader.bio}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
