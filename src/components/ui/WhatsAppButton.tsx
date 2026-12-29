import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";

interface WhatsAppButtonProps {
  whatsappNumber?: string | null;
  eventName?: string;
  participantName?: string;
  participantsCount?: number;
  eventDate?: string;
  label?: string;
  className?: string;
  showNote?: boolean;
}

export function WhatsAppButton({
  whatsappNumber,
  eventName,
  participantName,
  participantsCount,
  eventDate,
  label = "ENQUIRE VIA WHATSAPP",
  className = "",
  showNote = true,
}: WhatsAppButtonProps) {
  const url = buildWhatsAppEnquiryUrl({
    whatsappNumber,
    eventName,
    participantName,
    participantsCount,
    eventDate,
  });

  if (!url) {
    return (
      <div className="rounded-xl border border-black/5 bg-[#F6F7F6] px-4 py-3 text-xs text-[#1A241F]/75">
        WhatsApp enquiry number is not configured yet. Please use the online registration form or{" "}
        <Link href="/contact" className="underline text-[#0B2219] font-medium">
          Contact Us
        </Link>
        .
      </div>
    );
  }

  const isShortLink = url.startsWith("https://wa.me/message/");

  return (
    <div className="space-y-1.5">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#0B2219]/30 bg-[#0B2219]/5 px-5 py-3 text-sm font-semibold text-[#0B2219] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors ${className}`}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </a>
      {showNote && (
        <p className="text-[11px] text-[#526058] leading-snug">
          {isShortLink
            ? "Opens our official WhatsApp Business chat so you can message our team directly (this does not create an automatic online booking)."
            : "Opens WhatsApp with a prefilled message. Please send the message in WhatsApp to complete your enquiry (this does not create an automatic online booking)."}
        </p>
      )}
    </div>
  );
}
