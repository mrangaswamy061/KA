"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Minus,
  Plus,
  Copy,
  Check,
  MessageCircle,
  IndianRupee,
  CalendarCheck,
} from "lucide-react";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import {
  BookingPaymentPanel,
  DEFAULT_PAYMENT_PHONE,
} from "@/components/forms/BookingPaymentPanel";
import { buildWhatsAppEnquiryUrl } from "@/lib/whatsapp/links";
import {
  BOOKING_ADVANCE_PERCENT,
  BOOKING_BALANCE_PERCENT,
  calculateBookingPaymentSplit,
  formatBatchSerial,
  formatINR,
} from "@/lib/utils/format";

interface EventRegistrationFormProps {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  price?: number | null;
  registrationInstructions?: string | null;
  isVolunteer?: boolean;
  isOpenForRegistration: boolean;
  statusLabel: string;
  remainingSeats?: number | null;
  seatLabel?: string | null;
  whatsappNumber?: string | null;
  variant?: "card" | "modal";
  onBookingSuccess?: () => void;
}

const PAYMENT_PHONE =
  (typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_PAYMENT_PHONE?.trim()
    : "") || DEFAULT_PAYMENT_PHONE;

export function EventRegistrationForm({
  eventId,
  eventTitle,
  eventDate,
  price = null,
  registrationInstructions = null,
  isVolunteer = false,
  isOpenForRegistration,
  statusLabel,
  remainingSeats = null,
  seatLabel = null,
  whatsappNumber,
  variant = "card",
  onBookingSuccess,
}: EventRegistrationFormProps) {
  const [bookingMode, setBookingMode] = useState<"online" | "whatsapp">("online");
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [participantsInput, setParticipantsInput] = useState("1");
  const baseLimit = isVolunteer ? 20 : 30;
  const maxParticipantsAllowed =
    typeof remainingSeats === "number" && remainingSeats > 0
      ? Math.min(baseLimit, remainingSeats)
      : baseLimit;
  const isEffectiveOpen =
    isOpenForRegistration && (remainingSeats === null || remainingSeats > 0);
  const effectiveStatusLabel =
    isOpenForRegistration && remainingSeats === 0
      ? "fully booked"
      : statusLabel;
  const parsedParticipants = Number(participantsInput);
  const participantsCount =
    Number.isInteger(parsedParticipants) && parsedParticipants >= 1
      ? Math.min(parsedParticipants, maxParticipantsAllowed)
      : 1;
  const [emergencyContact, setEmergencyContact] = useState("");
  const [message, setMessage] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<"ref" | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    batchSerialNumber: number | null;
    emailSent: boolean;
  } | null>(null);

  const hasNumericPrice = typeof price === "number" && price > 0;
  const paymentSplit = !isVolunteer
    ? calculateBookingPaymentSplit(price, participantsCount)
    : null;
  const totalAmount = hasNumericPrice ? price * participantsCount : null;
  const formattedTotal =
    totalAmount !== null ? formatINR(totalAmount) : formatINR(price);

  function updateParticipantCount(nextCount: number) {
    const clamped = Math.max(1, Math.min(maxParticipantsAllowed, nextCount));
    setParticipantsInput(String(clamped));
  }

  async function handleCopyText(value: string, key: "ref") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures on locked contexts
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = isVolunteer
        ? "/api/volunteer-registrations"
        : "/api/registrations";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          fullName,
          mobile,
          email,
          participantsCount,
          emergencyContact: isVolunteer ? undefined : emergencyContact,
          message,
          consentAccepted,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to complete registration. Please check your details.");
        return;
      }

      setConfirmation({
        referenceCode: data.referenceCode,
        batchSerialNumber:
          typeof data.batchSerialNumber === "number" ? data.batchSerialNumber : null,
        emailSent: Boolean(data.emailSent),
      });
      onBookingSuccess?.();
    } catch {
      setError("Network error while submitting registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const outerClass =
    variant === "modal"
      ? "space-y-4"
      : "rounded-2xl bg-[#FFFFFF] border border-black/5 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-8 space-y-5";

  if (!isEffectiveOpen) {
    return (
      <div className={outerClass}>
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-[#b8431d] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#0f291e]">
              Online Registration Unavailable ({effectiveStatusLabel})
            </h3>
            <p className="text-sm text-[#526058] mt-1">
              This event is currently marked as <strong>{effectiveStatusLabel}</strong>. Reach out on WhatsApp for waitlist or upcoming batch dates.
            </p>
          </div>
        </div>
        <WhatsAppButton
          whatsappNumber={whatsappNumber}
          eventName={eventTitle}
          eventDate={eventDate}
          className="w-full"
        />
      </div>
    );
  }

  if (confirmation) {
    const batchSerialLabel = formatBatchSerial(confirmation.batchSerialNumber);

    return (
      <div
        role="status"
        className={
          variant === "modal"
            ? "space-y-4"
            : "rounded-2xl bg-[#FFFFFF] border border-[#0f291e]/20 shadow-[0_6px_24px_-8px_rgba(23,23,23,0.08)] p-6 sm:p-8 space-y-5"
        }
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-[#0f291e] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-editorial text-2xl font-semibold text-[#0f291e]">
              Booking Request Received
            </h3>
            <p className="text-sm text-[#526058]">
              Your {isVolunteer ? "volunteer registration" : "booking"} for{" "}
              <strong className="text-[#0f291e]">{eventTitle}</strong> ({participantsCount}{" "}
              {participantsCount === 1 ? "person" : "people"}) is saved.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-[#FAF9F6] border border-black/8 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] uppercase tracking-wider text-[#0f291e] font-semibold">
                  Reference Code
                </p>
                {batchSerialLabel && (
                  <span className="inline-flex items-center rounded-full bg-[#0f291e] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
                    Batch S.No {batchSerialLabel}
                  </span>
                )}
              </div>
              <p className="font-mono text-xl font-bold text-[#0f291e] mt-0.5">
                {confirmation.referenceCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyText(confirmation.referenceCode, "ref")}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-black/15 bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#0f291e] hover:border-[#0f291e]/40 transition-colors"
            >
              {copiedKey === "ref" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0f291e]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>

          {totalAmount !== null && (
            <div className="pt-2.5 border-t border-black/8 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#526058]">
                  Total Amount ({participantsCount} × {formatINR(price)})
                </span>
                <span className="font-semibold text-[#0f291e]">{formattedTotal}</span>
              </div>
              {paymentSplit && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#b8431d]">
                      {BOOKING_ADVANCE_PERCENT}% Advance Due Now (Confirm Slot)
                    </span>
                    <span className="font-bold text-[#b8431d] text-base">
                      {formatINR(paymentSplit.advanceAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#526058]">
                    <span>
                      {BOOKING_BALANCE_PERCENT}% Balance at Pickup Point
                    </span>
                    <span className="font-semibold text-[#0f291e]">
                      {formatINR(paymentSplit.balanceAmount)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          <p className="text-xs text-[#526058]">
            {confirmation.emailSent
              ? "A confirmation email has been sent to your email address."
              : paymentSplit
              ? `Please save this reference code. Pay ${BOOKING_ADVANCE_PERCENT}% advance (${formatINR(
                  paymentSplit.advanceAmount
                )}) before departure to confirm your slot, and pay the remaining ${BOOKING_BALANCE_PERCENT}% (${formatINR(
                  paymentSplit.balanceAmount
                )}) at the pickup point.`
              : "Please save this reference code. Our team will confirm seat & payment details shortly."}
          </p>
        </div>

        {isVolunteer ? (
          registrationInstructions && (
            <div className="rounded-xl border border-[#0f291e]/15 bg-[#FAF9F6] p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0f291e]">
                Volunteer Instructions
              </p>
              <p className="text-xs text-[#1A241F]/85 whitespace-pre-line leading-relaxed">
                {registrationInstructions}
              </p>
            </div>
          )
        ) : (
          <BookingPaymentPanel
            eventTitle={eventTitle}
            eventDate={eventDate}
            referenceCode={confirmation.referenceCode}
            batchSerialLabel={batchSerialLabel}
            fullName={fullName}
            participantsCount={participantsCount}
            totalAmount={paymentSplit?.totalAmount ?? totalAmount}
            advanceAmount={paymentSplit?.advanceAmount ?? null}
            balanceAmount={paymentSplit?.balanceAmount ?? null}
            registrationInstructions={registrationInstructions}
          />
        )}
      </div>
    );
  }

  const instantWhatsAppMessage = [
    "Hello Kaggadu Adventures! I'd like to book this adventure:",
    "",
    `Adventure: ${eventTitle}`,
    `Date: ${eventDate}`,
    fullName.trim() ? `Name: ${fullName.trim()}` : "",
    mobile.trim() ? `Mobile: ${mobile.trim()}` : "",
    `Participants: ${participantsCount}`,
    paymentSplit
      ? `Total Estimate: ${formatINR(paymentSplit.totalAmount)} (${formatINR(
          price
        )} x ${participantsCount})`
      : totalAmount !== null
      ? `Total Estimate: ${formatINR(totalAmount)} (${formatINR(price)} x ${participantsCount})`
      : price !== null
      ? `Pricing: ${formatINR(price)}`
      : "",
    paymentSplit
      ? `${BOOKING_ADVANCE_PERCENT}% Advance (to confirm): ${formatINR(
          paymentSplit.advanceAmount
        )}`
      : "",
    paymentSplit
      ? `${BOOKING_BALANCE_PERCENT}% Balance (at pickup point): ${formatINR(
          paymentSplit.balanceAmount
        )}`
      : "",
    message.trim() ? `Notes: ${message.trim()}` : "",
    "",
    paymentSplit
      ? `Please share slot availability and UPI / payment details for the ${BOOKING_ADVANCE_PERCENT}% advance.`
      : "Please share slot availability and UPI / payment link.",
  ]
    .filter(Boolean)
    .join("\n");

  const instantWhatsAppHref = buildWhatsAppEnquiryUrl({
    whatsappNumber,
    customMessage: instantWhatsAppMessage,
  });

  return (
    <div className={outerClass}>
      {variant !== "modal" && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-editorial text-2xl font-semibold text-[#0f291e]">
              {isVolunteer ? "Register as Volunteer" : "Book & Register Online"}
            </h3>
            {seatLabel && (
              <span className="inline-flex items-center rounded-full bg-[#0f291e]/10 border border-[#0f291e]/20 px-3 py-0.5 text-xs font-semibold text-[#0f291e]">
                {seatLabel}
              </span>
            )}
          </div>
          <p className="text-sm text-[#526058]">
            {eventTitle} • {eventDate}
          </p>
        </div>
      )}

      {/* Mode Switcher: Online Booking Form vs Instant WhatsApp Book */}
      <div
        role="tablist"
        aria-label="Choose booking method"
        className="grid grid-cols-2 rounded-full bg-[#FAF9F6] border border-black/10 p-1 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={bookingMode === "online"}
          onClick={() => setBookingMode("online")}
          className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all ${
            bookingMode === "online"
              ? "bg-[#0f291e] text-[#FFFFFF] shadow-xs"
              : "text-[#526058] hover:text-[#0f291e]"
          }`}
        >
          <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Book Online</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={bookingMode === "whatsapp"}
          onClick={() => setBookingMode("whatsapp")}
          className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all ${
            bookingMode === "whatsapp"
              ? "bg-[#0f291e] text-[#FFFFFF] shadow-xs"
              : "text-[#526058] hover:text-[#0f291e]"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>WhatsApp Book</span>
        </button>
      </div>

      {/* Live Price & Participant Summary */}
      <div className="rounded-xl bg-[#FAF9F6] border border-black/8 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#526058] inline-flex items-center gap-1">
              <IndianRupee className="h-3 w-3 text-[#b8431d]" aria-hidden="true" />
              <span>
                {hasNumericPrice
                  ? `${formatINR(price)} / person`
                  : formatINR(price)}
              </span>
            </p>
            <p className="text-sm font-semibold text-[#0f291e]">
              {hasNumericPrice
                ? `Total for ${participantsCount} ${
                    participantsCount === 1 ? "person" : "people"
                  }`
                : `${participantsCount} ${
                    participantsCount === 1 ? "Participant" : "Participants"
                  }`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateParticipantCount(participantsCount - 1)}
              disabled={participantsCount <= 1}
              aria-label="Decrease participants"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/15 bg-[#FFFFFF] text-[#0f291e] hover:border-[#0f291e] disabled:opacity-40 transition-colors"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              aria-live="polite"
              className="min-w-[2.25rem] text-center text-base font-bold text-[#0f291e]"
            >
              {participantsCount}
            </span>
            <button
              type="button"
              onClick={() => updateParticipantCount(participantsCount + 1)}
              disabled={participantsCount >= maxParticipantsAllowed}
              aria-label="Increase participants"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/15 bg-[#FFFFFF] text-[#0f291e] hover:border-[#0f291e] disabled:opacity-40 transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            {totalAmount !== null && (
              <span className="ml-1 text-base sm:text-lg font-bold text-[#0f291e]">
                {formattedTotal}
              </span>
            )}
          </div>
        </div>

        {paymentSplit && (
          <div className="pt-2.5 border-t border-black/8 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-[#FFFFFF] border border-[#b8431d]/20 px-3 py-2">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#b8431d]">
                  {BOOKING_ADVANCE_PERCENT}% Advance to Confirm
                </span>
                <span className="text-sm font-bold text-[#b8431d]">
                  {formatINR(paymentSplit.advanceAmount)}
                </span>
              </div>
              <div className="rounded-lg bg-[#FFFFFF] border border-black/10 px-3 py-2">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#526058]">
                  {BOOKING_BALANCE_PERCENT}% Balance at Pickup
                </span>
                <span className="text-sm font-bold text-[#0f291e]">
                  {formatINR(paymentSplit.balanceAmount)}
                </span>
              </div>
            </div>
            <p className="text-[11px] font-medium text-[#526058]">
              Pay advance via <strong className="text-[#0f291e]">QR Code</strong>,{" "}
              <strong className="text-[#0f291e]">UPI Pay</strong>, or{" "}
              <strong className="text-[#0f291e]">WhatsApp Pay ({PAYMENT_PHONE})</strong>{" "}
              on the next step.
            </p>
          </div>
        )}
      </div>

      {bookingMode === "whatsapp" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor={`wa-name-${eventId}`} className="block text-xs font-medium text-[#0f291e] mb-1">
                Your Name (Optional)
              </label>
              <input
                id={`wa-name-${eventId}`}
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`wa-mobile-${eventId}`} className="block text-xs font-medium text-[#0f291e] mb-1">
                Phone Number (Optional)
              </label>
              <input
                id={`wa-mobile-${eventId}`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`wa-notes-${eventId}`} className="block text-xs font-medium text-[#0f291e] mb-1">
                Pickup Point / Question (Optional)
              </label>
              <input
                id={`wa-notes-${eventId}`}
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g., Bengaluru pickup, vegan meal preference..."
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
          </div>

          {instantWhatsAppHref ? (
            <a
              href={instantWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0f291e] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#1A241F] transition-colors shadow-sm"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Book on WhatsApp
                {paymentSplit
                  ? ` • ${BOOKING_ADVANCE_PERCENT}% Advance ${formatINR(
                      paymentSplit.advanceAmount
                    )}`
                  : totalAmount !== null
                  ? ` • ${formattedTotal}`
                  : ""}
              </span>
            </a>
          ) : (
            <p className="text-xs text-[#526058]">
              WhatsApp booking number is not configured yet. Please use the Book Online tab.
            </p>
          )}
          <p className="text-[11px] text-[#526058] text-center">
            Opens WhatsApp with your event date, participant count, and total prefilled.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label
                htmlFor={`reg-full-name-${eventId}`}
                className="block text-sm font-medium text-[#0f291e] mb-1"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id={`reg-full-name-${eventId}`}
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={`reg-mobile-${eventId}`}
                className="block text-sm font-medium text-[#0f291e] mb-1"
              >
                Mobile Number (India) <span className="text-red-600">*</span>
              </label>
              <input
                id={`reg-mobile-${eventId}`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={`reg-email-${eventId}`}
                className="block text-sm font-medium text-[#0f291e] mb-1"
              >
                Email Address <span className="text-red-600">*</span>
              </label>
              <input
                id={`reg-email-${eventId}`}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            {!isVolunteer && (
              <div className="sm:col-span-2">
                <label
                  htmlFor={`reg-emergency-${eventId}`}
                  className="block text-sm font-medium text-[#0f291e] mb-1"
                >
                  Emergency Contact
                </label>
                <input
                  id={`reg-emergency-${eventId}`}
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & phone number"
                  className="w-full min-h-[44px] rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor={`reg-message-${eventId}`}
                className="block text-sm font-medium text-[#0f291e] mb-1"
              >
                Pickup Point / Dietary or Medical Notes
              </label>
              <textarea
                id={`reg-message-${eventId}`}
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Preferred boarding point, medical or dietary notes..."
                className="w-full rounded-xl border border-black/10 bg-[#FAF9F6] px-3.5 py-2.5 text-base sm:text-sm text-[#1A241F] focus:border-[#0f291e] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <input
              id={`reg-consent-${eventId}`}
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-black/20 text-[#b8431d] focus:ring-[#b8431d]"
            />
            <label
              htmlFor={`reg-consent-${eventId}`}
              className="text-xs text-[#526058] leading-relaxed"
            >
              I agree to the{" "}
              <Link href="/terms-and-conditions" className="underline text-[#0f291e] font-medium">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy-policy" className="underline text-[#0f291e] font-medium">
                Privacy Policy
              </Link>{" "}
              and consent to Kaggadu Adventures contacting me regarding this booking.
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#b8431d] px-6 py-3.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-60 transition-colors shadow-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Confirming Booking...
              </>
            ) : paymentSplit ? (
              `Book Slot • Pay ${BOOKING_ADVANCE_PERCENT}% Advance (${formatINR(
                paymentSplit.advanceAmount
              )})`
            ) : totalAmount !== null ? (
              `Confirm Booking • ${formattedTotal}`
            ) : (
              "Confirm Booking Online"
            )}
          </button>
        </form>
      )}
    </div>
  );
}
