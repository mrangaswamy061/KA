import { NextResponse } from "next/server";
import { getAuthenticatedStaffProfile } from "@/lib/services/admin-auth";
import {
  getSmsNotificationStatus,
  sendAdminSmsAlert,
} from "@/lib/notifications/sms";
import {
  getNtfyNotificationStatus,
  sendAdminNtfyAlert,
} from "@/lib/notifications/ntfy";

export async function POST() {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (staff.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Administrator role required." },
      { status: 403 }
    );
  }

  const smsStatus = getSmsNotificationStatus();
  const ntfyStatus = getNtfyNotificationStatus();
  if (!smsStatus.configured && !ntfyStatus.configured) {
    return NextResponse.json(
      {
        error:
          "Neither ntfy nor an SMS gateway is configured yet. Set NTFY_TOPIC (or NTFY_TOPICS) and/or FAST2SMS_API_KEY in Vercel Environment Variables.",
        smsStatus,
        ntfyStatus,
      },
      { status: 400 }
    );
  }

  const [smsResult, ntfyResult] = await Promise.all([
    smsStatus.configured
      ? sendAdminSmsAlert({
          category: "booking",
          message:
            "Kaggadu Adventures Test Alert: Booking notifications for 7760013106 & 9353772729 are active.",
          metadata: {
            name: "Admin Test",
            mobile: smsStatus.recipients[0] || "7760013106",
            subject: "Booking Alert Check",
          },
        })
      : Promise.resolve(null),
    ntfyStatus.configured
      ? sendAdminNtfyAlert({
          title: "Kaggadu Adventures - Test Booking Alert",
          message:
            "Test notification for 7760013106 & 9353772729. New booking alerts are active!",
          priority: "high",
          tags: ["white_check_mark", "bell"],
        })
      : Promise.resolve(null),
  ]);

  const anySent = Boolean(smsResult?.sent || ntfyResult?.sent);
  if (!anySent) {
    return NextResponse.json(
      {
        error:
          ntfyResult?.reason ||
          smsResult?.reason ||
          "Notification delivery failed.",
        smsResult,
        ntfyResult,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    success: true,
    smsResult,
    ntfyResult,
  });
}
