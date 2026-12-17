import { NextResponse } from "next/server";
import {
  getAuthenticatedStaffProfile,
  hasSupabaseConfigMismatch,
} from "@/lib/services/admin-auth";
import { buildContactsExcelBuffer } from "@/lib/excel/contacts-sheet";

export const dynamic = "force-dynamic";

export async function GET() {
  const staff = await getAuthenticatedStaffProfile();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (hasSupabaseConfigMismatch()) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is not configured." },
      { status: 503 }
    );
  }

  const buffer = await buildContactsExcelBuffer();
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="kaggadu-contacts.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
