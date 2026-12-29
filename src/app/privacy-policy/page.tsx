import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy and participant data practices for Kaggadu Adventures.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="pt-28 pb-20 bg-[#F6F7F6]">
      <article className="mx-auto max-w-[820px] px-4 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-editorial text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.1] font-semibold text-[#0B2219]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#0B2219] font-medium">
          Kaggadu Adventures — Participant & Visitor Privacy Notice
        </p>

        <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-8 space-y-5 text-sm sm:text-base text-[#1A241F]/85 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
              1. Information We Collect
            </h2>
            <p>
              When you register for an adventure, volunteer drive, or submit an enquiry on our website, we collect only the details you provide: full name, mobile number, email address, participant count, optional emergency contact, and any notes you share.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
              2. How We Use Your Information
            </h2>
            <p>
              Your contact and emergency details are used strictly to coordinate event logistics, verify capacity, communicate departure updates, and respond to your enquiries. We do not sell or rent participant data to third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
              3. Access & Security
            </h2>
            <p>
              Participant records are stored securely in PostgreSQL with Row Level Security enabled so that only authorised Kaggadu Adventures administrators and staff can access registration details.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-editorial text-xl font-semibold text-[#0B2219]">
              4. Contact & Data Requests
            </h2>
            <p>
              You may request correction or deletion of your registration or enquiry records at any time by reaching out through our Contact page.
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
