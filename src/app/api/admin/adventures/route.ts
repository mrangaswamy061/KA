import { NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import {
  getAuthenticatedStaffProfile,
  hasSupabaseConfigMismatch,
} from "@/lib/services/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  executeWithOptionalColumnFallback,
  isOptionalColumnKnownMissing,
} from "@/lib/supabase/schema-fallback";
import {
  encodeHighlightsWithInstagramFallback,
  normalizeAdventureRecord,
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
import type {
  Adventure,
  AdventureCategory,
  EventRecord,
  EventStatus,
} from "@/types/database";

const PATCH_STRING_FIELDS = [
  "category",
  "title",
  "slug",
  "short_description",
  "description",
  "location",
] as const;

const PATCH_NULLABLE_STRING_FIELDS = [
  "difficulty",
  "distance",
  "duration",
  "elevation",
  "age_requirement",
  "fitness_requirements",
  "safety_guidelines",
  "facilities",
  "accommodation_info",
  "travel_arrangements",
  "supervision_info",
  "cover_image_url",
  "cover_image_alt",
] as const;

const PATCH_ARRAY_FIELDS = ["itinerary", "inclusions", "exclusions"] as const;

function isUniqueViolation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "23505" || /duplicate key|unique constraint/i.test(error.message || "");
}

function getAdventureRevalidatePaths(category: string, hasEvent: boolean): string[] {
  const categoryPath =
    category === "trip"
      ? "/trips"
      : category === "camping"
      ? "/camping"
      : category === "kids"
      ? "/kids"
      : "/treks";
  return hasEvent
    ? ["/", categoryPath, "/events", "/sitemap.xml"]
    : [categoryPath, "/events", "/sitemap.xml"];
}

export async function GET() {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      items: readLocalDb().adventures.map(normalizeAdventureRecord),
    });
  }

  const { data, error } = await supabase
    .from("adventures")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    items: ((data as Adventure[]) || []).map(normalizeAdventureRecord),
  });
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
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const category: AdventureCategory =
    body.category === "trip" || body.category === "camping" || body.category === "kids"
      ? body.category
      : "trek";
  const baseSlug = safeSlug(body.slug, title);
  const price = parseOptionalNumber(body.price);
  const isPublished = Boolean(body.is_published);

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

  // Optional one-step event schedule created alongside the adventure.
  const rawSchedule =
    body.schedule_event && typeof body.schedule_event === "object"
      ? (body.schedule_event as Record<string, unknown>)
      : null;
  const scheduleStartDate = rawSchedule
    ? String(rawSchedule.start_date || "").trim()
    : "";

  let validatedSchedule: {
    start_date: string;
    end_date: string | null;
    start_time: string | null;
    end_time: string | null;
    max_participants: number | null;
    registration_deadline: string | null;
    map_url: string | null;
    status: EventStatus;
    registration_instructions: string | null;
  } | null = null;

  if (scheduleStartDate) {
    const parsedStartTime = normalizeOptionalTime(rawSchedule?.start_time);
    if (!parsedStartTime.ok) {
      return NextResponse.json({ error: parsedStartTime.error }, { status: 400 });
    }
    const parsedEndTime = normalizeOptionalTime(rawSchedule?.end_time);
    if (!parsedEndTime.ok) {
      return NextResponse.json({ error: parsedEndTime.error }, { status: 400 });
    }
    const requestedStatus = rawSchedule?.status as EventStatus | undefined;
    const validEventStatuses: EventStatus[] = [
      "draft",
      "published",
      "fully_booked",
      "registration_closed",
    ];
    validatedSchedule = {
      start_date: scheduleStartDate,
      end_date: String(rawSchedule?.end_date || "").trim() || null,
      start_time: parsedStartTime.value,
      end_time: parsedEndTime.value,
      max_participants: parseOptionalNumber(rawSchedule?.max_participants),
      registration_deadline: normalizeOptionalDeadline(rawSchedule?.registration_deadline),
      map_url: String(rawSchedule?.map_url || "").trim() || null,
      status:
        requestedStatus && validEventStatuses.includes(requestedStatus)
          ? requestedStatus
          : isPublished
          ? "published"
          : "draft",
      registration_instructions:
        String(rawSchedule?.registration_instructions || "").trim() || null,
    };
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const now = new Date().toISOString();
    const item: Adventure = {
      id: newUuid(),
      category,
      title,
      slug: db.adventures.some((a) => a.slug === baseSlug)
        ? `${baseSlug}-${Date.now().toString(36)}`
        : baseSlug,
      short_description: String(body.short_description || ""),
      description: String(body.description || ""),
      location: String(body.location || ""),
      difficulty: (body.difficulty as string) || null,
      distance: (body.distance as string) || null,
      duration: (body.duration as string) || null,
      elevation: (body.elevation as string) || null,
      price,
      age_requirement: (body.age_requirement as string) || null,
      fitness_requirements: (body.fitness_requirements as string) || null,
      highlights: cleanHighlights,
      instagram_highlights_url: parsedIg.value,
      itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
      inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
      safety_guidelines: (body.safety_guidelines as string) || null,
      facilities: (body.facilities as string) || null,
      accommodation_info: (body.accommodation_info as string) || null,
      travel_arrangements: (body.travel_arrangements as string) || null,
      supervision_info: (body.supervision_info as string) || null,
      cover_image_url: (body.cover_image_url as string) || null,
      cover_image_alt: (body.cover_image_alt as string) || null,
      is_published: isPublished,
      created_at: now,
      updated_at: now,
    };
    db.adventures.unshift(item);

    let scheduledEvent: EventRecord | null = null;
    if (validatedSchedule) {
      const eventBaseSlug = safeSlug(undefined, `${title}-${validatedSchedule.start_date}`);
      scheduledEvent = {
        id: newUuid(),
        adventure_id: item.id,
        category,
        title,
        slug: db.events.some((e) => e.slug === eventBaseSlug)
          ? `${eventBaseSlug}-${Date.now().toString(36)}`
          : eventBaseSlug,
        short_description: item.short_description,
        description: item.description,
        location: item.location,
        map_url: validatedSchedule.map_url,
        latitude: null,
        longitude: null,
        start_date: validatedSchedule.start_date,
        end_date: validatedSchedule.end_date,
        start_time: validatedSchedule.start_time,
        end_time: validatedSchedule.end_time,
        price,
        max_participants: validatedSchedule.max_participants,
        registration_deadline: validatedSchedule.registration_deadline,
        status: validatedSchedule.status,
        registration_instructions: validatedSchedule.registration_instructions,
        cover_image_url: item.cover_image_url,
        cover_image_alt: item.cover_image_alt,
        difficulty: item.difficulty,
        duration: item.duration,
        fitness_requirements: item.fitness_requirements,
        highlights: cleanHighlights,
        instagram_highlights_url: parsedIg.value,
        itinerary: item.itinerary,
        inclusions: item.inclusions,
        exclusions: item.exclusions,
        registered_count: 0,
        created_at: now,
        updated_at: now,
      };
      db.events.push(scheduledEvent);
    }

    writeLocalDb(db);
    revalidatePublicContent(getAdventureRevalidatePaths(category, Boolean(scheduledEvent)));
    return NextResponse.json(
      {
        item: normalizeAdventureRecord(item),
        scheduledEvent: scheduledEvent ? normalizeEventRecord(scheduledEvent) : null,
      },
      { status: 201 }
    );
  }

  const knownMissingAdvIg = isOptionalColumnKnownMissing("adventures", "instagram_highlights_url");
  const advHighlightsPayload =
    knownMissingAdvIg && parsedIg.value
      ? encodeHighlightsWithInstagramFallback(cleanHighlights, parsedIg.value)
      : cleanHighlights;

  const insertPayload: Record<string, unknown> = {
    category,
    title,
    slug: baseSlug,
    short_description: body.short_description || "",
    description: body.description || "",
    location: body.location || "",
    difficulty: body.difficulty || null,
    distance: body.distance || null,
    duration: body.duration || null,
    elevation: body.elevation || null,
    price,
    age_requirement: body.age_requirement || null,
    fitness_requirements: body.fitness_requirements || null,
    highlights: advHighlightsPayload,
    instagram_highlights_url: parsedIg.value,
    itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
    inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
    exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
    safety_guidelines: body.safety_guidelines || null,
    facilities: body.facilities || null,
    accommodation_info: body.accommodation_info || null,
    travel_arrangements: body.travel_arrangements || null,
    supervision_info: body.supervision_info || null,
    cover_image_url: body.cover_image_url || null,
    cover_image_alt: body.cover_image_alt || null,
    is_published: isPublished,
  };

  let { data, error, omittedColumns } = await executeWithOptionalColumnFallback(
    insertPayload,
    async (safePayload) =>
      supabase.from("adventures").insert(safePayload).select("*").single(),
    "adventures"
  );

  // Retry once on unique slug conflict instead of doing an upfront SELECT roundtrip.
  if (isUniqueViolation(error)) {
    ({ data, error, omittedColumns } = await executeWithOptionalColumnFallback(
      { ...insertPayload, slug: `${baseSlug}-${Date.now().toString(36)}` },
      async (safePayload) =>
        supabase.from("adventures").insert(safePayload).select("*").single(),
      "adventures"
    ));
  }

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Insert failed." }, { status: 400 });
  }

  let finalRow = data as Adventure;
  if (
    !knownMissingAdvIg &&
    omittedColumns.includes("instagram_highlights_url") &&
    parsedIg.value
  ) {
    const { data: patchedRow } = await supabase
      .from("adventures")
      .update({
        highlights: encodeHighlightsWithInstagramFallback(cleanHighlights, parsedIg.value),
      })
      .eq("id", finalRow.id)
      .select("*")
      .single();
    if (patchedRow) finalRow = patchedRow as Adventure;
  }

  // Optional one-step scheduled Event creation reusing the newly created Adventure.
  let scheduledEvent: EventRecord | null = null;
  let eventError: string | undefined;
  let warning: string | undefined;

  if (validatedSchedule) {
    const eventBaseSlug = safeSlug(undefined, `${title}-${validatedSchedule.start_date}`);
    const knownMissingEvIg = isOptionalColumnKnownMissing("events", "instagram_highlights_url");
    const evHighlightsPayload =
      knownMissingEvIg && parsedIg.value
        ? encodeHighlightsWithInstagramFallback(cleanHighlights, parsedIg.value)
        : cleanHighlights;

    const eventPayload: Record<string, unknown> = {
      adventure_id: finalRow.id,
      category,
      title,
      slug: eventBaseSlug,
      short_description: body.short_description || "",
      description: body.description || "",
      location: body.location || "",
      map_url: validatedSchedule.map_url,
      latitude: null,
      longitude: null,
      start_date: validatedSchedule.start_date,
      end_date: validatedSchedule.end_date,
      start_time: validatedSchedule.start_time,
      end_time: validatedSchedule.end_time,
      price,
      max_participants: validatedSchedule.max_participants,
      registration_deadline: validatedSchedule.registration_deadline,
      status: validatedSchedule.status,
      registration_instructions: validatedSchedule.registration_instructions,
      cover_image_url: body.cover_image_url || null,
      cover_image_alt: body.cover_image_alt || null,
      difficulty: body.difficulty || null,
      duration: body.duration || null,
      fitness_requirements: body.fitness_requirements || null,
      highlights: evHighlightsPayload,
      instagram_highlights_url: parsedIg.value,
      itinerary: Array.isArray(body.itinerary) ? body.itinerary : [],
      inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
    };

    let evRes = await executeWithOptionalColumnFallback(
      eventPayload,
      async (safePayload) =>
        supabase.from("events").insert(safePayload).select("*").single(),
      "events"
    );

    if (isUniqueViolation(evRes.error)) {
      evRes = await executeWithOptionalColumnFallback(
        { ...eventPayload, slug: `${eventBaseSlug}-${Date.now().toString(36)}` },
        async (safePayload) =>
          supabase.from("events").insert(safePayload).select("*").single(),
        "events"
      );
    }

    if (evRes.error || !evRes.data) {
      eventError = evRes.error?.message || "Failed to create linked event date.";
    } else {
      let evRow = evRes.data as EventRecord;
      if (
        !knownMissingEvIg &&
        evRes.omittedColumns.includes("instagram_highlights_url") &&
        parsedIg.value
      ) {
        if (!evRes.omittedColumns.includes("highlights")) {
          const { data: fallbackEv } = await supabase
            .from("events")
            .update({
              highlights: encodeHighlightsWithInstagramFallback(cleanHighlights, parsedIg.value),
            })
            .eq("id", evRow.id)
            .select("*")
            .single();
          if (fallbackEv) evRow = fallbackEv as EventRecord;
        } else {
          warning =
            "Saved! Standalone event Instagram Highlights links require Supabase migration 005 (linked Adventure link still applies).";
        }
      }
      scheduledEvent = {
        ...normalizeEventRecord(evRow),
        registered_count: 0,
      };
    }
  }

  revalidatePublicContent(getAdventureRevalidatePaths(category, Boolean(scheduledEvent)));
  return NextResponse.json(
    {
      item: normalizeAdventureRecord(finalRow),
      scheduledEvent,
      omittedColumns,
      warning,
      eventError,
    },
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

  if (!body.id) return NextResponse.json({ error: "Adventure ID is required." }, { status: 400 });

  const updates: Record<string, unknown> = {};
  for (const key of PATCH_STRING_FIELDS) {
    if (key in body) updates[key] = String(body[key] ?? "");
  }
  if ("title" in updates) {
    const trimmedTitle = String(updates.title).trim();
    if (!trimmedTitle) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }
    updates.title = trimmedTitle;
  }
  for (const key of PATCH_NULLABLE_STRING_FIELDS) {
    if (key in body) updates[key] = body[key] === "" ? null : body[key];
  }
  for (const key of PATCH_ARRAY_FIELDS) {
    if (key in body && Array.isArray(body[key])) updates[key] = body[key];
  }
  if ("is_published" in body) {
    updates.is_published = Boolean(body.is_published);
  }
  if ("price" in body) {
    updates.price = parseOptionalNumber(body.price);
  }
  if ("slug" in updates) {
    updates.slug = safeSlug(updates.slug, String(updates.title || "adventure"));
  }

  const hasIgField = "instagram_highlights_url" in body;
  const parsedIg = hasIgField
    ? normalizeInstagramHighlightsUrl(body.instagram_highlights_url)
    : ({ ok: true, value: null } as const);
  if (!parsedIg.ok) {
    return NextResponse.json({ error: parsedIg.error }, { status: 400 });
  }

  const hasHighlightsField = "highlights" in body && Array.isArray(body.highlights);
  const needsHighlightMerge = hasIgField || hasHighlightsField;

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const idx = db.adventures.findIndex((a) => a.id === body.id);
    if (idx === -1) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const existingNormalized = normalizeAdventureRecord(db.adventures[idx]);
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
      db.adventures.some((a) => a.id !== body.id && a.slug === updates.slug)
    ) {
      return NextResponse.json(
        { error: "Another activity already uses that URL slug." },
        { status: 409 }
      );
    }
    const nextHighlights = hasHighlightsField
      ? splitHighlightsAndInstagramUrl(body.highlights).highlights
      : existingNormalized.highlights;
    const nextIgUrl = hasIgField
      ? parsedIg.value
      : (existingNormalized.instagram_highlights_url ?? null);

    db.adventures[idx] = {
      ...db.adventures[idx],
      ...updates,
      highlights: nextHighlights,
      instagram_highlights_url: nextIgUrl,
      updated_at: new Date().toISOString(),
    };
    writeLocalDb(db);
    revalidatePublicContent(getAdventureRevalidatePaths(db.adventures[idx].category, false));
    return NextResponse.json({ item: normalizeAdventureRecord(db.adventures[idx]) });
  }

  let targetCleanHighlights: string[] | null = null;
  let targetIgUrl: string | null = null;
  const knownMissingIg = isOptionalColumnKnownMissing("adventures", "instagram_highlights_url");

  // Only read existing row upfront when required for non-admin RBAC or missing-highlights merge.
  const mustReadExisting =
    needsHighlightMerge &&
    (staff.role !== "admin" || !hasHighlightsField || (knownMissingIg && !hasIgField));

  if (mustReadExisting) {
    const { data: existingRow, error: existingErr } = await supabase
      .from("adventures")
      .select("*")
      .eq("id", body.id)
      .maybeSingle();
    if (existingErr || !existingRow) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    const existingNormalized = normalizeAdventureRecord(existingRow as Adventure);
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
      : existingNormalized.highlights;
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
        .from("adventures")
        .update(safeUpdates)
        .eq("id", body.id)
        .select("*")
        .single(),
    "adventures"
  );

  if (error || !data) {
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "Another activity already uses that URL slug." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error?.message || "Update failed." }, { status: 400 });
  }

  let finalRow = data as Adventure;
  if (
    !knownMissingIg &&
    needsHighlightMerge &&
    targetCleanHighlights !== null &&
    (omittedColumns.includes("instagram_highlights_url") ||
      !("instagram_highlights_url" in finalRow))
  ) {
    const fallbackHighlights = encodeHighlightsWithInstagramFallback(
      targetCleanHighlights,
      targetIgUrl
    );
    const { data: fallbackRow } = await supabase
      .from("adventures")
      .update({ highlights: fallbackHighlights })
      .eq("id", finalRow.id)
      .select("*")
      .single();
    if (fallbackRow) finalRow = fallbackRow as Adventure;
  }

  revalidatePublicContent(getAdventureRevalidatePaths(finalRow.category, false));
  return NextResponse.json({
    item: normalizeAdventureRecord(finalRow),
    omittedColumns,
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
    db.adventures = db.adventures.filter((a) => a.id !== id);
    writeLocalDb(db);
    revalidatePublicContent(["/treks", "/trips", "/camping", "/kids", "/events", "/sitemap.xml"]);
    return NextResponse.json({ success: true });
  }

  const { error } = await supabase.from("adventures").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePublicContent(["/treks", "/trips", "/camping", "/kids", "/events", "/sitemap.xml"]);
  return NextResponse.json({ success: true });
}
