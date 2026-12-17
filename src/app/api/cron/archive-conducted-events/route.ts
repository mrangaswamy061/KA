import { NextResponse } from "next/server";
import { syncConductedEventsToDraft } from "@/lib/events/auto-archive";

export const dynamic = "force-dynamic";

export async function GET() {
  const archivedToDraft = await syncConductedEventsToDraft({
    force: true,
    revalidate: true,
  });
  return NextResponse.json({ success: true, archivedToDraft });
}
