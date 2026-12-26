"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Search } from "lucide-react";
import { rankBestMatches } from "@/lib/utils/fuzzy";

export interface SuggestedRouteItem {
  title: string;
  subtitle: string;
  href: string;
  searchText: string;
}

const emptySubscribe = () => () => {};

export function NotFoundSuggestions({
  items,
}: {
  items: SuggestedRouteItem[];
}) {
  // Uses getServerSnapshot ("") during SSR/hydration to avoid React #418 mismatch on /_not-found.
  const pathname = useSyncExternalStore(
    emptySubscribe,
    () => window.location.pathname,
    () => ""
  );

  const suggestions = useMemo(() => {
    const query = pathname.replace(/[/_-]+/g, " ").trim();
    if (!query) return items.slice(0, 4);
    const matched = rankBestMatches(query, items, (it) => it.searchText, 4);
    return matched.length > 0 ? matched : items.slice(0, 4);
  }, [items, pathname]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#0f291e]">
        <Search className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
        <span>Closest Matches For You</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {suggestions.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-center justify-between gap-3 rounded-xl border border-black/8 bg-[#FAF9F6] px-4 py-3.5 hover:border-[#b8431d]/40 hover:bg-[#FFFFFF] transition-colors"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#526058]">
                {item.subtitle}
              </p>
              <p className="font-editorial text-base font-semibold text-[#0f291e] truncate group-hover:text-[#b8431d]">
                {item.title}
              </p>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-[#0f291e] group-hover:text-[#b8431d] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>

      <div className="pt-2 flex flex-wrap items-center gap-2.5">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b8431d] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>Go to Homepage</span>
        </Link>
        <Link
          href="/treks"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#0f291e]/25 bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors"
        >
          Browse Treks
        </Link>
        <Link
          href="/events"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#0f291e]/25 bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors"
        >
          Events Calendar
        </Link>
      </div>
    </div>
  );
}
