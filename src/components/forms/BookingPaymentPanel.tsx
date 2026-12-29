"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  QrCode,
  Smartphone,
  Wallet,
} from "lucide-react";
import {
  BOOKING_ADVANCE_PERCENT,
  BOOKING_BALANCE_PERCENT,
  formatINR,
} from "@/lib/utils/format";

export const DEFAULT_PAYMENT_PHONE = "8550073228";

const PAYMENT_PHONE =
  (typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_PAYMENT_PHONE?.trim()
    : "") || DEFAULT_PAYMENT_PHONE;

const CONFIGURED_UPI_ID =
  typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_UPI_ID?.trim() || ""
    : "";

const CONFIGURED_QR_IMAGE_URL =
  typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_PAYMENT_QR_IMAGE_URL?.trim() || ""
    : "";

type PaymentTab = "qr" | "upi" | "whatsapp";

interface BookingPaymentPanelProps {
  eventTitle: string;
  eventDate: string;
  referenceCode: string;
  batchSerialLabel: string | null;
  fullName: string;
  participantsCount: number;
  totalAmount: number | null;
  advanceAmount: number | null;
  balanceAmount: number | null;
  registrationInstructions?: string | null;
}

export function BookingPaymentPanel({
  eventTitle,
  eventDate,
  referenceCode,
  batchSerialLabel,
  fullName,
  participantsCount,
  totalAmount,
  advanceAmount,
  balanceAmount,
  registrationInstructions = null,
}: BookingPaymentPanelProps) {
  const [activeTab, setActiveTab] = useState<PaymentTab>("qr");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<"phone" | "upi" | null>(null);

  const payAmount = advanceAmount ?? totalAmount;
  const activeUpiId = CONFIGURED_UPI_ID || `${PAYMENT_PHONE}@upi`;

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(
    activeUpiId
  )}&pn=${encodeURIComponent("Kaggadu Adventures")}${
    payAmount !== null ? `&am=${payAmount}` : ""
  }&cu=INR&tn=${encodeURIComponent(referenceCode)}`;

  const whatsappPayDigits = PAYMENT_PHONE.replace(/\D/g, "");
  const whatsappPayPhone =
    whatsappPayDigits.length === 10
      ? `91${whatsappPayDigits}`
      : whatsappPayDigits || `91${DEFAULT_PAYMENT_PHONE}`;

  const whatsappPayMessage = [
    "Hello Kaggadu Adventures!",
    "",
    `I have booked *${eventTitle}* and am paying via WhatsApp Pay / UPI to ${PAYMENT_PHONE}.`,
    batchSerialLabel ? `Batch Serial No.: ${batchSerialLabel}` : "",
    `Reference Code: ${referenceCode}`,
    `Name: ${fullName}`,
    `Date: ${eventDate}`,
    `Participants: ${participantsCount}`,
    totalAmount !== null ? `Total Amount: ${formatINR(totalAmount)}` : "",
    advanceAmount !== null
      ? `${BOOKING_ADVANCE_PERCENT}% Advance Paying Now: ${formatINR(advanceAmount)}`
      : "",
    balanceAmount !== null
      ? `${BOOKING_BALANCE_PERCENT}% Balance at Pickup Point: ${formatINR(balanceAmount)}`
      : "",
    "",
    "Please confirm my slot once the payment screenshot is shared here.",
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappPayHref = `https://wa.me/${whatsappPayPhone}?text=${encodeURIComponent(
    whatsappPayMessage
  )}`;

  useEffect(() => {
    if (CONFIGURED_QR_IMAGE_URL) {
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(upiDeepLink, {
      width: 240,
      margin: 2,
      color: {
        dark: "#0B2219",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });

    return () => {
      cancelled = true;
    };
  }, [upiDeepLink]);

  async function handleCopy(value: string, key: "phone" | "upi") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures on locked contexts
    }
  }

  const displayedQrUrl = CONFIGURED_QR_IMAGE_URL || qrDataUrl;

  return (
    <div className="rounded-xl border border-[#E04F16]/25 bg-[#F6F7F6] p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E04F16]">
          <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {advanceAmount !== null
              ? `Pay ${BOOKING_ADVANCE_PERCENT}% Advance (${formatINR(
                  advanceAmount
                )}) to Confirm`
              : "Complete Payment to Confirm Slot"}
          </span>
        </div>
        <span className="rounded-full bg-[#0B2219] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FFFFFF]">
          Pay No: {PAYMENT_PHONE}
        </span>
      </div>

      {advanceAmount !== null && balanceAmount !== null && (
        <p className="text-xs text-[#1A241F]/85 leading-relaxed">
          Pay{" "}
          <strong className="text-[#E04F16]">
            {BOOKING_ADVANCE_PERCENT}% advance ({formatINR(advanceAmount)})
          </strong>{" "}
          via QR Code, UPI Pay, or WhatsApp Pay ({PAYMENT_PHONE}) to confirm your
          slot. Remaining{" "}
          <strong className="text-[#0B2219]">
            {BOOKING_BALANCE_PERCENT}% ({formatINR(balanceAmount)})
          </strong>{" "}
          is payable at the pickup point.
        </p>
      )}

      {registrationInstructions && (
        <p className="text-xs text-[#1A241F]/85 whitespace-pre-line leading-relaxed">
          {registrationInstructions}
        </p>
      )}

      {/* 3 Payment Method Tabs: QR Code Pay | UPI Pay | WhatsApp Pay */}
      <div
        role="tablist"
        aria-label="Choose online payment option"
        className="grid grid-cols-3 rounded-xl bg-[#FFFFFF] border border-black/10 p-1 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "qr"}
          onClick={() => setActiveTab("qr")}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-all ${
            activeTab === "qr"
              ? "bg-[#0B2219] text-[#FFFFFF] shadow-xs"
              : "text-[#526058] hover:text-[#0B2219]"
          }`}
        >
          <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>QR Code Pay</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "upi"}
          onClick={() => setActiveTab("upi")}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-all ${
            activeTab === "upi"
              ? "bg-[#0B2219] text-[#FFFFFF] shadow-xs"
              : "text-[#526058] hover:text-[#0B2219]"
          }`}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>UPI Pay</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "whatsapp"}
          onClick={() => setActiveTab("whatsapp")}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-all ${
            activeTab === "whatsapp"
              ? "bg-[#0B2219] text-[#FFFFFF] shadow-xs"
              : "text-[#526058] hover:text-[#0B2219]"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>WhatsApp Pay</span>
        </button>
      </div>

      {/* Tab 1: QR Code Pay */}
      {activeTab === "qr" && (
        <div className="rounded-xl bg-[#FFFFFF] border border-black/10 p-4 flex flex-col items-center text-center space-y-3">
          {displayedQrUrl ? (
            <div className="rounded-xl border border-black/10 bg-[#FFFFFF] p-2 shadow-2xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayedQrUrl}
                alt={`UPI QR Code for ${PAYMENT_PHONE}`}
                width={184}
                height={184}
                className="h-[184px] w-[184px] object-contain"
              />
            </div>
          ) : (
            <div className="h-[184px] w-[184px] rounded-xl bg-[#F6F7F6] border border-black/10 flex items-center justify-center text-xs text-[#526058]">
              Generating QR...
            </div>
          )}

          <div className="space-y-1">
            <p className="text-xs font-bold text-[#0B2219]">
              Scan with GPay, PhonePe, Paytm, BHIM, or WhatsApp Pay
            </p>
            <p className="text-[11px] text-[#526058]">
              Mobile / UPI Number:{" "}
              <strong className="font-mono text-[#0B2219]">{PAYMENT_PHONE}</strong>
              {payAmount !== null && (
                <>
                  {" "}
                  • Amount:{" "}
                  <strong className="text-[#E04F16]">{formatINR(payAmount)}</strong>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(PAYMENT_PHONE, "phone")}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-semibold text-[#0B2219] hover:border-[#0B2219]"
            >
              {copiedKey === "phone" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0B2219]" aria-hidden="true" />
                  Copied {PAYMENT_PHONE}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy {PAYMENT_PHONE}
                </>
              )}
            </button>

            {displayedQrUrl && (
              <a
                href={displayedQrUrl}
                download={`kaggadu-${referenceCode}-qr.png`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-semibold text-[#0B2219] hover:border-[#0B2219]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Save QR
              </a>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: UPI Pay */}
      {activeTab === "upi" && (
        <div className="rounded-xl bg-[#FFFFFF] border border-black/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[#526058] block">
                UPI / Phone Number
              </span>
              <span className="font-mono text-sm font-bold text-[#0B2219]">
                {PAYMENT_PHONE}
              </span>
              <span className="block font-mono text-[11px] text-[#526058]">
                UPI ID: {activeUpiId}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(PAYMENT_PHONE, "phone")}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-black/15 px-3 py-1 text-xs font-semibold text-[#0B2219]"
              >
                {copiedKey === "phone" ? "Copied" : "Copy Number"}
              </button>
              <button
                type="button"
                onClick={() => handleCopy(activeUpiId, "upi")}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-black/15 px-3 py-1 text-xs font-semibold text-[#0B2219]"
              >
                {copiedKey === "upi" ? "Copied" : "Copy UPI ID"}
              </button>
            </div>
          </div>

          <a
            href={upiDeepLink}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#E04F16] px-5 py-3 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#C6400C] transition-colors shadow-xs"
          >
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {advanceAmount !== null
                ? `Pay ${BOOKING_ADVANCE_PERCENT}% Advance (${formatINR(
                    advanceAmount
                  )}) via UPI App`
                : "Pay via UPI App"}
            </span>
          </a>
          <p className="text-[11px] text-[#526058] text-center">
            Opens GPay, PhonePe, Paytm, BHIM, or any UPI app on mobile. You can also pay directly to mobile number <strong>{PAYMENT_PHONE}</strong>.
          </p>
        </div>
      )}

      {/* Tab 3: WhatsApp Pay */}
      {activeTab === "whatsapp" && (
        <div className="rounded-xl bg-[#FFFFFF] border border-black/10 p-4 space-y-3">
          <p className="text-xs text-[#1A241F]/85 leading-relaxed">
            Open WhatsApp chat with{" "}
            <strong className="font-mono text-[#0B2219]">{PAYMENT_PHONE}</strong>, tap
            the <strong>₹ (Pay)</strong> button inside WhatsApp to pay{" "}
            {payAmount !== null ? (
              <strong className="text-[#E04F16]">{formatINR(payAmount)}</strong>
            ) : (
              "the advance"
            )}{" "}
            via <strong>WhatsApp Pay</strong>, and share your confirmation in the same chat.
          </p>

          <a
            href={whatsappPayHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0B2219] px-5 py-3 text-xs sm:text-sm font-semibold text-[#FFFFFF] hover:bg-[#1A241F] transition-colors shadow-xs"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Pay via WhatsApp ({PAYMENT_PHONE})
              {payAmount !== null ? ` • ${formatINR(payAmount)}` : ""}
            </span>
          </a>
        </div>
      )}

      {/* Always-accessible screenshot/confirmation WhatsApp CTA */}
      <a
        href={whatsappPayHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#0B2219]/25 bg-[#FFFFFF] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0B2219] hover:bg-[#0B2219] hover:text-[#FFFFFF] transition-colors"
      >
        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Send Payment Screenshot &amp; Ref to {PAYMENT_PHONE}</span>
      </a>
    </div>
  );
}
