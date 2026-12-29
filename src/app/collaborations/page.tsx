import type { Metadata } from "next";
import { Building2, GraduationCap, HeartHandshake, Trees } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { CollaborationEnquiryForm } from "@/components/forms/EnquiryForms";

export const metadata: Metadata = buildPageMetadata({
  title: "Collaborations",
  description:
    "Partner with Kaggadu Adventures for corporate outdoor retreats, school & college nature programs, CSR conservation drives, and community eco-tourism.",
  canonicalPath: "/collaborations",
  imageUrl: "/images/hero-western-ghats.jpg",
});

const OPPORTUNITIES = [
  {
    icon: Building2,
    title: "Corporate Outdoor Retreats",
    description:
      "Mindful team treks, wilderness camps, and nature-immersion offsites tailored for organisations.",
  },
  {
    icon: GraduationCap,
    title: "Schools & Colleges",
    description:
      "Educational field trips, ecological walks, and age-appropriate outdoor learning modules.",
  },
  {
    icon: HeartHandshake,
    title: "CSR & Conservation Drives",
    description:
      "Co-branded trail cleanups, sapling plantations, and community environmental awareness initiatives.",
  },
  {
    icon: Trees,
    title: "Local & Eco-Tourism Partners",
    description:
      "Collaborations with homestays, naturalists, and regional outdoor communities in the Western Ghats.",
  },
];

export default function CollaborationsPage() {
  return (
    <div className="pt-24 sm:pt-28 pb-16 sm:pb-20 bg-[#F6F7F6]">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B2219]">
            Partner With Us
          </p>
          <h1 className="font-editorial text-[clamp(2rem,4.5vw,3rem)] leading-[1.1] font-semibold text-[#0B2219]">
            Collaborations
          </h1>
          <p className="text-base text-[#526058] leading-relaxed">
            We partner with institutions, companies, educators, and conservation groups to craft responsible outdoor programs that leave a lasting positive impact.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-editorial text-2xl font-semibold text-[#0B2219]">
              Partnership Opportunities
            </h2>
            <div className="space-y-4">
              {OPPORTUNITIES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 flex items-start gap-4"
                  >
                    <div className="h-10 w-10 rounded-full bg-[#0B2219] text-[#FFFFFF] flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-editorial text-lg font-semibold text-[#0B2219]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#526058] mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <CollaborationEnquiryForm />
          </div>
        </div>
      </div>
    </div>
  );
}
