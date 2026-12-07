import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { getPublishedTrekLeaders } from "@/lib/services/public-data";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Trek Leaders",
  description:
    "Meet the experienced trek leaders and outdoor guides behind Kaggadu Adventures.",
  canonicalPath: "/trek-leaders",
  imageUrl: "/images/intro-trail.jpg",
});

export default async function TrekLeadersPage() {
  const leaders = await getPublishedTrekLeaders();

  return (
    <div className="pt-28 pb-20 bg-[#F4F5F2]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3E6B48]">
            The People Behind the Journey
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#1B2E2B]">
            Trek Leaders
          </h1>
          <p className="text-base text-[#1E2421]/80 leading-relaxed">
            Our journeys are led by dedicated outdoor leaders committed to trail safety, local ecology, and memorable community experiences.
          </p>
        </div>

        {leaders.length === 0 ? (
          <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-10 text-center space-y-3">
            <Sparkles className="h-8 w-8 mx-auto text-[#3E6B48]" aria-hidden="true" />
            <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
              Leader profiles coming soon
            </h2>
            <p className="text-sm text-[#1E2421]/75 max-w-md mx-auto">
              Verified trek leader profiles will appear here once published by the Kaggadu Adventures team.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {leaders.map((leader) => (
              <article
                key={leader.id}
                className="flex flex-col overflow-hidden rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] transition-colors hover:border-[#3E6B48]"
              >
                <div className="relative aspect-[4/3] bg-[#CBD5CE]/40">
                  {leader.avatar_url ? (
                    <Image
                      src={leader.avatar_url}
                      alt={leader.avatar_alt || leader.full_name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-[#CBD5CE]/30 text-[#3E6B48]">
                      <Sparkles className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                      {leader.full_name}
                    </h2>
                    {leader.specialisation && (
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#3E6B48]">
                        {leader.specialisation}
                      </p>
                    )}
                    {leader.experience && (
                      <p className="text-xs font-medium text-[#1B2E2B]">
                        Experience: {leader.experience}
                      </p>
                    )}
                    <p className="text-sm text-[#1E2421]/80 line-clamp-3">
                      {leader.bio}
                    </p>
                  </div>
                  <Link
                    href={`/trek-leaders/${leader.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3E6B48] hover:underline"
                  >
                    View Profile <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
