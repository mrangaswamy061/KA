import { after, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { hasSupabaseConfigMismatch } from "@/lib/services/admin-auth";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { collaborationEnquirySchema } from "@/lib/validation/schemas";
import { dispatchEnquiryNotifications } from "@/lib/notifications/admin-alerts";
import { getSmsNotificationStatus } from "@/lib/notifications/sms";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = collaborationEnquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid collaboration enquiry." },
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
      db.collaboration_enquiries.unshift({
        id: newUuid(),
        name: input.name,
        organisation: input.organisation,
        email: normalizedEmail,
        mobile: input.mobile,
        collaboration_type: input.collaborationType,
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
          kind: "collaboration",
          fullName: input.name,
          mobile: input.mobile,
          email: normalizedEmail,
          subjectOrType: input.collaborationType,
          organisation: input.organisation,
          message: input.message,
        });
      });

      return NextResponse.json(
        { success: true, smsConfigured: hasSmsProvider },
        { status: 201 }
      );
    }

    const { error: insertErr } = await supabase.from("collaboration_enquiries").insert({
      name: input.name,
      organisation: input.organisation,
      email: normalizedEmail,
      mobile: input.mobile,
      collaboration_type: input.collaborationType,
      message: input.message,
      status: "new",
    });

    if (insertErr) {
      return NextResponse.json(
        { error: "Failed to save collaboration enquiry." },
        { status: 500 }
      );
    }

    const hasSmsProvider = getSmsNotificationStatus().configured;
    after(async () => {
      await dispatchEnquiryNotifications({
        kind: "collaboration",
        fullName: input.name,
        mobile: input.mobile,
        email: normalizedEmail,
        subjectOrType: input.collaborationType,
        organisation: input.organisation,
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
