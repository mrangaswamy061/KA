import { after, NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { executeWithOptionalColumnFallback } from "@/lib/supabase/schema-fallback";
import { hasSupabaseConfigMismatch } from "@/lib/services/admin-auth";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { registrationSchema } from "@/lib/validation/schemas";
import {
  calculateBookingPaymentSplit,
  generateReferenceCode,
  isDeadlinePassed,
} from "@/lib/utils/format";
import { dispatchBookingNotifications } from "@/lib/notifications/admin-alerts";
import { getSmsNotificationStatus } from "@/lib/notifications/sms";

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

      const eventRegistrations = db.registrations.filter(
        (r) => r.event_id === input.eventId
      );
      const maxStoredSerial = eventRegistrations.reduce(
        (max, r) =>
          typeof r.batch_serial_number === "number" && r.batch_serial_number > max
            ? r.batch_serial_number
            : max,
        0
      );
      const batchSerialNumber =
        Math.max(eventRegistrations.length, maxStoredSerial) + 1;
      const referenceCode = generateReferenceCode("KGD");
      const now = new Date().toISOString();
      db.registrations.unshift({
        id: newUuid(),
        reference_code: referenceCode,
        batch_serial_number: batchSerialNumber,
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

      const hasEmailProvider = Boolean(
        process.env.RESEND_API_KEY ||
          (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
      );
      const hasSmsProvider = getSmsNotificationStatus().configured;

      const paymentSplit = calculateBookingPaymentSplit(
        event.price,
        input.participantsCount
      );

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
          totalAmount: paymentSplit?.totalAmount ?? null,
          advanceAmount: paymentSplit?.advanceAmount ?? null,
          balanceAmount: paymentSplit?.balanceAmount ?? null,
        });
      });

      return NextResponse.json(
        {
          success: true,
          referenceCode,
          batchSerialNumber,
          payment: paymentSplit,
          emailSent: hasEmailProvider,
          smsConfigured: hasSmsProvider,
        },
        { status: 201 }
      );
    }

    // Supabase mode
    const { data: event, error: eventErr } = await supabase
      .from("events")
      .select("id, title, start_date, price, status, max_participants, registration_deadline")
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

    const { data: existingEventRows } = await supabase
      .from("registrations")
      .select("id")
      .eq("event_id", input.eventId);

    let maxStoredSerial = 0;
    const { data: maxSerialRow } = await supabase
      .from("registrations")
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
    const referenceCode = generateReferenceCode("KGD");
    const insertPayload = {
      reference_code: referenceCode,
      batch_serial_number: batchSerialNumber,
      event_id: input.eventId,
      full_name: input.fullName,
      mobile: input.mobile,
      email: normalizedEmail,
      participants_count: input.participantsCount,
      emergency_contact: input.emergencyContact || null,
      message: input.message || null,
      consent_accepted: true,
      status: "new",
    };

    const { error: insertErr } = await executeWithOptionalColumnFallback(
      insertPayload,
      async (safePayload) => {
        const res = await supabase.from("registrations").insert(safePayload);
        return { data: null, error: res.error };
      }
    );

    if (insertErr) {
      return NextResponse.json(
        { error: "Failed to save registration. Please try again." },
        { status: 500 }
      );
    }

    revalidatePublicContent();

    const hasEmailProvider = Boolean(
      process.env.RESEND_API_KEY ||
        (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
    );
    const hasSmsProvider = getSmsNotificationStatus().configured;

    const paymentSplit = calculateBookingPaymentSplit(
      event.price,
      input.participantsCount
    );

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
        totalAmount: paymentSplit?.totalAmount ?? null,
        advanceAmount: paymentSplit?.advanceAmount ?? null,
        balanceAmount: paymentSplit?.balanceAmount ?? null,
      });
    });

    return NextResponse.json(
      {
        success: true,
        referenceCode,
        batchSerialNumber,
        payment: paymentSplit,
        emailSent: hasEmailProvider,
        smsConfigured: hasSmsProvider,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
