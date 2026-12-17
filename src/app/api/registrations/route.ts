import { after, NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { hasSupabaseConfigMismatch } from "@/lib/services/admin-auth";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { registrationSchema } from "@/lib/validation/schemas";
import {
  escapeHtml,
  generateReferenceCode,
  isDeadlinePassed,
} from "@/lib/utils/format";
import { sendNotificationEmail } from "@/lib/email/mailer";
import { syncContactsExcelSheet } from "@/lib/excel/contacts-sheet";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registrationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration data." },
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
      const event = db.events.find((e) => e.id === input.eventId);
      if (!event) {
        return NextResponse.json({ error: "Selected event was not found." }, { status: 404 });
      }
      if (event.status !== "published") {
        return NextResponse.json(
          { error: `Registration is currently unavailable (${event.status.replace(/_/g, " ")}).` },
          { status: 400 }
        );
      }
      if (isDeadlinePassed(event.registration_deadline)) {
        return NextResponse.json(
          { error: "The registration deadline for this event has passed." },
          { status: 400 }
        );
      }

      const activeStatuses = ["new", "contacted", "confirmed"];
      const existing = db.registrations.find(
        (r) =>
          r.event_id === input.eventId &&
          activeStatuses.includes(r.status) &&
          (r.mobile === input.mobile || r.email.toLowerCase() === normalizedEmail)
      );
      if (existing) {
        return NextResponse.json(
          {
            error: `A registration for this mobile or email already exists (Reference: ${existing.reference_code}).`,
          },
          { status: 409 }
        );
      }

      if (event.max_participants !== null) {
        const booked = db.registrations
          .filter((r) => r.event_id === input.eventId && activeStatuses.includes(r.status))
          .reduce((sum, r) => sum + (r.participants_count || 0), 0);
        if (booked + input.participantsCount > event.max_participants) {
          const remaining = Math.max(0, event.max_participants - booked);
          return NextResponse.json(
            {
              error:
                remaining === 0
                  ? "This event is currently full."
                  : `Only ${remaining} spot(s) remaining for this event.`,
            },
            { status: 400 }
          );
        }
      }

      const referenceCode = generateReferenceCode("KGD");
      const now = new Date().toISOString();
      db.registrations.unshift({
        id: newUuid(),
        reference_code: referenceCode,
        event_id: input.eventId,
        full_name: input.fullName,
        mobile: input.mobile,
        email: normalizedEmail,
        participants_count: input.participantsCount,
        emergency_contact: input.emergencyContact || null,
        message: input.message || null,
        consent_accepted: true,
        status: "new",
        internal_notes: null,
        created_at: now,
        updated_at: now,
      });
      writeLocalDb(db);
      revalidatePublicContent();

      const safeName = escapeHtml(input.fullName);
      const safeTitle = escapeHtml(event.title);
      const hasEmailProvider = Boolean(
        process.env.RESEND_API_KEY ||
          (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
      );

      after(async () => {
        await syncContactsExcelSheet();
        await sendNotificationEmail({
          to: normalizedEmail,
          subject: `Registration Received: ${event.title} (${referenceCode})`,
          text: `Hello ${input.fullName},\n\nWe have received your registration for ${event.title} (${event.start_date}).\nReference Code: ${referenceCode}\nParticipants: ${input.participantsCount}\n\nThank you,\nKaggadu Adventures`,
          html: `<p>Hello ${safeName},</p><p>We have received your registration for <strong>${safeTitle}</strong> (${escapeHtml(event.start_date)}).</p><p><strong>Reference Code:</strong> ${referenceCode}<br/><strong>Participants:</strong> ${input.participantsCount}</p><p>Our team will connect with you shortly.<br/>— Kaggadu Adventures</p>`,
        });
        if (process.env.ADMIN_NOTIFICATION_EMAIL) {
          await sendNotificationEmail({
            to: process.env.ADMIN_NOTIFICATION_EMAIL,
            subject: `New Event Registration: ${event.title} (${referenceCode})`,
            text: `Name: ${input.fullName}\nMobile: ${input.mobile}\nEmail: ${normalizedEmail}\nParticipants: ${input.participantsCount}\nRef: ${referenceCode}`,
            html: `<p><strong>New Registration</strong></p><ul><li>Event: ${safeTitle}</li><li>Ref: ${referenceCode}</li><li>Name: ${safeName}</li><li>Mobile: ${escapeHtml(input.mobile)}</li><li>Email: ${escapeHtml(normalizedEmail)}</li><li>Participants: ${input.participantsCount}</li></ul>`,
          });
        }
      });

      return NextResponse.json(
        { success: true, referenceCode, emailSent: hasEmailProvider },
        { status: 201 }
      );
    }

    // Supabase mode
    const { data: event, error: eventErr } = await supabase
      .from("events")
      .select("id, title, start_date, status, max_participants, registration_deadline")
      .eq("id", input.eventId)
      .maybeSingle();

    if (eventErr || !event) {
      return NextResponse.json({ error: "Selected event was not found." }, { status: 404 });
    }

    if (event.status !== "published") {
      return NextResponse.json(
        { error: `Registration is currently unavailable (${event.status.replace(/_/g, " ")}).` },
        { status: 400 }
      );
    }

    if (isDeadlinePassed(event.registration_deadline)) {
      return NextResponse.json(
        { error: "The registration deadline for this event has passed." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("registrations")
      .select("id, reference_code")
      .eq("event_id", input.eventId)
      .in("status", ["new", "contacted", "confirmed"])
      .or(
        `mobile.eq."${input.mobile.replace(/"/g, "")}",email.eq."${normalizedEmail.replace(/"/g, "")}"`
      )
      .limit(1)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        {
          error: `A registration for this mobile or email already exists (Reference: ${existing.reference_code}).`,
        },
        { status: 409 }
      );
    }

    if (event.max_participants !== null) {
      const { data: activeRegs } = await supabase
        .from("registrations")
        .select("participants_count")
        .eq("event_id", input.eventId)
        .in("status", ["new", "contacted", "confirmed"]);

      const booked = (activeRegs || []).reduce(
        (sum, row) => sum + (row.participants_count || 0),
        0
      );

      if (booked + input.participantsCount > event.max_participants) {
        const remaining = Math.max(0, event.max_participants - booked);
        return NextResponse.json(
          {
            error:
              remaining === 0
                ? "This event is currently full."
                : `Only ${remaining} spot(s) remaining for this event.`,
          },
          { status: 400 }
        );
      }
    }

    const referenceCode = generateReferenceCode("KGD");
    const { error: insertErr } = await supabase.from("registrations").insert({
      reference_code: referenceCode,
      event_id: input.eventId,
      full_name: input.fullName,
      mobile: input.mobile,
      email: normalizedEmail,
      participants_count: input.participantsCount,
      emergency_contact: input.emergencyContact || null,
      message: input.message || null,
      consent_accepted: true,
      status: "new",
    });

    if (insertErr) {
      return NextResponse.json(
        { error: "Failed to save registration. Please try again." },
        { status: 500 }
      );
    }

    revalidatePublicContent();

    const safeName = escapeHtml(input.fullName);
    const safeTitle = escapeHtml(event.title);
    const hasEmailProvider = Boolean(
      process.env.RESEND_API_KEY ||
        (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
    );

    after(async () => {
      await syncContactsExcelSheet();
      await sendNotificationEmail({
        to: normalizedEmail,
        subject: `Registration Received: ${event.title} (${referenceCode})`,
        text: `Hello ${input.fullName},\n\nWe have received your registration for ${event.title} (${event.start_date}).\nReference Code: ${referenceCode}\nParticipants: ${input.participantsCount}\n\nThank you,\nKaggadu Adventures`,
        html: `<p>Hello ${safeName},</p><p>We have received your registration for <strong>${safeTitle}</strong> (${escapeHtml(event.start_date)}).</p><p><strong>Reference Code:</strong> ${referenceCode}<br/><strong>Participants:</strong> ${input.participantsCount}</p><p>Our team will connect with you shortly.<br/>— Kaggadu Adventures</p>`,
      });
      if (process.env.ADMIN_NOTIFICATION_EMAIL) {
        await sendNotificationEmail({
          to: process.env.ADMIN_NOTIFICATION_EMAIL,
          subject: `New Event Registration: ${event.title} (${referenceCode})`,
          text: `Name: ${input.fullName}\nMobile: ${input.mobile}\nEmail: ${normalizedEmail}\nParticipants: ${input.participantsCount}\nRef: ${referenceCode}`,
          html: `<p><strong>New Registration</strong></p><ul><li>Event: ${safeTitle}</li><li>Ref: ${referenceCode}</li><li>Name: ${safeName}</li><li>Mobile: ${escapeHtml(input.mobile)}</li><li>Email: ${escapeHtml(normalizedEmail)}</li><li>Participants: ${input.participantsCount}</li></ul>`,
        });
      }
    });

    return NextResponse.json(
      { success: true, referenceCode, emailSent: hasEmailProvider },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
