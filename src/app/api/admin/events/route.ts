import { NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import {
  getAuthenticatedStaffProfile,
  hasSupabaseConfigMismatch,
} from "@/lib/services/admin-auth";
import { attachEventBookingCounts } from "@/lib/services/event-enrichment";
import { syncConductedEventsToDraft } from "@/lib/events/auto-archive";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  executeWithOptionalColumnFallback,
  isOptionalColumnKnownMissing,
} from "@/lib/supabase/schema-fallback";
import {
  encodeHighlightsWithInstagramFallback,
  normalizeEventRecord,
  normalizeInstagramHighlightsUrl,
  splitHighlightsAndInstagramUrl,
} from "@/lib/events/instagram-highlights";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import {
  normalizeOptionalDeadline,
  normalizeOptionalTime,
  parseOptionalNumber,
  safeSlug,
} from "@/lib/utils/format";
import type { EventCategory, EventRecord, EventStatus } from "@/types/database";

const EVENT_REVALIDATE_PATHS = ["/", "/events", "/treks", "/trips", "/camping", "/kids", "/volunteers", "/sitemap.xml"];

function isUniqueViolation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "23505" || /duplicate key|unique constraint/i.test(error.message || "");
}

const DIRECT_STRING_FIELDS = [
  "category",
  "title",
  "slug",
  "short_description",
  "description",
  "location",
  "start_date",
  "status",
] as const;

const NULLABLE_FIELDS = [
  "adventure_id",
  "map_url",
  "end_date",
  "start_time",
  "end_time",
  "registration_deadline",
  "registration_instructions",
  "cover_image_url",
  "cover_image_alt",
  "difficulty",
  "duration",
  "fitness_requirements",
] as const;

const ARRAY_FIELDS = ["itinerary", "inclusions", "exclusions"] as const;

export async function GET() {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  await syncConductedEventsToDraft({ revalidate: true });

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const items = await attachEventBookingCounts(
      readLocalDb()
        .events.map(normalizeEventRecord)
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
    );
    return NextResponse.json({ items });
  }

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("start_date", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const items = await attachEventBookingCounts(
    ((data as EventRecord[]) || []).map(normalizeEventRecord)
  );
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const title = String(body.title || "").trim();
  const startDate = String(body.start_date || "").trim();
  if (!title || !startDate) {
    return NextResponse.json(
      { error: "Title and start date are required." },
      { status: 400 }
    );
  }

  const baseSlug = safeSlug(body.slug, `${title}-${startDate}`);
  const price = parseOptionalNumber(body.price);
  const maxParticipants = parseOptionalNumber(body.max_participants);
  const latitude = parseOptionalNumber(body.latitude);
  const longitude = parseOptionalNumber(body.longitude);

  const parsedStartTime = normalizeOptionalTime(body.start_time);
  if (!parsedStartTime.ok) {
    return NextResponse.json({ error: parsedStartTime.error }, { status: 400 });
  }
  const parsedEndTime = normalizeOptionalTime(body.end_time);
  if (!parsedEndTime.ok) {
    return NextResponse.json({ error: parsedEndTime.error }, { status: 400 });
  }
  const normalizedDeadline = normalizeOptionalDeadline(body.registration_deadline);

  const parsedIg = normalizeInstagramHighlightsUrl(body.instagram_highlights_url);
  if (!parsedIg.ok) {
    return NextResponse.json({ error: parsedIg.error }, { status: 400 });
  }
  if (parsedIg.value && staff.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Only administrators can add Instagram Highlights links." },
      { status: 403 }
    );
  }
  const { highlights: cleanHighlights } = splitHighlightsAndInstagramUrl(body.highlights);

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const now = new Date().toISOString();
    const item: EventRecord = {
      id: newUuid(),
      adventure_id: (body.adventure_id as string) || null,
      category: (body.category as EventCategory) || "trek",
      title,
      slug: db.events.some((e) => e.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36)}`
        : baseSlug,
      short_description: String(body.short_description || ""),
      description: String(body.description || ""),
      location: String(body.location || ""),
      map_url: (body.map_url as string) || null,
      latitude,
      longitude,
      start_date: startDate,
      end_date: (body.end_date as string) || null,
      start_time: parsedStartTime.value,
      end_time: parsedEndTime.value,
      price,
      max_participants: maxParticipants,
      registration_deadline: normalizedDeadline,
      status: (body.status as EventStatus) || "draft",
      registration_instructions: (body.registration_instructions as string) || null,
      cover_image_url: (body.cover_image_url as string) || null,
      cover_image_alt: (body.cover_image_alt as string) || null,
      difficulty: (body.difficulty as string) || null,
      duration: (body.duration as string) || null,
      fitness_requirements: (body.fitness_requirements as string) || null,
      highlights: cleanHighlights,
      instagram_highlights_url: parsedIg.value,
      itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
      inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
      created_at: now,
      updated_at: now,
    };
    db.events.push(item);
    writeLocalDb(db);
    revalidatePublicContent();
    return NextResponse.json({ item: normalizeEventRecord(item) }, { status: 201 });
  }

  const knownMissingIg = isOptionalColumnKnownMissing("events", "instagram_highlights_url");
  const insertHighlights =
    knownMissingIg && parsedIg.value
      ? encodeHighlightsWithInstagramFallback(cleanHighlights, parsedIg.value)
      : cleanHighlights;

  const insertPayload: Record<string, unknown> = {
    adventure_id: body.adventure_id || null,
    category: body.category || "trek",
    title,
    slug: baseSlug,
    short_description: body.short_description || "",
    description: body.description || "",
    location: body.location || "",
    map_url: body.map_url || null,
    latitude,
    longitude,
    start_date: startDate,
    end_date: body.end_date || null,
    start_time: parsedStartTime.value,
    end_time: parsedEndTime.value,
    price,
    max_participants: maxParticipants,
    registration_deadline: normalizedDeadline,
    status: body.status || "draft",
    registration_instructions: body.registration_instructions || null,
    cover_image_url: body.cover_image_url || null,
    cover_image_alt: body.cover_image_alt || null,
    difficulty: body.difficulty || null,
    duration: body.duration || null,
    fitness_requirements: body.fitness_requirements || null,
    highlights: insertHighlights,
    instagram_highlights_url: parsedIg.value,
    itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
    inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
    exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
  };

  let { data, error, omittedColumns } = await executeWithOptionalColumnFallback(
    insertPayload,
    async (safePayload) =>
      supabase.from("events").insert(safePayload).select("*").single(),
    "events"
  );

  if (isUniqueViolation(error)) {
    ({ data, error, omittedColumns } = await executeWithOptionalColumnFallback(
      { ...insertPayload, slug: `${baseSlug}-${Date.now().toString(36)}` },
      async (safePayload) =>
        supabase.from("events").insert(safePayload).select("*").single(),
      "events"
    ));
  }

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Insert failed." }, { status: 400 });
  }

  let finalRow = data as EventRecord;
  let warning: string | undefined;
  if (
    !knownMissingIg &&
    omittedColumns.includes("instagram_highlights_url") &&
    parsedIg.value
  ) {
    if (!omittedColumns.includes("highlights")) {
      const { data: fallbackRow } = await supabase
        .from("events")
        .update({
          highlights: encodeHighlightsWithInstagramFallback(cleanHighlights, parsedIg.value),
        })
        .eq("id", finalRow.id)
        .select("*")
        .single();
      if (fallbackRow) finalRow = fallbackRow as EventRecord;
    } else {
      warning =
        "Event saved, but standalone event Instagram Highlights links require Supabase migration 005 (or link the event to an Adventure under Treks, Trips & Kids).";
    }
  }

  revalidatePublicContent(EVENT_REVALIDATE_PATHS);
  return NextResponse.json(
    { item: normalizeEventRecord(finalRow), omittedColumns, warning },
    { status: 201 }
  );
}

export async function PATCH(request: Request) {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!body.id) return NextResponse.json({ error: "Event ID is required." }, { status: 400 });

  const updates: Record<string, unknown> = {};
  for (const key of DIRECT_STRING_FIELDS) {
    if (key in body) updates[key] = String(body[key] ?? "");
  }
  if ("title" in updates) {
    const trimmedTitle = String(updates.title).trim();
    if (!trimmedTitle) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    updates.title = trimmedTitle;
  }
  if ("start_date" in updates) {
    const trimmedStartDate = String(updates.start_date).trim();
    if (!trimmedStartDate) {
      return NextResponse.json({ error: "Start date is required." }, { status: 400 });
    }
    updates.start_date = trimmedStartDate;
  }
  for (const key of NULLABLE_FIELDS) {
    if (key in body) updates[key] = body[key] === "" ? null : body[key];
  }
  for (const key of ARRAY_FIELDS) {
    if (key in body && Array.isArray(body[key])) updates[key] = body[key];
  }
  if ("start_time" in updates) {
    const parsedTime = normalizeOptionalTime(updates.start_time);
    if (!parsedTime.ok) {
      return NextResponse.json({ error: parsedTime.error }, { status: 400 });
    }
    updates.start_time = parsedTime.value;
  }
  if ("end_time" in updates) {
    const parsedTime = normalizeOptionalTime(updates.end_time);
    if (!parsedTime.ok) {
      return NextResponse.json({ error: parsedTime.error }, { status: 400 });
    }
    updates.end_time = parsedTime.value;
  }
  if ("registration_deadline" in updates) {
    updates.registration_deadline = normalizeOptionalDeadline(
      updates.registration_deadline
    );
  }
  for (const numKey of ["price", "max_participants", "latitude", "longitude"] as const) {
    if (numKey in body) {
      updates[numKey] = parseOptionalNumber(body[numKey]);
    }
  }
  if ("slug" in updates) {
    updates.slug = safeSlug(updates.slug, String(updates.title || "event"));
  }

  const hasIgField = "instagram_highlights_url" in body;
  const parsedIg = hasIgField
    ? normalizeInstagramHighlightsUrl(body.instagram_highlights_url)
    : ({ ok: true, value: null } as const);
  if (!parsedIg.ok) {
    return NextResponse.json({ error: parsedIg.error }, { status: 400 });
  }
  const needsHighlightMerge = hasIgField || ("highlights" in body && Array.isArray(body.highlights));

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const idx = db.events.findIndex((e) => e.id === body.id);
    if (idx === -1) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const existingNormalized = normalizeEventRecord(db.events[idx]);
    if (
      hasIgField &&
      staff.role !== "admin" &&
      parsedIg.value !== (existingNormalized.instagram_highlights_url ?? null)
    ) {
      return NextResponse.json(
        { error: "Forbidden: Only administrators can update Instagram Highlights links." },
        { status: 403 }
      );
    }
    if (
      typeof updates.slug === "string" &&
      db.events.some((e) => e.id !== body.id && e.slug === updates.slug)
    ) {
      return NextResponse.json(
        { error: "Another event already uses that URL slug." },
        { status: 409 }
      );
    }
    const nextHighlights =
      "highlights" in body && Array.isArray(body.highlights)
        ? splitHighlightsAndInstagramUrl(body.highlights).highlights
        : (existingNormalized.highlights || []);
    const nextIgUrl = hasIgField
      ? parsedIg.value
      : (existingNormalized.instagram_highlights_url ?? null);

    db.events[idx] = {
      ...db.events[idx],
      ...updates,
      highlights: nextHighlights,
      instagram_highlights_url: nextIgUrl,
      updated_at: new Date().toISOString(),
    };
    writeLocalDb(db);
    revalidatePublicContent();
    return NextResponse.json({ item: normalizeEventRecord(db.events[idx]) });
  }

  const hasHighlightsField = "highlights" in body && Array.isArray(body.highlights);
  const knownMissingIg = isOptionalColumnKnownMissing("events", "instagram_highlights_url");
  let targetCleanHighlights: string[] | null = null;
  let targetIgUrl: string | null = null;

  const mustReadExisting =
    needsHighlightMerge &&
    (staff.role !== "admin" || !hasHighlightsField || (knownMissingIg && !hasIgField));

  if (mustReadExisting) {
    const { data: existingRow, error: existingErr } = await supabase
      .from("events")
      .select("*")
      .eq("id", body.id)
      .maybeSingle();
    if (existingErr || !existingRow) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const existingNormalized = normalizeEventRecord(existingRow as EventRecord);
    if (
      hasIgField &&
      staff.role !== "admin" &&
      parsedIg.value !== (existingNormalized.instagram_highlights_url ?? null)
    ) {
      return NextResponse.json(
        { error: "Forbidden: Only administrators can update Instagram Highlights links." },
        { status: 403 }
      );
    }
    targetCleanHighlights = hasHighlightsField
      ? splitHighlightsAndInstagramUrl(body.highlights).highlights
      : (existingNormalized.highlights || []);
    targetIgUrl = hasIgField
      ? parsedIg.value
      : (existingNormalized.instagram_highlights_url ?? null);
  } else if (needsHighlightMerge) {
    targetCleanHighlights = splitHighlightsAndInstagramUrl(body.highlights).highlights;
    targetIgUrl = parsedIg.value;
  }

  if (targetCleanHighlights !== null) {
    updates.highlights =
      knownMissingIg && hasIgField
        ? encodeHighlightsWithInstagramFallback(targetCleanHighlights, targetIgUrl)
        : targetCleanHighlights;
  }
  if (hasIgField) {
    updates.instagram_highlights_url = targetIgUrl;
  }

  const { data, error, omittedColumns } = await executeWithOptionalColumnFallback(
    updates,
    async (safeUpdates) =>
      supabase
        .from("events")
        .update(safeUpdates)
        .eq("id", body.id)
        .select("*")
        .single(),
    "events"
  );

  if (error || !data) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "Another event already uses that URL slug." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error?.message || "Update failed." }, { status: 400 });
  }

  let finalRow = data as EventRecord;
  let warning: string | undefined;
  if (
    !knownMissingIg &&
    needsHighlightMerge &&
    targetCleanHighlights !== null &&
    (omittedColumns.includes("instagram_highlights_url") ||
      !("instagram_highlights_url" in finalRow))
  ) {
    if (!omittedColumns.includes("highlights") && "highlights" in finalRow) {
      const { data: fallbackRow } = await supabase
        .from("events")
        .update({
          highlights: encodeHighlightsWithInstagramFallback(targetCleanHighlights, targetIgUrl),
        })
        .eq("id", finalRow.id)
        .select("*")
        .single();
      if (fallbackRow) finalRow = fallbackRow as EventRecord;
    } else if (targetIgUrl) {
      warning =
        "Event saved, but standalone event Instagram Highlights links require Supabase migration 005 (or link this event to an Adventure under Treks, Trips & Kids).";
    }
  }

  revalidatePublicContent(EVENT_REVALIDATE_PATHS);
  return NextResponse.json({
    item: normalizeEventRecord(finalRow),
    omittedColumns,
    warning,
  });
}

export async function DELETE(request: Request) {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID is required." }, { status: 400 });

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const hasLinkedRegs =
      db.registrations.some((r) => r.event_id === id) ||
      db.volunteer_registrations.some((r) => r.event_id === id);
    if (hasLinkedRegs) {
      return NextResponse.json(
        { error: "Cannot delete event with existing registrations." },
        { status: 409 }
      );
    }
    db.events = db.events.filter((e) => e.id !== id);
    writeLocalDb(db);
    revalidatePublicContent();
    return NextResponse.json({ success: true });
  }

  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      return NextResponse.json(
        { error: "Cannot delete event with existing registrations." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  revalidatePublicContent(EVENT_REVALIDATE_PATHS);
  return NextResponse.json({ success: true });
}
