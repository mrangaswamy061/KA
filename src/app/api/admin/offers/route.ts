import { NextResponse } from "next/server";
import { revalidatePublicContent } from "@/lib/cache/revalidate";
import {
  validateOfferCreatePayload,
  validateOfferPatchPayload,
} from "@/lib/offers/helpers";
import {
  getAuthenticatedStaffProfile,
  hasSupabaseConfigMismatch,
} from "@/lib/services/admin-auth";
import {
  createOffer,
  deleteOffer,
  getAllOffersForAdmin,
  updateOffer,
} from "@/lib/services/offers";

const OFFER_REVALIDATE_PATHS = ["/", "/events"];

export async function GET() {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  const items = await getAllOffersForAdmin();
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

  const parsed = validateOfferCreatePayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const result = await createOffer(parsed.data);
  if (result.error || !result.item) {
    return NextResponse.json(
      { error: result.error || "Failed to create offer." },
      { status: result.status }
    );
  }

  revalidatePublicContent(OFFER_REVALIDATE_PATHS);
  return NextResponse.json({ item: result.item }, { status: 201 });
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

  const id = String(body.id || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Offer ID is required." }, { status: 400 });
  }

  const parsed = validateOfferPatchPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const result = await updateOffer(id, parsed.data);
  if (result.error || !result.item) {
    return NextResponse.json(
      { error: result.error || "Failed to update offer." },
      { status: result.status }
    );
  }

  revalidatePublicContent(OFFER_REVALIDATE_PATHS);
  return NextResponse.json({ item: result.item });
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
  const id = String(searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Offer ID is required." }, { status: 400 });
  }

  const result = await deleteOffer(id);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  revalidatePublicContent(OFFER_REVALIDATE_PATHS);
  return NextResponse.json({ success: true });
}
