"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function OfferCouponButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy coupon code ${code}`}
      className="inline-flex h-9 items-center gap-2 rounded-lg border border-dashed border-[#0B2219]/25 bg-[#F6F7F6] px-3 text-xs font-bold tracking-wider text-[#0B2219] hover:border-[#E04F16] hover:text-[#E04F16] transition-colors whitespace-nowrap"
    >
      <span className="font-mono">{code}</span>
      {copied ? (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-sans font-semibold text-[#0B2219]">
          <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
          Copied
        </span>
      ) : (
        <Copy className="h-3.5 w-3.5 text-[#55615B]" aria-hidden="true" />
      )}
    </button>
  );
}
