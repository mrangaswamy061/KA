import { NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import {
  getAuthenticatedStaffProfile,
  hasSupabaseConfigMismatch,
} from "@/lib/services/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { executeWithOptionalColumnFallback } from "@/lib/supabase/schema-fallback";
import {
  encodeHighlightsWithInstagramFallback,
  normalizeAdventureRecord,
  normalizeInstagramHighlightsUrl,
  splitHighlightsAndInstagramUrl,
} from "@/lib/events/instagram-highlights";
import { newUuid, readLocalDb, writeLocalDb } from "@/lib/db/local-store";
import { parseOptionalNumber, safeSlug } from "@/lib/utils/format";
import type { Adventure } from "@/types/database";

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

  const baseSlug = safeSlug(body.slug, title);
  const price = parseOptionalNumber(body.price);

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
    const item: Adventure = {
      id: newUuid(),
      category: (body.category as "trek" | "trip" | "camping" | "kids") || "trek",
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
      is_published: Boolean(body.is_published),
      created_at: now,
      updated_at: now,
    };
    db.adventures.unshift(item);
    writeLocalDb(db);
    revalidatePublicContent();
    return NextResponse.json({ item: normalizeAdventureRecord(item) }, { status: 201 });
  }

  const { data: existingSlug } = await supabase
    .from("adventures")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();

  const finalSlug = existingSlug
    ? `${baseSlug}-${Date.now().toString(36)}`
    : baseSlug;

  const insertPayload: Record<string, unknown> = {
    category: body.category || "trek",
    title,
    slug: finalSlug,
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
    highlights: cleanHighlights,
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
    is_published: Boolean(body.is_published),
  };

  const { data, error, omittedColumns } = await executeWithOptionalColumnFallback(
    insertPayload,
    async (safePayload) =>
      supabase.from("adventures").insert(safePayload).select("*").single()
  );

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Insert failed." }, { status: 400 });
  }

  let finalRow = data as Adventure;
  if (omittedColumns.includes("instagram_highlights_url") && parsedIg.value) {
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

  revalidatePublicContent();
  return NextResponse.json(
    { item: normalizeAdventureRecord(finalRow), omittedColumns },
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

  const needsHighlightMerge = hasIgField || ("highlights" in body && Array.isArray(body.highlights));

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
    const nextHighlights =
      "highlights" in body && Array.isArray(body.highlights)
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
    revalidatePublicContent();
    return NextResponse.json({ item: normalizeAdventureRecord(db.adventures[idx]) });
  }

  if (typeof updates.slug === "string") {
    const { data: slugOwner } = await supabase
      .from("adventures")
      .select("id")
      .eq("slug", updates.slug)
      .neq("id", body.id)
      .maybeSingle();
    if (slugOwner) {
      return NextResponse.json(
        { error: "Another activity already uses that URL slug." },
        { status: 409 }
      );
    }
  }

  let targetCleanHighlights: string[] | null = null;
  let targetIgUrl: string | null = null;
  if (needsHighlightMerge) {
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
    targetCleanHighlights =
      "highlights" in body && Array.isArray(body.highlights)
        ? splitHighlightsAndInstagramUrl(body.highlights).highlights
        : existingNormalized.highlights;
    targetIgUrl = hasIgField
      ? parsedIg.value
      : (existingNormalized.instagram_highlights_url ?? null);
    updates.highlights = targetCleanHighlights;
    if (hasIgField) {
      updates.instagram_highlights_url = targetIgUrl;
    }
  }

  const { data, error, omittedColumns } = await executeWithOptionalColumnFallback(
    updates,
    async (safeUpdates) =>
      supabase
        .from("adventures")
        .update(safeUpdates)
        .eq("id", body.id)
        .select("*")
        .single()
  );

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Update failed." }, { status: 400 });
  }

  let finalRow = data as Adventure;
  if (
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

  revalidatePublicContent();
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
    revalidatePublicContent();
    return NextResponse.json({ success: true });
  }

  const { error } = await supabase.from("adventures").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePublicContent();
  return NextResponse.json({ success: true });
}
