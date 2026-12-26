"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export function CollapsibleFooterGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[#0f291e]/35 md:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="md:hidden w-full min-h-[44px] py-3 flex items-center justify-between gap-3 text-left font-editorial text-base font-semibold text-[#FFFFFF]"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#CBD5CE] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      <h3 className="hidden md:block font-editorial text-base font-semibold text-[#FFFFFF] mb-4">
        {title}
      </h3>

      <div className={`${open ? "block pb-4" : "hidden"} md:block md:pb-0`}>
        {children}
      </div>
    </div>
  );
}
