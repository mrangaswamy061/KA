import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeIndianMobile,
  registrationSchema,
  contactEnquirySchema,
} from "./schemas.ts";
import {
  buildWhatsAppEnquiryUrl,
  sanitizeWhatsAppNumber,
} from "../whatsapp/links.ts";
import {
  escapeHtml,
  formatTimeInputValue,
  generateReferenceCode,
  isDeadlinePassed,
  normalizeOptionalDeadline,
  normalizeOptionalTime,
  parseOptionalNumber,
  safeSlug,
  slugify,
  toCsv,
  toIstDateInputValue,
} from "../utils/format.ts";
import {
  isLocalAdminLoginEnabled,
  signLocalSessionToken,
  verifyLocalAdminCredentials,
  verifyLocalSessionToken,
} from "../auth/local-token.ts";
import {
  getEventCoverImageUrl,
  getNextWeekendRange,
  isWeekendEvent,
  pickUpcomingWeekendEvents,
} from "../events/weekend.ts";
import type { EventRecord } from "../../types/database.ts";
import { hasSupabaseAdminKey } from "../supabase/admin.ts";

test("normalizeIndianMobile handles +91 and 0 prefixes", () => {
  assert.equal(normalizeIndianMobile("+91 98765 43210"), "9876543210");
  assert.equal(normalizeIndianMobile("09876543210"), "9876543210");
  assert.equal(normalizeIndianMobile("9876543210"), "9876543210");
});

test("registrationSchema validates Indian mobile, email, and consent", () => {
  const valid = registrationSchema.safeParse({
    eventId: "11111111-1111-4111-8111-111111111111",
    fullName: "Aarav Rao",
    mobile: "+91 9876543210",
    email: "aarav@example.com",
    participantsCount: 2,
    emergencyContact: "9876500000",
    message: "Excited for the trek",
    consentAccepted: true,
  });
  assert.equal(valid.success, true);

  const invalidMobile = registrationSchema.safeParse({
    eventId: "11111111-1111-4111-8111-111111111111",
    fullName: "Aarav Rao",
    mobile: "12345",
    email: "aarav@example.com",
    participantsCount: 1,
    consentAccepted: true,
  });
  assert.equal(invalidMobile.success, false);
});

test("contactEnquirySchema rejects short messages", () => {
  const res = contactEnquirySchema.safeParse({
    fullName: "Meera",
    email: "meera@example.com",
    mobile: "9876543210",
    subject: "Trek",
    message: "Hi",
  });
  assert.equal(res.success, false);
});

test("buildWhatsAppEnquiryUrl builds prefilled wa.me link and defaults to primary number", () => {
  const url = buildWhatsAppEnquiryUrl({
    whatsappNumber: "+91 98765 43210",
    eventName: "Kudremukh Trek",
    participantName: "Kiran (Ref: KGD-20261204-AB12)",
    participantsCount: 2,
    eventDate: "15 Dec 2026",
  });
  assert.ok(url?.startsWith("https://wa.me/919876543210?text="));
  assert.ok(url?.includes("Kudremukh%20Trek"));
  assert.ok(url?.includes("KGD-20261204-AB12"));

  const prevEnvNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  try {
    delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

    const defaultPrimaryUrl = buildWhatsAppEnquiryUrl({
      eventName: "Kodachadri Trek",
      eventDate: "20 Dec 2026",
    });
    assert.ok(defaultPrimaryUrl?.startsWith("https://wa.me/917760013106?text="));
    assert.ok(defaultPrimaryUrl?.includes("Kodachadri%20Trek"));

    const normalizedTenDigitUrl = buildWhatsAppEnquiryUrl({
      whatsappNumber: "7760013106",
      eventName: "Kodachadri Trek",
    });
    assert.ok(normalizedTenDigitUrl?.startsWith("https://wa.me/917760013106?text="));

    const fallbackInvalidRawUrl = buildWhatsAppEnquiryUrl({
      whatsappNumber: "---",
      eventName: "Kodachadri Trek",
    });
    assert.ok(fallbackInvalidRawUrl?.startsWith("https://wa.me/917760013106?text="));

    assert.equal(sanitizeWhatsAppNumber("7760013106"), "917760013106");
    assert.equal(sanitizeWhatsAppNumber("+91 77600 13106"), "917760013106");
  } finally {
    if (prevEnvNumber === undefined) delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
    else process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = prevEnvNumber;
  }
});

test("generateReferenceCode, slugify, safeSlug, and toCsv work as expected", () => {
  const code = generateReferenceCode("KGD");
  assert.match(code, /^KGD-\d{8}-[A-F0-9]{4}$/);
  assert.equal(slugify("Kudremukh Peak Trek!"), "kudremukh-peak-trek");
  assert.match(safeSlug("", "!!!"), /^item-[a-z0-9]+$/);
  assert.equal(toCsv(["Name", "Note"], [["A", 'Hello "World"']]), 'Name,Note\r\nA,"Hello ""World"""');
});

test("parseOptionalNumber, escapeHtml, and isDeadlinePassed handle edge cases", () => {
  assert.equal(parseOptionalNumber(""), null);
  assert.equal(parseOptionalNumber("abc"), null);
  assert.equal(parseOptionalNumber("1500"), 1500);
  assert.equal(escapeHtml('<script>"test"</script>'), "&lt;script&gt;&quot;test&quot;&lt;/script&gt;");
  assert.equal(isDeadlinePassed("2020-01-01"), true);
  assert.equal(isDeadlinePassed("2099-12-31"), false);
  assert.equal(isDeadlinePassed(null), false);
});

test("signLocalSessionToken and verifyLocalSessionToken reject forged tokens", () => {
  const valid = signLocalSessionToken("admin@example.com");
  const verified = verifyLocalSessionToken(valid);
  assert.equal(verified?.email, "admin@example.com");
  assert.equal(verifyLocalSessionToken("forged.token"), null);
  assert.equal(verifyLocalSessionToken(undefined), null);
});

test("hasSupabaseAdminKey accepts both SUPABASE_SECRET_KEY and SUPABASE_SERVICE_ROLE_KEY", () => {
  const prevSecret = process.env.SUPABASE_SECRET_KEY;
  const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(hasSupabaseAdminKey(), false);

    process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
    assert.equal(hasSupabaseAdminKey(), true);

    delete process.env.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service_role_test";
    assert.equal(hasSupabaseAdminKey(), true);
  } finally {
    if (prevSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = prevSecret;
    if (prevService === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
  }
});

test("normalizeOptionalTime and normalizeOptionalDeadline handle flexible formats", () => {
  assert.deepEqual(normalizeOptionalTime(""), { ok: true, value: null });
  assert.deepEqual(normalizeOptionalTime("6 AM"), { ok: true, value: "06:00:00" });
  assert.deepEqual(normalizeOptionalTime("6:30 pm"), { ok: true, value: "18:30:00" });
  assert.deepEqual(normalizeOptionalTime("12:15 am"), { ok: true, value: "00:15:00" });
  assert.deepEqual(normalizeOptionalTime("12:00 pm"), { ok: true, value: "12:00:00" });
  assert.deepEqual(normalizeOptionalTime("17:45"), { ok: true, value: "17:45:00" });
  assert.equal(normalizeOptionalTime("25:00").ok, false);
  assert.equal(normalizeOptionalTime("morning").ok, false);

  assert.equal(normalizeOptionalDeadline(""), null);
  assert.equal(
    normalizeOptionalDeadline("2026-12-03"),
    "2026-12-03T23:59:59+05:30"
  );
  assert.equal(toIstDateInputValue("2026-12-03T18:29:59+00:00"), "2026-12-03");
  assert.equal(toIstDateInputValue("2026-12-03T23:59:59+05:30"), "2026-12-03");
  assert.equal(toIstDateInputValue("2026-12-03"), "2026-12-03");
  assert.equal(toIstDateInputValue(null), "");
  assert.equal(formatTimeInputValue("06:00:00"), "06:00");
  assert.equal(formatTimeInputValue("18:30:15"), "18:30:15");
  assert.equal(formatTimeInputValue(null), "");
});

test("verifyLocalAdminCredentials validates configured or default admin ID and password", () => {
  const prevEmail = process.env.LOCAL_ADMIN_EMAIL;
  const prevPass = process.env.LOCAL_ADMIN_PASSWORD;
  try {
    delete process.env.LOCAL_ADMIN_EMAIL;
    delete process.env.LOCAL_ADMIN_PASSWORD;
    assert.equal(verifyLocalAdminCredentials("mahabala@2020", "KAGGADU TREKKING"), true);
    assert.equal(verifyLocalAdminCredentials("MAHABALA@2020", "wrong"), false);

    process.env.LOCAL_ADMIN_EMAIL = "Admin@Kaggadu.com";
    process.env.LOCAL_ADMIN_PASSWORD = "CustomPass!2026";
    assert.equal(verifyLocalAdminCredentials("admin@kaggadu.com", "CustomPass!2026"), true);
    assert.equal(verifyLocalAdminCredentials("MAHABALA@2020", "KAGGADU TREKKING"), false);
  } finally {
    if (prevEmail === undefined) delete process.env.LOCAL_ADMIN_EMAIL;
    else process.env.LOCAL_ADMIN_EMAIL = prevEmail;
    if (prevPass === undefined) delete process.env.LOCAL_ADMIN_PASSWORD;
    else process.env.LOCAL_ADMIN_PASSWORD = prevPass;
  }
});

test("weekend event helpers prioritize upcoming published weekend events", () => {
  assert.equal(isWeekendEvent("2026-12-12", "2026-12-13"), true); // Sat-Sun
  assert.equal(isWeekendEvent("2026-12-11", "2026-12-13"), true); // Fri-Sun spans weekend
  assert.equal(isWeekendEvent("2026-12-08", "2026-12-09"), false); // Tue-Wed
  assert.deepEqual(getNextWeekendRange("2026-12-07"), {
    start_date: "2026-12-12",
    end_date: "2026-12-13",
  });

  const makeEvent = (
    id: string,
    start_date: string,
    end_date: string | null,
    status: EventRecord["status"] = "published"
  ): EventRecord => ({
    id,
    adventure_id: null,
    category: "trek",
    title: `Event ${id}`,
    slug: `event-${id}`,
    short_description: "Short summary",
    description: "Details",
    location: "Western Ghats",
    map_url: null,
    latitude: null,
    longitude: null,
    start_date,
    end_date,
    start_time: null,
    end_time: null,
    price: 2500,
    max_participants: 20,
    registration_deadline: null,
    status,
    registration_instructions: null,
    cover_image_url: null,
    cover_image_alt: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  });

  const picked = pickUpcomingWeekendEvents(
    [
      makeEvent("past", "2026-12-05", "2026-12-06", "published"),
      makeEvent("draft", "2026-12-12", "2026-12-13", "draft"),
      makeEvent("weekday", "2026-12-09", "2026-12-10", "published"),
      makeEvent("wk1", "2026-12-12", "2026-12-13", "published"),
      makeEvent("wk2", "2026-12-19", "2026-12-20", "published"),
      makeEvent("wk3", "2026-12-26", null, "published"),
      makeEvent("wk4", "2026-12-27", null, "published"),
    ],
    "2026-12-07",
    3
  );

  assert.deepEqual(
    picked.map((ev) => ev.id),
    ["wk1", "wk2", "wk3"]
  );
  assert.equal(getEventCoverImageUrl("camping", null), "/images/category-camping.jpg");
  assert.equal(
    getEventCoverImageUrl("camping", "https://example.com/custom.jpg"),
    "https://example.com/custom.jpg"
  );
});

test("isLocalAdminLoginEnabled handles local, hybrid, and Vercel environments", () => {
  const keys = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "LOCAL_ADMIN_EMAIL",
    "LOCAL_ADMIN_PASSWORD",
    "VERCEL",
    "VERCEL_ENV",
  ] as const;
  const prev = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    for (const k of keys) delete process.env[k];
    assert.equal(isLocalAdminLoginEnabled(), true);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    // Local environment with Supabase pulled into .env.local
    assert.equal(isLocalAdminLoginEnabled(), true);

    // Deployed Vercel preview without explicit LOCAL_ADMIN_*
    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    assert.equal(isLocalAdminLoginEnabled(), false);

    // Deployed Vercel production with explicit LOCAL_ADMIN_*
    process.env.VERCEL_ENV = "production";
    process.env.LOCAL_ADMIN_EMAIL = "MAHABALA@2020";
    process.env.LOCAL_ADMIN_PASSWORD = "KAGGADU TREKKING";
    assert.equal(isLocalAdminLoginEnabled(), true);
  } finally {
    for (const k of keys) {
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    }
  }
});
