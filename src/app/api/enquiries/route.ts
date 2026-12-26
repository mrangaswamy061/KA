import { after, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { hasSupabaseConfigMismatch } from "@/lib/services/admin-auth";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { contactEnquirySchema } from "@/lib/validation/schemas";
import { dispatchEnquiryNotifications } from "@/lib/notifications/admin-alerts";
import { getSmsNotificationStatus } from "@/lib/notifications/sms";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactEnquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry form." },
        { status: 400 }
      );
    }

    if (hasSupabaseConfigMismatch()) {
      return NextResponse.json(
        { error: "Server database configuration is incomplete." },
        { status: 503 }
      );
    }

    const input = parsed.data;
    const normalizedEmail = input.email.toLowerCase();
    const supabase = createAdminSupabaseClient();

    if (!supabase) {
      const db = readLocalDb();
      const now = new Date().toISOString();
      db.enquiries.unshift({
        id: newUuid(),
        full_name: input.fullName,
        email: normalizedEmail,
        mobile: input.mobile,
        subject: input.subject,
        message: input.message,
        status: "new",
        internal_notes: null,
        created_at: now,
        updated_at: now,
      });
      writeLocalDb(db);

      const hasSmsProvider = getSmsNotificationStatus().configured;
      after(async () => {
        await dispatchEnquiryNotifications({
          kind: "enquiry",
          fullName: input.fullName,
          mobile: input.mobile,
          email: normalizedEmail,
          subjectOrType: input.subject,
          message: input.message,
        });
      });

      return NextResponse.json(
        { success: true, smsConfigured: hasSmsProvider },
        { status: 201 }
      );
    }

    const { error: insertErr } = await supabase.from("enquiries").insert({
      full_name: input.fullName,
      email: normalizedEmail,
      mobile: input.mobile,
      subject: input.subject,
      message: input.message,
      status: "new",
    });

    if (insertErr) {
      return NextResponse.json(
        { error: "Failed to save enquiry. Please try again." },
        { status: 500 }
      );
    }

    const hasSmsProvider = getSmsNotificationStatus().configured;
    after(async () => {
      await dispatchEnquiryNotifications({
        kind: "enquiry",
        fullName: input.fullName,
        mobile: input.mobile,
        email: normalizedEmail,
        subjectOrType: input.subject,
        message: input.message,
      });
    });

    return NextResponse.json(
      { success: true, smsConfigured: hasSmsProvider },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
