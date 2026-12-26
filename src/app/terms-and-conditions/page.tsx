import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Camera,
  HeartPulse,
  Leaf,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions & Cancellation Policy",
  description:
    "Terms & Conditions, Safety & Conduct Guidelines, Risk Awareness, and Cancellation & Refund Policy for Kaggadu Adventures treks, trips, and camping events.",
  alternates: { canonical: "/terms-and-conditions" },
};

const QUICK_LINKS = [
  { href: "#important-note", label: "Important Note" },
  { href: "#environmental-responsibility", label: "Environment" },
  { href: "#code-of-conduct", label: "Code of Conduct" },
  { href: "#health-fitness", label: "Health & Fitness" },
  { href: "#liability", label: "Liability" },
  { href: "#restrictions", label: "Restrictions" },
  { href: "#photography-rights", label: "Photography Rights" },
  { href: "#emergency-awareness", label: "Emergency & Awareness" },
  { href: "#no-alcohol-smoking", label: "No Smoking / Alcohol" },
  { href: "#cancellation-refund", label: "Cancellation & Refund" },
] as const;

const CANCELLATION_ROWS = [
  {
    situation: "Within 48 hours before departure",
    policy: "No refund, no voucher and no rescheduling.",
    highlight: "crimson",
  },
  {
    situation: "More than 48 hours before departure",
    policy:
      "45% cancellation fee on total trip cost. Remaining 55% will be refunded within 5–7 working days. No rescheduling.",
    highlight: "neutral",
  },
  {
    situation: "Natural disasters or unexpected situations",
    policy: "50% refund + 50% credit voucher valid for 12 months.",
    highlight: "forest",
  },
  {
    situation: "Website bookings",
    policy: "GST and payment gateway charges will be deducted from the refund.",
    highlight: "neutral",
  },
] as const;

export default function TermsPage() {
  return (
    <div className="pt-24 sm:pt-28 pb-20 bg-[#FAF9F6]">
      <article className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Header & Section Jump Chips */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0f291e]/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0f291e]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#b8431d]" aria-hidden="true" />
            <span>Kaggadu Adventures Policy</span>
          </div>

          <h1 className="font-editorial text-[clamp(2rem,5vw,2.85rem)] leading-[1.08] font-semibold text-[#0f291e]">
            Terms &amp; Conditions
          </h1>

          <p className="text-sm sm:text-base text-[#526058] max-w-2xl leading-relaxed">
            Participation guidelines, trail safety standards, liability awareness, and cancellation &amp; refund terms for all Kaggadu Adventures treks, trips, camping batches, and community outings.
          </p>

          <nav aria-label="Terms sections" className="pt-1 flex flex-wrap gap-2">
            {QUICK_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[36px] items-center rounded-full border border-black/10 bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#0f291e] hover:border-[#b8431d] hover:text-[#b8431d] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </header>

        {/* Zero-tolerance Alert Banner */}
        <section
          id="important-note"
          className="scroll-mt-24 rounded-2xl border border-[#b8431d]/25 bg-[#b8431d]/[0.05] p-5 sm:p-6 space-y-2"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#b8431d]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Important Note for All Participants</span>
          </div>
          <p className="text-sm sm:text-base text-[#1A241F]/90 leading-relaxed">
            By registering or booking a trip with Kaggadu Adventures (Kaggadu Trek and Camping), you confirm that you have read, understood, and agreed to comply with all safety guidelines, environmental rules, medical disclosure requirements, and cancellation terms outlined on this page.
          </p>
        </section>

        {/* Core Participation Guidelines */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 sm:p-8 space-y-7 text-sm sm:text-[15px] text-[#1A241F]/85 leading-relaxed">
          {/* 1. Environmental Responsibility */}
          <section id="environmental-responsibility" className="scroll-mt-24 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0f291e] text-[#FFFFFF]">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                1. Environmental Responsibility
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Participants are expected to strictly respect and preserve the natural environment throughout the entire trip.
              </li>
              <li>
                Littering, damaging trails or property, malpractice, or any illegal activities that harm the ecosystem are strictly prohibited.
              </li>
              <li>
                Do not create any nuisance on the way by throwing any kind of plastic waste or non-biodegradable trash.
              </li>
            </ul>
          </section>

          <hr className="border-black/8" />

          {/* 2. Code of Conduct */}
          <section id="code-of-conduct" className="scroll-mt-24 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0f291e] text-[#FFFFFF]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                2. Code of Conduct
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Participants are required to respect the ethnicity, culture, and local environment of the place of visit as well as fellow trekkers.
              </li>
              <li>
                Any behaviour deemed disrespectful, harmful, or illegal may result in immediate expulsion from the trek without any refund.
              </li>
              <li>
                For the trip to be a safe and memorable experience, you must cooperate with your Trip Captain and follow trail instructions.
              </li>
              <li>
                Please stay with the group at all times. Do not deviate from the path or separate from the group; if you need to step away from the group, inform the Trek Lead first.
              </li>
            </ul>
          </section>

          <hr className="border-black/8" />

          {/* 3. Health & Fitness */}
          <section id="health-fitness" className="scroll-mt-24 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#b8431d] text-[#FFFFFF]">
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                3. Health, Fitness &amp; Declaration
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Participants must be in good physical and mental health and possess the fitness level required for the trek.
              </li>
              <li>
                It is recommended to consult a medical professional before participating, especially if you have any pre-existing medical conditions.
              </li>
              <li>
                It is the participant&apos;s responsibility to inform us in advance of any pre-existing medical conditions, allergies, or physical limitations that may affect their ability to participate in the trip.
              </li>
              <li>
                All participants must mandatorily sign the declaration form before starting the journey. Participants under 18 years of age must submit a consent letter signed by their parent or legal guardian.
              </li>
            </ul>
          </section>

          <hr className="border-black/8" />

          {/* 4. Liability & Personal Belongings */}
          <section id="liability" className="scroll-mt-24 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0f291e] text-[#FFFFFF]">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                4. Liability, Insurance &amp; Personal Belongings
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Participants join the trek at their own risk, and Kaggadu Trek and Camping (Kaggadu Adventures) will not be held liable for any injuries, accidents, loss, or damage during the trek.
              </li>
              <li>
                You will be solely responsible for your personal belongings. Kaggadu Trek and Camping does not take responsibility for the loss or damage of any personal belongings.
              </li>
              <li>
                Medical or accidental insurance is <strong>not included</strong> in the trip cost. It is strongly advised to have personal travel insurance covering adventure activities and trekking. If you require insurance arranged through us, please inform our team at least <strong>24 hours before departure</strong> (arranged at additional cost).
              </li>
            </ul>
          </section>

          <hr className="border-black/8" />

          {/* 5. Important Notes & Trail Restrictions */}
          <section id="restrictions" className="scroll-mt-24 space-y-2.5">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
              5. Restrictions, Weather &amp; Travel Conditions
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                The trek organizers reserve the right to modify or cancel the trek in case of unforeseen circumstances such as weather conditions, natural disasters, or factors beyond their control. Participants will be notified of significant itinerary changes as and when they occur.
              </li>
              <li>
                Occasionally, local authorities may restrict entry to one or more places mentioned in the itinerary. Under such circumstances, Kaggadu Trek and Camping will not be held responsible, though we will try to make suitable alternate arrangements where possible.
              </li>
              <li>
                On-time arrival at the destination may be delayed due to heavy rains, road damage, traffic, roadblocks, or other unavoidable circumstances. Similarly, the arrival of local jeeps may be delayed due to unforeseen conditions — please be ready to wait patiently.
              </li>
              <li>
                Do not expect luxury accommodation or facilities on the trip; outdoor expeditions take place outside usual comfort zones. Hot water facilities and campfires cannot be guaranteed due to weather and local conditions.
              </li>
              <li>
                Do not expect the exact same views depicted in pictures on Instagram or WhatsApp — trail visibility and scenery depend on weather conditions.
              </li>
              <li>
                Exercise extreme caution while clicking photographs and never risk your life for photos.
              </li>
              <li>
                Do not enter the sea, water streams, or waterfalls without explicit permission from the Trip Captain.
              </li>
              <li>
                If a batch does not reach the minimum required number of participants, the batch will be cancelled and the trip amount will be refunded. For website bookings, payment gateway fees and GST are non-refundable.
              </li>
            </ul>
          </section>

          <hr className="border-black/8" />

          {/* 6. Photography Rights */}
          <section id="photography-rights" className="scroll-mt-24 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0f291e] text-[#FFFFFF]">
                <Camera className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                6. Photography Rights
              </h2>
            </div>
            <p>
              Kaggadu Adventures reserves the right to take photographs and videos of you during the trip and to use them for promotional purposes. By booking a trip with us, you automatically grant us a royalty-free, perpetual, worldwide, and irrevocable license to use your images in photographs and videos across promotional material, website, social media, collateral, and any other marketing and publicity materials.
            </p>
          </section>

          <hr className="border-black/8" />

          {/* 7. Emergency Situations & Awareness */}
          <section id="emergency-awareness" className="scroll-mt-24 space-y-2.5">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
              7. Emergency Situations &amp; Risk Awareness
            </h2>
            <p>
              <strong>Awareness &amp; Assumption of Risk:</strong> You accept that the very nature of active, adventure travel requires a degree of personal risk. You are likely to visit places where geographical, weather, cultural, or local conditions might pose risks, dangers, and physical challenges. By booking a tour with Kaggadu Adventures, you accept that you are aware of the personal risks, dangers, and challenges that might arise. You hereby assume all such risk and release Kaggadu Trek and Camping (Kaggadu Adventures) from all claims and causes of action arising from damages, injuries, or death resulting from these inherent risks. It is your responsibility to familiarize yourself with customs, weather conditions, physical challenges, and applicable local laws (as well as local emergency/embassy contacts where relevant) for each destination.
            </p>
            <p>
              <strong>Emergency Evacuation &amp; Medical Costs:</strong> In the event you fall ill or suffer an accident during the trip, all hospital expenses, doctor fees, repatriation expenses, evacuation from road or mountain, and any other charges incurred as a direct or indirect result of your illness or accident are solely your responsibility.
            </p>
          </section>

          <hr className="border-black/8" />

          {/* 8. No Smoking / Alcohol / Intoxicants */}
          <section
            id="no-alcohol-smoking"
            className="scroll-mt-24 rounded-xl border border-[#b8431d]/25 bg-[#b8431d]/[0.04] p-4 sm:p-5 space-y-2"
          >
            <div className="flex items-center gap-2 text-[#b8431d]">
              <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#0f291e]">
                8. No Smoking, Alcohol or Any Intoxicants
              </h2>
            </div>
            <p>
              Strictly no drinking or smoking is permitted during the entire duration of travel and throughout the trek. Kaggadu Adventures does not support smoking or any sort of alcohol or intoxicant consumption during the journey, and we earnestly request all participants to refrain from such practices while travelling with us.
            </p>
            <p>
              Smoking is injurious to health and hazardous to forest ecology, and alcohol impairs safety and causes discomfort to fellow mates. Zero smoking, alcohol, or intoxicants will be tolerated on the trip/trek — <strong>any participant violating this rule will be immediately terminated from the trip/trek with NO REFUND</strong>.
            </p>
          </section>
        </div>

        {/* 9. Cancellation & Refund Policy Card */}
        <section
          id="cancellation-refund"
          className="scroll-mt-24 rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-5 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b8431d] text-[#FFFFFF]">
                <RefreshCcw className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#b8431d]">
                  Kaggadu Adventures
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#0f291e]">
                  Cancellation &amp; Refund Policy
                </h2>
              </div>
            </div>
            <span className="rounded-full bg-[#0f291e]/6 px-3 py-1 text-xs font-medium text-[#0f291e]">
              Refund timeline: 5–7 working days
            </span>
          </div>

          {/* Mobile Stacked Cards (zero horizontal overflow on small screens) */}
          <div className="space-y-3 md:hidden">
            {CANCELLATION_ROWS.map((row) => (
              <div
                key={row.situation}
                className="rounded-xl border border-black/10 bg-[#FAF9F6] p-4 space-y-1.5"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
                  {row.situation}
                </p>
                <p
                  className={`text-sm font-medium leading-relaxed ${
                    row.highlight === "crimson"
                      ? "text-[#b8431d]"
                      : row.highlight === "forest"
                        ? "text-[#0f291e] font-semibold"
                        : "text-[#1A241F]"
                  }`}
                >
                  {row.policy}
                </p>
              </div>
            ))}
          </div>

          {/* Tablet / Desktop Policy Table */}
          <div className="hidden md:block overflow-hidden rounded-xl border border-black/10">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#0f291e] text-[#FFFFFF]">
                  <th className="py-3.5 px-4 font-semibold w-[40%]">
                    Cancellation Situation
                  </th>
                  <th className="py-3.5 px-4 font-semibold">Refund Policy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/8 bg-[#FFFFFF]">
                {CANCELLATION_ROWS.map((row) => (
                  <tr key={row.situation} className="hover:bg-[#FAF9F6]/70">
                    <td className="py-3.5 px-4 font-semibold text-[#0f291e] align-top">
                      {row.situation}
                    </td>
                    <td
                      className={`py-3.5 px-4 leading-relaxed ${
                        row.highlight === "crimson"
                          ? "font-semibold text-[#b8431d]"
                          : "text-[#1A241F]/90"
                      }`}
                    >
                      {row.policy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-black/8 bg-[#FAF9F6] p-4 text-xs sm:text-sm text-[#1A241F]/85 leading-relaxed space-y-1">
            <p>
              <strong className="text-[#0f291e]">Booking Payment Terms:</strong>{" "}
              A <strong>40% advance payment</strong> is required before departure to confirm your slot. The remaining <strong>60% balance</strong> is payable at the pickup point before boarding.
            </p>
            <p>
              <strong className="text-[#0f291e]">Important:</strong> Natural disasters include heavy rain, floods, landslides, thunderstorms, and earthquakes. Unexpected situations include political unrest, curfews, riots, lockdowns, and sudden forest entry restrictions.
            </p>
            <p className="font-medium text-[#0f291e] pt-1">
              Thank you for understanding and choosing Kaggadu Adventures! 🌿
            </p>
          </div>
        </section>

        {/* Bottom Navigation / Support Links */}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            href="/events"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#b8431d] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors shadow-xs"
          >
            Browse Upcoming Adventures
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              href="/privacy-policy"
              className="inline-flex min-h-[44px] items-center font-medium text-[#0f291e] hover:underline"
            >
              Privacy Policy
            </Link>
            <span className="text-black/20" aria-hidden="true">
              •
            </span>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center font-medium text-[#0f291e] hover:underline"
            >
              Questions? Contact Us
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
