import { ExternalLink } from "lucide-react";
import { normalizeInstagramHighlightsUrl } from "@/lib/events/instagram-highlights";

export const DEFAULT_INSTAGRAM_URL =
  "https://www.instagram.com/kaggadu_adventures?utm_source=ig_web_button_share_sheet&knvt=ZDNlZDc0MzIxNw==";

/** Resolves a valid external Instagram profile URL from WebsiteSettings with fallback. */
export function resolveInstagramUrl(url?: string | null): string {
  const trimmed = url?.trim();
  if (trimmed && /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_INSTAGRAM_URL;
}

export function InstagramIcon({
  className = "h-4 w-4 shrink-0",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

/** Displays a validated per-trek or per-event Instagram Highlights call-to-action. */
export function InstagramHighlightsLink({
  url,
  title,
  variant = "card",
  className = "",
}: {
  url?: string | null;
  title?: string;
  variant?: "card" | "pill" | "compact";
  className?: string;
}) {
  const parsed = normalizeInstagramHighlightsUrl(url);
  if (!parsed.ok || !parsed.value) return null;
  const href = parsed.value;

  if (variant === "compact") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Watch Instagram Highlights for ${title || "this trek"}`}
        className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#E04F16]/25 bg-[#E04F16]/[0.06] px-3.5 py-2 text-xs font-semibold text-[#E04F16] hover:bg-[#E04F16] hover:text-[#FFFFFF] transition-colors ${className}`}
      >
        <InstagramIcon className="h-3.5 w-3.5 shrink-0" />
        <span>Insta Highlights</span>
        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
      </a>
    );
  }

  if (variant === "pill") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#0B2219]/20 bg-[#F6F7F6] px-5 py-3 text-sm font-semibold text-[#0B2219] hover:border-[#E04F16] hover:text-[#E04F16] transition-colors ${className}`}
      >
        <InstagramIcon className="h-4 w-4 text-[#E04F16] shrink-0" />
        <span>Watch Insta Highlights</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
      </a>
    );
  }

  return (
    <section
      className={`rounded-2xl bg-[#FFFFFF] border border-[#E04F16]/20 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="space-y-1.5 min-w-0">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E04F16]">
          <InstagramIcon className="h-3.5 w-3.5 shrink-0" />
          <span>Trail Stories &amp; Reels</span>
        </p>
        <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0B2219]">
          Instagram Highlights
        </h2>
        <p className="text-sm text-[#526058] leading-relaxed">
          {title
            ? `Watch real trail moments, views, and past batch highlights from ${title} on Instagram.`
            : "Watch real trail moments and past batch highlights on Instagram."}
        </p>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full sm:w-auto inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#0B2219] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#E04F16] transition-colors shadow-xs"
      >
        <InstagramIcon className="h-4 w-4 shrink-0" />
        <span>View Insta Highlights</span>
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </a>
    </section>
  );
}
