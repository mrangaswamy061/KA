import { after, NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { executeWithOptionalColumnFallback } from "@/lib/supabase/schema-fallback";
import { hasSupabaseConfigMismatch } from "@/lib/services/admin-auth";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { volunteerRegistrationSchema } from "@/lib/validation/schemas";
import {
  generateReferenceCode,
  isDeadlinePassed,
} from "@/lib/utils/format";
import { dispatchBookingNotifications } from "@/lib/notifications/admin-alerts";
import { getSmsNotificationStatus } from "@/lib/notifications/sms";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = volunteerRegistrationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid volunteer registration." },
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
      const event = db.events.find(
        (e) => e.id === input.eventId && e.category === "volunteer"
      );
      if (!event) {
        return NextResponse.json(
          { error: "Selected volunteer event was not found." },
          { status: 404 }
        );
      }
      if (event.status !== "published") {
        return NextResponse.json(
          { error: "Registration for this volunteer drive is closed." },
          { status: 400 }
        );
      }
      if (isDeadlinePassed(event.registration_deadline)) {
        return NextResponse.json(
          { error: "The registration deadline for this volunteer drive has passed." },
          { status: 400 }
        );
      }

      const activeStatuses = ["new", "contacted", "confirmed"];
      const existing = db.volunteer_registrations.find(
        (r) =>
          r.event_id === input.eventId &&
          activeStatuses.includes(r.status) &&
          (r.mobile === input.mobile || r.email.toLowerCase() === normalizedEmail)
      );
      if (existing) {
        return NextResponse.json(
          {
            error: `You are already registered for this volunteer drive (Reference: ${existing.reference_code}).`,
          },
          { status: 409 }
        );
      }

      if (event.max_participants !== null) {
        const booked = db.volunteer_registrations
          .filter((r) => r.event_id === input.eventId && activeStatuses.includes(r.status))
          .reduce((sum, r) => sum + (r.participants_count || 0), 0);
        if (booked + input.participantsCount > event.max_participants) {
          const remaining = Math.max(0, event.max_participants - booked);
          return NextResponse.json(
            {
              error:
                remaining === 0
                  ? "This volunteer drive is currently full."
                  : `Only ${remaining} spot(s) remaining for this volunteer drive.`,
            },
            { status: 400 }
          );
        }
      }

      const eventVolRegs = db.volunteer_registrations.filter(
        (r) => r.event_id === input.eventId
      );
      const maxStoredSerial = eventVolRegs.reduce(
        (max, r) =>
          typeof r.batch_serial_number === "number" && r.batch_serial_number > max
            ? r.batch_serial_number
            : max,
        0
      );
      const batchSerialNumber = Math.max(eventVolRegs.length, maxStoredSerial) + 1;
      const referenceCode = generateReferenceCode("KGDV");
      const now = new Date().toISOString();
      db.volunteer_registrations.unshift({
        id: newUuid(),
        reference_code: referenceCode,
        batch_serial_number: batchSerialNumber,
        event_id: input.eventId,
        full_name: input.fullName,
        mobile: input.mobile,
        email: normalizedEmail,
        participants_count: input.participantsCount,
        message: input.message || null,
        consent_accepted: true,
        status: "new",
        internal_notes: null,
        created_at: now,
        updated_at: now,
      });
      writeLocalDb(db);
      revalidatePublicContent();

      const hasEmailProvider = Boolean(
        process.env.RESEND_API_KEY ||
          (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
      );
      const hasSmsProvider = getSmsNotificationStatus().configured;

      after(async () => {
        await dispatchBookingNotifications({
          referenceCode,
          batchSerialNumber,
          eventTitle: event.title,
          eventDate: event.start_date,
          fullName: input.fullName,
          mobile: input.mobile,
          email: normalizedEmail,
          participantsCount: input.participantsCount,
          isVolunteer: true,
        });
      });

      return NextResponse.json(
        {
          success: true,
          referenceCode,
          batchSerialNumber,
          emailSent: hasEmailProvider,
          smsConfigured: hasSmsProvider,
        },
        { status: 201 }
      );
    }

    const { data: event, error: eventErr } = await supabase
      .from("events")
      .select("id, title, start_date, status, category, max_participants, registration_deadline")
      .eq("id", input.eventId)
      .maybeSingle();

    if (eventErr || !event || event.category !== "volunteer") {
      return NextResponse.json(
        { error: "Selected volunteer event was not found." },
        { status: 404 }
      );
    }

    if (event.status !== "published") {
      return NextResponse.json(
        { error: "Registration for this volunteer drive is closed." },
        { status: 400 }
      );
    }

    if (isDeadlinePassed(event.registration_deadline)) {
      return NextResponse.json(
        { error: "The registration deadline for this volunteer drive has passed." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("volunteer_registrations")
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
          error: `You are already registered for this volunteer drive (Reference: ${existing.reference_code}).`,
        },
        { status: 409 }
      );
    }

    if (event.max_participants !== null) {
      const { data: activeRegs } = await supabase
        .from("volunteer_registrations")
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
                ? "This volunteer drive is currently full."
                : `Only ${remaining} spot(s) remaining for this volunteer drive.`,
          },
          { status: 400 }
        );
      }
    }

    const { data: existingEventRows } = await supabase
      .from("volunteer_registrations")
      .select("id")
      .eq("event_id", input.eventId);

    let maxStoredSerial = 0;
    const { data: maxSerialRow } = await supabase
      .from("volunteer_registrations")
      .select("batch_serial_number")
      .eq("event_id", input.eventId)
      .not("batch_serial_number", "is", null)
      .order("batch_serial_number", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (
      maxSerialRow &&
      typeof maxSerialRow.batch_serial_number === "number"
    ) {
      maxStoredSerial = maxSerialRow.batch_serial_number;
    }

    const batchSerialNumber =
      Math.max((existingEventRows || []).length, maxStoredSerial) + 1;
    const referenceCode = generateReferenceCode("KGDV");
    const insertPayload = {
      reference_code: referenceCode,
      batch_serial_number: batchSerialNumber,
      event_id: input.eventId,
      full_name: input.fullName,
      mobile: input.mobile,
      email: normalizedEmail,
      participants_count: input.participantsCount,
      message: input.message || null,
      consent_accepted: true,
      status: "new",
    };

    const { error: insertErr } = await executeWithOptionalColumnFallback(
      insertPayload,
      async (safePayload) => {
        const res = await supabase
          .from("volunteer_registrations")
          .insert(safePayload);
        return { data: null, error: res.error };
      }
    );

    if (insertErr) {
      return NextResponse.json(
        { error: "Failed to save volunteer registration." },
        { status: 500 }
      );
    }

    revalidatePublicContent();

    const hasEmailProvider = Boolean(
      process.env.RESEND_API_KEY ||
        (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
    );
    const hasSmsProvider = getSmsNotificationStatus().configured;

    after(async () => {
      await dispatchBookingNotifications({
        referenceCode,
        batchSerialNumber,
        eventTitle: event.title,
        eventDate: event.start_date,
        fullName: input.fullName,
        mobile: input.mobile,
        email: normalizedEmail,
        participantsCount: input.participantsCount,
        isVolunteer: true,
      });
    });

    return NextResponse.json(
      {
        success: true,
        referenceCode,
        batchSerialNumber,
        emailSent: hasEmailProvider,
        smsConfigured: hasSmsProvider,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
