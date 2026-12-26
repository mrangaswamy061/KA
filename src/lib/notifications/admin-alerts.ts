import { sendNotificationEmail } from "@/lib/email/mailer";
import { syncContactsExcelSheet } from "@/lib/excel/contacts-sheet";
import {
  BOOKING_ADVANCE_PERCENT,
  BOOKING_BALANCE_PERCENT,
  escapeHtml,
  formatBatchSerial,
  formatINR,
} from "@/lib/utils/format";
import {
  BOOKING_ALERT_NUMBERS,
  formatBookingSmsText,
  formatEnquirySmsText,
  sendAdminSmsAlert,
} from "@/lib/notifications/sms";
import { sendAdminNtfyAlert } from "@/lib/notifications/ntfy";
import { sendWhatsAppAdminBookingAlert } from "@/lib/whatsapp/links";

/** Dispatches Excel sync, emails, WhatsApp, ntfy push, and SMS notifications to 7760013106 & 9353772729 after a booking. */
export async function dispatchBookingNotifications(params: {
  referenceCode: string;
  batchSerialNumber?: number | null;
  eventTitle: string;
  eventDate: string;
  fullName: string;
  mobile: string;
  email: string;
  participantsCount: number;
  isVolunteer?: boolean;
  totalAmount?: number | null;
  advanceAmount?: number | null;
  balanceAmount?: number | null;
}) {
  const safeName = escapeHtml(params.fullName);
  const safeTitle = escapeHtml(params.eventTitle);
  const safeDate = escapeHtml(params.eventDate);
  const roleLabel = params.isVolunteer ? "Volunteer Registration" : "Event Registration";
  const batchSerialLabel = formatBatchSerial(params.batchSerialNumber);
  const smsMessage = formatBookingSmsText(params);

  const hasPaymentSplit =
    !params.isVolunteer &&
    typeof params.totalAmount === "number" &&
    typeof params.advanceAmount === "number" &&
    typeof params.balanceAmount === "number";

  const paymentTextBlock = hasPaymentSplit
    ? `\n\nPayment Terms:\n- Total Amount: ${formatINR(params.totalAmount)}\n- ${BOOKING_ADVANCE_PERCENT}% Advance (to confirm slot): ${formatINR(
        params.advanceAmount
      )}\n- ${BOOKING_BALANCE_PERCENT}% Balance (payable at pickup point): ${formatINR(
        params.balanceAmount
      )}`
    : "";

  const paymentHtmlBlock = hasPaymentSplit
    ? `<p><strong>Payment Terms:</strong><br/>Total Amount: ${escapeHtml(
        formatINR(params.totalAmount)
      )}<br/><strong>${BOOKING_ADVANCE_PERCENT}% Advance (for slot confirmation):</strong> ${escapeHtml(
        formatINR(params.advanceAmount)
      )}<br/><strong>${BOOKING_BALANCE_PERCENT}% Balance (at pickup point):</strong> ${escapeHtml(
        formatINR(params.balanceAmount)
      )}</p>`
    : "";

  const whatsappAlertText = [
    `New Kaggadu ${params.isVolunteer ? "Volunteer" : "Booking"}!`,
    batchSerialLabel ? `Batch Serial: ${batchSerialLabel}` : "",
    `Ref: ${params.referenceCode}`,
    `Event: ${params.eventTitle} (${params.eventDate})`,
    `Name: ${params.fullName}`,
    `Mobile: ${params.mobile}`,
    `Participants: ${params.participantsCount}`,
    hasPaymentSplit
      ? `Total: ${formatINR(params.totalAmount)} | 40% Adv: ${formatINR(
          params.advanceAmount
        )} | Pickup: ${formatINR(params.balanceAmount)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  const adminDashboardUrl = siteUrl ? `${siteUrl}/admin/dashboard` : undefined;

  const tasks: Promise<unknown>[] = [
    syncContactsExcelSheet(),
    sendNotificationEmail({
      to: params.email,
      subject: `${
        params.isVolunteer ? "Volunteer Registration" : "Registration"
      } Received: ${params.eventTitle} (${params.referenceCode})`,
      text: params.isVolunteer
        ? `Hello ${params.fullName},\n\nThank you for volunteering for ${params.eventTitle} (${params.eventDate}).\n${
            batchSerialLabel ? `Batch Serial No.: ${batchSerialLabel}\n` : ""
          }Reference Code: ${params.referenceCode}\n\n— Kaggadu Adventures`
        : `Hello ${params.fullName},\n\nWe have received your registration for ${params.eventTitle} (${params.eventDate}).\n${
            batchSerialLabel ? `Batch Serial No.: ${batchSerialLabel}\n` : ""
          }Reference Code: ${params.referenceCode}\nParticipants: ${params.participantsCount}${paymentTextBlock}\n\nPlease complete the ${BOOKING_ADVANCE_PERCENT}% advance payment to confirm your slot. Our team will connect with you shortly.\n\nThank you,\nKaggadu Adventures`,
      html: params.isVolunteer
        ? `<p>Hello ${safeName},</p><p>Thank you for registering as a volunteer for <strong>${safeTitle}</strong> (${safeDate}).</p><p>${
            batchSerialLabel
              ? `<strong>Batch Serial No.:</strong> ${escapeHtml(batchSerialLabel)}<br/>`
              : ""
          }<strong>Reference Code:</strong> ${params.referenceCode}</p><p>— Kaggadu Adventures</p>`
        : `<p>Hello ${safeName},</p><p>We have received your registration for <strong>${safeTitle}</strong> (${safeDate}).</p><p>${
            batchSerialLabel
              ? `<strong>Batch Serial No.:</strong> ${escapeHtml(batchSerialLabel)}<br/>`
              : ""
          }<strong>Reference Code:</strong> ${params.referenceCode}<br/><strong>Participants:</strong> ${params.participantsCount}</p>${paymentHtmlBlock}<p>Please pay the ${BOOKING_ADVANCE_PERCENT}% advance to confirm your slot; the remaining ${BOOKING_BALANCE_PERCENT}% balance is payable at the pickup point.<br/>— Kaggadu Adventures</p>`,
    }),
    sendAdminSmsAlert({
      category: params.isVolunteer ? "volunteer" : "booking",
      message: smsMessage,
      metadata: {
        referenceCode: params.referenceCode,
        batchSerial: batchSerialLabel ?? undefined,
        eventTitle: params.eventTitle,
        eventDate: params.eventDate,
        name: params.fullName,
        mobile: params.mobile,
        participantsCount: params.participantsCount,
        advanceAmount: params.advanceAmount ?? undefined,
        balanceAmount: params.balanceAmount ?? undefined,
      },
    }),
    sendAdminNtfyAlert({
      title: `New ${roleLabel}: ${params.eventTitle}`,
      message: whatsappAlertText,
      priority: "high",
      tags: ["ticket", "mountain"],
      clickUrl: adminDashboardUrl,
    }),
    ...BOOKING_ALERT_NUMBERS.map((num) =>
      sendWhatsAppAdminBookingAlert({
        toPhone: `91${num}`,
        message: whatsappAlertText,
        templateParams: [
          params.eventTitle,
          batchSerialLabel
            ? `${batchSerialLabel} (${params.referenceCode})`
            : params.referenceCode,
          params.fullName,
          params.mobile,
          String(params.participantsCount),
        ],
      })
    ),
  ];

  if (process.env.ADMIN_NOTIFICATION_EMAIL) {
    tasks.push(
      sendNotificationEmail({
        to: process.env.ADMIN_NOTIFICATION_EMAIL,
        subject: `New ${roleLabel}: ${params.eventTitle} (${
          batchSerialLabel ? `${batchSerialLabel} | ` : ""
        }${params.referenceCode})`,
        text: `${
          batchSerialLabel ? `Batch Serial: ${batchSerialLabel}\n` : ""
        }Name: ${params.fullName}\nMobile: ${params.mobile}\nEmail: ${params.email}\nParticipants: ${params.participantsCount}\nRef: ${params.referenceCode}${paymentTextBlock}`,
        html: `<p><strong>New ${roleLabel}</strong></p><ul><li>Event: ${safeTitle}</li>${
          batchSerialLabel
            ? `<li>Batch Serial No.: ${escapeHtml(batchSerialLabel)}</li>`
            : ""
        }<li>Ref: ${params.referenceCode}</li><li>Name: ${safeName}</li><li>Mobile: ${escapeHtml(
          params.mobile
        )}</li><li>Email: ${escapeHtml(params.email)}</li><li>Participants: ${
          params.participantsCount
        }</li>${
          hasPaymentSplit
            ? `<li>Total: ${escapeHtml(
                formatINR(params.totalAmount)
              )} (${BOOKING_ADVANCE_PERCENT}% Advance: ${escapeHtml(
                formatINR(params.advanceAmount)
              )}, Pickup Balance: ${escapeHtml(formatINR(params.balanceAmount))})</li>`
            : ""
        }</ul>`,
      })
    );
  }

  await Promise.allSettled(tasks);
}

/** Dispatches Excel sync, admin email, and admin SMS notifications after an enquiry. */
export async function dispatchEnquiryNotifications(params: {
  kind: "enquiry" | "collaboration";
  fullName: string;
  mobile: string;
  email: string;
  subjectOrType: string;
  organisation?: string;
  message: string;
}) {
  const smsMessage = formatEnquirySmsText(params);
  const isCollab = params.kind === "collaboration";

  const tasks: Promise<unknown>[] = [
    syncContactsExcelSheet(),
    sendAdminSmsAlert({
      category: params.kind,
      message: smsMessage,
      metadata: {
        name: params.fullName,
        mobile: params.mobile,
        email: params.email,
        subject: params.subjectOrType,
        organisation: params.organisation,
      },
    }),
    sendAdminNtfyAlert({
      title: isCollab
        ? `New Collaboration: ${params.organisation || params.fullName}`
        : `New Enquiry: ${params.subjectOrType}`,
      message: smsMessage,
      priority: "default",
      tags: ["envelope"],
    }),
  ];

  if (process.env.ADMIN_NOTIFICATION_EMAIL) {
    tasks.push(
      sendNotificationEmail({
        to: process.env.ADMIN_NOTIFICATION_EMAIL,
        subject: isCollab
          ? `New Collaboration Enquiry: ${params.organisation || params.fullName}`
          : `New Website Enquiry: ${params.subjectOrType}`,
        text: isCollab
          ? `Name: ${params.fullName}\nOrganisation: ${
              params.organisation || ""
            }\nType: ${params.subjectOrType}\nMobile: ${params.mobile}\nEmail: ${
              params.email
            }\n\n${params.message}`
          : `From: ${params.fullName} (${params.mobile}, ${params.email})\n\n${params.message}`,
        html: isCollab
          ? `<p><strong>Collaboration Enquiry from ${escapeHtml(
              params.organisation || ""
            )}</strong></p><p>${escapeHtml(params.fullName)} (${escapeHtml(
              params.subjectOrType
            )})</p><p>${escapeHtml(params.message)}</p>`
          : `<p><strong>New Enquiry: ${escapeHtml(
              params.subjectOrType
            )}</strong></p><p>From: ${escapeHtml(
              params.fullName
            )} (${escapeHtml(params.mobile)}, ${escapeHtml(
              params.email
            )})</p><p>${escapeHtml(params.message)}</p>`,
      })
    );
  }

  await Promise.allSettled(tasks);
}
