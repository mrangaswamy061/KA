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
      <div className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2] px-4 py-3 text-xs text-[#1E2421]/75">
        WhatsApp enquiry number is not configured yet. Please use the online registration form or{" "}
        <Link href="/contact" className="underline text-[#3E6B48] font-medium">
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
        className={`inline-flex items-center justify-center gap-2 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-5 py-3 text-sm font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors ${className}`}
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </a>
      {showNote && (
        <p className="text-[11px] text-[#1E2421]/70 leading-snug">
          {isShortLink
            ? "Opens our official WhatsApp Business chat so you can message our team directly (this does not create an automatic online booking)."
            : "Opens WhatsApp with a prefilled message. Please send the message in WhatsApp to complete your enquiry (this does not create an automatic online booking)."}
        </p>
      )}
    </div>
  );
}
