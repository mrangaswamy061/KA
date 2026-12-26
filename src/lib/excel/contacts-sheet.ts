import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { readLocalDb } from "@/lib/db/local-store";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { uploadPrivateBytes } from "@/lib/supabase/private-storage";
import {
  attachBatchSerialNumbers,
  calculateBookingPaymentSplit,
  formatBatchSerial,
} from "@/lib/utils/format";
import type {
  CollaborationEnquiry,
  Enquiry,
  Registration,
  VolunteerRegistration,
} from "@/types/database";

const LOCAL_EXCEL_PATH = path.join(process.cwd(), "data", "kaggadu-contacts.xlsx");
const PRIVATE_EXCEL_OBJECT = "exports/kaggadu-contacts.xlsx";
const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

interface AllContactDatasets {
  enquiries: Enquiry[];
  collaborations: CollaborationEnquiry[];
  registrations: Registration[];
  volunteerRegistrations: VolunteerRegistration[];
}

function styleHeaderRow(sheet: ExcelJS.Worksheet) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1B2E2B" },
  };
  header.alignment = { vertical: "middle" };
  header.height = 24;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

function addSheetWithRows(
  workbook: ExcelJS.Workbook,
  name: string,
  columns: Array<{ header: string; key: string; width: number }>,
  rows: Array<Record<string, string | number>>
) {
  const sheet = workbook.addWorksheet(name);
  sheet.columns = columns;
  for (const row of rows) {
    sheet.addRow(row);
  }
  styleHeaderRow(sheet);
  return sheet;
}

export async function loadAllContactDatasets(): Promise<AllContactDatasets> {
  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
    const eventById = new Map(db.events.map((e) => [e.id, e]));
    return {
      enquiries: db.enquiries,
      collaborations: db.collaboration_enquiries,
      registrations: attachBatchSerialNumbers(
        db.registrations.map((r) => ({
          ...r,
          event: eventById.get(r.event_id),
        }))
      ),
      volunteerRegistrations: attachBatchSerialNumbers(
        db.volunteer_registrations.map((r) => ({
          ...r,
          event: eventById.get(r.event_id),
        }))
      ),
    };
  }

  const [
    { data: enquiries },
    { data: collaborations },
    { data: registrations },
    { data: volunteerRegistrations },
  ] = await Promise.all([
    supabase.from("enquiries").select("*").order("created_at", { ascending: false }),
    supabase
      .from("collaboration_enquiries")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("registrations")
      .select("*, event:events(id, title, slug, start_date, category, price)")
      .order("created_at", { ascending: false }),
    supabase
      .from("volunteer_registrations")
      .select("*, event:events(id, title, slug, start_date)")
      .order("created_at", { ascending: false }),
  ]);

  return {
    enquiries: (enquiries as Enquiry[]) || [],
    collaborations: (collaborations as CollaborationEnquiry[]) || [],
    registrations: attachBatchSerialNumbers((registrations as Registration[]) || []),
    volunteerRegistrations: attachBatchSerialNumbers(
      (volunteerRegistrations as VolunteerRegistration[]) || []
    ),
  };
}

export async function buildContactsExcelBuffer(
  datasets?: AllContactDatasets
): Promise<Buffer> {
  const data = datasets ?? (await loadAllContactDatasets());
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Kaggadu Adventures";
  workbook.created = new Date();

  const unifiedRows: Array<Record<string, string | number>> = [
    ...data.enquiries.map((e) => ({
      source: "Contact Enquiry",
      reference: "",
      full_name: e.full_name,
      mobile: e.mobile,
      email: e.email,
      context: e.subject || "General Enquiry",
      participants: "",
      message: e.message,
      status: e.status,
      submitted_at: e.created_at,
    })),
    ...data.collaborations.map((c) => ({
      source: "Collaboration",
      reference: "",
      full_name: c.name,
      mobile: c.mobile,
      email: c.email,
      context: `${c.organisation} (${c.collaboration_type})`,
      participants: "",
      message: c.message,
      status: c.status,
      submitted_at: c.created_at,
    })),
    ...data.registrations.map((r) => ({
      source: "Event Registration",
      reference: `${
        formatBatchSerial(r.batch_serial_number)
          ? `${formatBatchSerial(r.batch_serial_number)} | `
          : ""
      }${r.reference_code}`,
      full_name: r.full_name,
      mobile: r.mobile,
      email: r.email,
      context: r.event?.title || r.event_id,
      participants: r.participants_count,
      message: r.message || "",
      status: r.status,
      submitted_at: r.created_at,
    })),
    ...data.volunteerRegistrations.map((v) => ({
      source: "Volunteer Registration",
      reference: `${
        formatBatchSerial(v.batch_serial_number)
          ? `${formatBatchSerial(v.batch_serial_number)} | `
          : ""
      }${v.reference_code}`,
      full_name: v.full_name,
      mobile: v.mobile,
      email: v.email,
      context: v.event?.title || v.event_id,
      participants: v.participants_count,
      message: v.message || "",
      status: v.status,
      submitted_at: v.created_at,
    })),
  ].sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at)));

  addSheetWithRows(
    workbook,
    "All Contacts",
    [
      { header: "Source", key: "source", width: 22 },
      { header: "Reference", key: "reference", width: 18 },
      { header: "Full Name", key: "full_name", width: 24 },
      { header: "Mobile", key: "mobile", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Event / Organisation / Subject", key: "context", width: 34 },
      { header: "Participants", key: "participants", width: 13 },
      { header: "Message / Notes", key: "message", width: 42 },
      { header: "Status", key: "status", width: 14 },
      { header: "Submitted At", key: "submitted_at", width: 24 },
    ],
    unifiedRows
  );

  addSheetWithRows(
    workbook,
    "Contact Enquiries",
    [
      { header: "Full Name", key: "full_name", width: 24 },
      { header: "Mobile", key: "mobile", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Subject", key: "subject", width: 28 },
      { header: "Message", key: "message", width: 44 },
      { header: "Status", key: "status", width: 14 },
      { header: "Submitted At", key: "created_at", width: 24 },
    ],
    data.enquiries.map((e) => ({
      full_name: e.full_name,
      mobile: e.mobile,
      email: e.email,
      subject: e.subject || "",
      message: e.message,
      status: e.status,
      created_at: e.created_at,
    }))
  );

  addSheetWithRows(
    workbook,
    "Event Registrations",
    [
      { header: "Batch S.No", key: "batch_serial", width: 12 },
      { header: "Reference", key: "reference_code", width: 18 },
      { header: "Event", key: "event_title", width: 30 },
      { header: "Event Date", key: "event_date", width: 14 },
      { header: "Full Name", key: "full_name", width: 24 },
      { header: "Mobile", key: "mobile", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Participants", key: "participants_count", width: 13 },
      { header: "Total Amount (INR)", key: "total_amount", width: 18 },
      { header: "40% Advance (INR)", key: "advance_amount", width: 18 },
      { header: "60% Pickup Balance (INR)", key: "balance_amount", width: 22 },
      { header: "Emergency Contact", key: "emergency_contact", width: 22 },
      { header: "Message", key: "message", width: 38 },
      { header: "Status", key: "status", width: 14 },
      { header: "Submitted At", key: "created_at", width: 24 },
    ],
    data.registrations.map((r) => {
      const split = calculateBookingPaymentSplit(
        r.event?.price,
        r.participants_count
      );
      return {
        batch_serial: formatBatchSerial(r.batch_serial_number) || "",
        reference_code: r.reference_code,
        event_title: r.event?.title || r.event_id,
        event_date: r.event?.start_date || "",
        full_name: r.full_name,
        mobile: r.mobile,
        email: r.email,
        participants_count: r.participants_count,
        total_amount: split ? split.totalAmount : "",
        advance_amount: split ? split.advanceAmount : "",
        balance_amount: split ? split.balanceAmount : "",
        emergency_contact: r.emergency_contact || "",
        message: r.message || "",
        status: r.status,
        created_at: r.created_at,
      };
    })
  );

  addSheetWithRows(
    workbook,
    "Volunteer Registrations",
    [
      { header: "Batch S.No", key: "batch_serial", width: 12 },
      { header: "Reference", key: "reference_code", width: 18 },
      { header: "Drive", key: "event_title", width: 30 },
      { header: "Date", key: "event_date", width: 14 },
      { header: "Full Name", key: "full_name", width: 24 },
      { header: "Mobile", key: "mobile", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Participants", key: "participants_count", width: 13 },
      { header: "Message", key: "message", width: 38 },
      { header: "Status", key: "status", width: 14 },
      { header: "Submitted At", key: "created_at", width: 24 },
    ],
    data.volunteerRegistrations.map((v) => ({
      batch_serial: formatBatchSerial(v.batch_serial_number) || "",
      reference_code: v.reference_code,
      event_title: v.event?.title || v.event_id,
      event_date: v.event?.start_date || "",
      full_name: v.full_name,
      mobile: v.mobile,
      email: v.email,
      participants_count: v.participants_count,
      message: v.message || "",
      status: v.status,
      created_at: v.created_at,
    }))
  );

  addSheetWithRows(
    workbook,
    "Collaborations",
    [
      { header: "Name", key: "name", width: 22 },
      { header: "Organisation", key: "organisation", width: 28 },
      { header: "Type", key: "collaboration_type", width: 26 },
      { header: "Mobile", key: "mobile", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Message", key: "message", width: 42 },
      { header: "Status", key: "status", width: 14 },
      { header: "Submitted At", key: "created_at", width: 24 },
    ],
    data.collaborations.map((c) => ({
      name: c.name,
      organisation: c.organisation,
      collaboration_type: c.collaboration_type,
      mobile: c.mobile,
      email: c.email,
      message: c.message,
      status: c.status,
      created_at: c.created_at,
    }))
  );

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Generates and stores the updated Excel workbook (`data/kaggadu-contacts.xlsx` locally
 * and `kaggadu-private/exports/kaggadu-contacts.xlsx` in Supabase private storage).
 */
export async function syncContactsExcelSheet(): Promise<void> {
  try {
    const buffer = await buildContactsExcelBuffer();

    if (!process.env.VERCEL && !process.env.VERCEL_ENV) {
      try {
        fs.mkdirSync(path.dirname(LOCAL_EXCEL_PATH), { recursive: true });
        const tmpPath = `${LOCAL_EXCEL_PATH}.${process.pid}.tmp`;
        fs.writeFileSync(tmpPath, buffer);
        fs.renameSync(tmpPath, LOCAL_EXCEL_PATH);
      } catch {
        // Ignore read-only local disk errors.
      }
    }

    await uploadPrivateBytes(PRIVATE_EXCEL_OBJECT, buffer, XLSX_MIME);
  } catch {
    // Non-fatal background sync.
  }
}
