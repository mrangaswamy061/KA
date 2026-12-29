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
  attachBatchSerialNumbers,
  calculateBookingPaymentSplit,
  escapeHtml,
  extractItineraryFromDescription,
  formatBatchSerial,
  formatTimeInputValue,
  parseItineraryPoints,
  splitItineraryPointClarity,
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
  filterUpcomingEvents,
  getEventCoverImageUrl,
  getEventSeatAvailability,
  getNextWeekendRange,
  isEventExpired,
  isWeekendEvent,
  pickUpcomingWeekendEvents,
  resolveEventBookingDetails,
} from "../events/weekend.ts";
import {
  executeWithOptionalColumnFallback,
  extractMissingOptionalColumn,
  isOptionalColumnKnownMissing,
} from "../supabase/schema-fallback.ts";
import {
  filterActiveOffers,
  formatOfferValidUntil,
  isOfferActive,
  isOfferExpired,
  sanitizeOfferCtaUrl,
  sanitizeOfferImageUrl,
  validateOfferCreatePayload,
  validateOfferPatchPayload,
} from "../offers/helpers.ts";
import {
  encodeHighlightsWithInstagramFallback,
  normalizeInstagramHighlightsUrl,
  splitHighlightsAndInstagramUrl,
} from "../events/instagram-highlights.ts";
import {
  DEFAULT_ADMIN_SMS_NUMBERS,
  formatBookingSmsText,
  formatEnquirySmsText,
  getSmsNotificationStatus,
  resolveAdminSmsRecipients,
  resolveBookingSmsRecipients,
  sendAdminSmsAlert,
} from "../notifications/sms.ts";
import {
  getNtfyNotificationStatus,
  resolveNtfyTopics,
  sendAdminNtfyAlert,
} from "../notifications/ntfy.ts";
import {
  damerauLevenshtein,
  matchesFuzzyQuery,
  rankBestMatches,
} from "../utils/fuzzy.ts";
import {
  buildAdventureJsonLd,
  buildEventJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  getSiteBaseUrl,
} from "../seo/metadata.ts";
import type { Adventure, EventRecord, WebsiteSettings } from "../../types/database.ts";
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

test("isEventExpired and filterUpcomingEvents auto-hide expired and completed events", () => {
  const sample = (
    id: string,
    start_date: string,
    end_date: string | null,
    status: EventRecord["status"]
  ): EventRecord => ({
    id,
    adventure_id: null,
    category: "trek",
    title: id,
    slug: id,
    short_description: "",
    description: "",
    location: "",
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

  const events = [
    sample("past", "2026-12-05", "2026-12-06", "published"),
    sample("ongoing-today", "2026-12-06", "2026-12-07", "published"),
    sample("completed", "2026-12-12", "2026-12-13", "completed"),
    sample("future", "2026-12-19", "2026-12-20", "published"),
  ];

  assert.equal(isEventExpired(events[0], "2026-12-07"), true);
  assert.equal(isEventExpired(events[1], "2026-12-07"), false);
  assert.equal(isEventExpired(events[2], "2026-12-07"), true);

  const upcoming = filterUpcomingEvents(events, "2026-12-07");
  assert.deepEqual(
    upcoming.map((e) => e.id),
    ["ongoing-today", "future"]
  );
});

test("getEventSeatAvailability and resolveEventBookingDetails avoid fabricated defaults", () => {
  assert.deepEqual(
    getEventSeatAvailability({
      max_participants: 20,
      registered_count: 14,
      status: "published",
    }),
    {
      hasCapacityLimit: true,
      maxParticipants: 20,
      bookedCount: 14,
      remainingSeats: 6,
      isFull: false,
      label: "6 of 20 seats left",
    }
  );

  assert.equal(
    getEventSeatAvailability({
      max_participants: null,
      registered_count: undefined,
      status: "published",
    }).label,
    null
  );

  const linkedAdventure: Adventure = {
    id: "adv-1",
    category: "trek",
    title: "Kudremukh",
    slug: "kudremukh",
    short_description: "",
    description: "",
    location: "Chikmagalur",
    difficulty: "Moderate",
    distance: "20 km",
    duration: "2 Days / 1 Night",
    elevation: "1,894 m",
    price: 3499,
    age_requirement: "14+",
    fitness_requirements: "Basic cardio stamina",
    highlights: ["Shola trails"],
    itinerary: [{ day: "Day 1", title: "Summit", description: "Peak hike" }],
    inclusions: ["Forest permit"],
    exclusions: ["Personal gear"],
    safety_guidelines: "Wear grip shoes",
    facilities: null,
    accommodation_info: null,
    travel_arrangements: null,
    supervision_info: null,
    cover_image_url: null,
    cover_image_alt: null,
    is_published: true,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };

  const resolved = resolveEventBookingDetails(
    {
      id: "ev-1",
      adventure_id: "adv-1",
      category: "trek",
      title: "Kudremukh Batch",
      slug: "kudremukh-batch",
      short_description: "",
      description: "",
      location: "Chikmagalur",
      map_url: null,
      latitude: null,
      longitude: null,
      start_date: "2026-12-12",
      end_date: "2026-12-13",
      start_time: null,
      end_time: null,
      price: 3499,
      max_participants: 20,
      registration_deadline: null,
      status: "published",
      registration_instructions: null,
      cover_image_url: null,
      cover_image_alt: null,
      created_at: "2026-12-01T00:00:00Z",
      updated_at: "2026-12-01T00:00:00Z",
    },
    linkedAdventure
  );
  assert.equal(resolved.difficulty, "Moderate");
  assert.equal(resolved.duration, "2 Days / 1 Night");
  assert.equal(resolved.fitnessRequirements, "Basic cardio stamina");
  assert.deepEqual(resolved.inclusions, ["Forest permit"]);
  assert.equal(resolved.itinerary.length, 1);

  assert.equal(
    extractMissingOptionalColumn(
      "Could not find the 'fitness_requirements' column of 'adventures' in the schema cache"
    ),
    "fitness_requirements"
  );
  assert.equal(extractMissingOptionalColumn("Unknown error"), null);

  const meta = buildPageMetadata({
    title: "Treks",
    description: "Explore treks",
    canonicalPath: "/treks",
    imageUrl: "/images/category-treks.jpg",
  });
  assert.equal(meta.alternates?.canonical, "/treks");
  assert.equal(meta.openGraph?.title, "Treks");

  const settings = {
    site_name: "Kaggadu Adventures",
    office_location: "Western Ghats",
    seo_default_description: "Discover Western Ghats",
    instagram_url: "",
    google_review_url: "",
    contact_phone: "7760013106",
    contact_email: "kaggadu.com",
  } as WebsiteSettings;

  const tripLd = buildAdventureJsonLd(linkedAdventure, [], settings, "https://www.kaggadu.com");
  assert.ok(Array.isArray(tripLd["@graph"]));

  const orgLd = buildOrganizationJsonLd(settings, "https://www.kaggadu.com");
  const orgGraph = orgLd["@graph"] as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(orgGraph) && orgGraph.length === 2);
  assert.equal(orgGraph[1]["@type"], "WebSite");
  assert.equal(orgGraph[1].url, "https://www.kaggadu.com");
  assert.ok(getSiteBaseUrl().length > 0);

  const eventLd = buildEventJsonLd(
    {
      ...linkedAdventure,
      adventure_id: "adv-1",
      map_url: null,
      latitude: null,
      longitude: null,
      start_date: "2026-12-12",
      end_date: "2026-12-13",
      start_time: null,
      end_time: null,
      max_participants: 20,
      registration_deadline: null,
      status: "published",
      registration_instructions: null,
    } as EventRecord,
    settings,
    "https://www.kaggadu.com",
    {
      hasCapacityLimit: true,
      maxParticipants: 20,
      bookedCount: 5,
      remainingSeats: 15,
      isFull: false,
      label: "15 of 20 seats left",
    }
  );
  assert.ok(Array.isArray(eventLd["@graph"]));
});

test("Instagram Highlights URL normalizer and fallback marker stay clean", () => {
  assert.deepEqual(normalizeInstagramHighlightsUrl(""), { ok: true, value: null });
  assert.deepEqual(normalizeInstagramHighlightsUrl("  "), { ok: true, value: null });
  assert.deepEqual(
    normalizeInstagramHighlightsUrl("www.instagram.com/s/aGlnaGxpZ2h0OjE3ODk="),
    { ok: true, value: "https://www.instagram.com/s/aGlnaGxpZ2h0OjE3ODk=" }
  );
  assert.deepEqual(
    normalizeInstagramHighlightsUrl("https://instagram.com/stories/highlights/17912345/"),
    { ok: true, value: "https://instagram.com/stories/highlights/17912345/" }
  );
  assert.equal(normalizeInstagramHighlightsUrl("javascript:alert(1)").ok, false);
  assert.equal(normalizeInstagramHighlightsUrl("https://example.com/trek").ok, false);

  const encoded = encodeHighlightsWithInstagramFallback(
    ["Shola forest trail", "Sunrise viewpoint", "__ig_highlights_url__:https://instagram.com/old"],
    "https://www.instagram.com/s/new123"
  );
  assert.deepEqual(encoded, [
    "Shola forest trail",
    "Sunrise viewpoint",
    "__ig_highlights_url__:https://www.instagram.com/s/new123",
  ]);

  const splitFallback = splitHighlightsAndInstagramUrl(encoded);
  assert.deepEqual(splitFallback.highlights, ["Shola forest trail", "Sunrise viewpoint"]);
  assert.equal(splitFallback.instagramHighlightsUrl, "https://www.instagram.com/s/new123");

  const splitExplicitPriority = splitHighlightsAndInstagramUrl(
    encoded,
    "https://www.instagram.com/reel/override/"
  );
  assert.deepEqual(splitExplicitPriority.highlights, ["Shola forest trail", "Sunrise viewpoint"]);
  assert.equal(
    splitExplicitPriority.instagramHighlightsUrl,
    "https://www.instagram.com/reel/override/"
  );

  const mockAdventure = {
    id: "adv-ig-1",
    highlights: ["Sunrise peak"],
    instagram_highlights_url: "https://www.instagram.com/s/adventure-highlight",
    itinerary: [],
    inclusions: [],
    exclusions: [],
  } as unknown as Adventure;

  const mockEvent = {
    id: "ev-ig-1",
    highlights: [],
    instagram_highlights_url: null,
    itinerary: [],
    inclusions: [],
    exclusions: [],
  } as unknown as EventRecord;

  assert.equal(
    resolveEventBookingDetails(mockEvent, mockAdventure).instagramHighlightsUrl,
    "https://www.instagram.com/s/adventure-highlight"
  );
  assert.equal(
    resolveEventBookingDetails(
      { ...mockEvent, instagram_highlights_url: "https://www.instagram.com/s/event-highlight" },
      mockAdventure
    ).instagramHighlightsUrl,
    "https://www.instagram.com/s/event-highlight"
  );
});

test("SMS notifications target 7760013106 and 9353772729 and dispatch cleanly", async () => {
  assert.deepEqual(DEFAULT_ADMIN_SMS_NUMBERS, ["7760013106", "9353772729"]);
  assert.deepEqual(resolveAdminSmsRecipients(undefined), ["7760013106", "9353772729"]);
  assert.deepEqual(
    resolveAdminSmsRecipients("+91 77600 13106, 09353772729, 7760013106, invalid"),
    ["7760013106", "9353772729"]
  );
  assert.deepEqual(resolveAdminSmsRecipients("invalid-only"), ["7760013106", "9353772729"]);

  const bookingText = formatBookingSmsText({
    referenceCode: "KGD-20261218-AB12",
    eventTitle: "Kudremukh Peak Trek",
    eventDate: "2026-12-20",
    fullName: "Arjun Rao",
    mobile: "9876543210",
    participantsCount: 2,
  });
  assert.ok(bookingText.includes("Kaggadu Booking [KGD-20261218-AB12]"));
  assert.ok(bookingText.includes("2 pax"));
  assert.ok(bookingText.length <= 300);

  const enquiryText = formatEnquirySmsText({
    kind: "enquiry",
    fullName: "Meera Nair",
    mobile: "9876543210",
    subjectOrType: "Private Trek Batch",
    message: "Looking to book a batch for 8 people\nnext weekend.",
  });
  assert.ok(enquiryText.includes("Kaggadu Enquiry: Meera Nair (9876543210)"));
  assert.equal(enquiryText.includes("\n"), false);

  const envKeys = [
    "ADMIN_SMS_NUMBERS",
    "FAST2SMS_API_KEY",
    "MSG91_AUTH_KEY",
    "MSG91_TEMPLATE_ID",
    "TWILIO_ACCOUNT_SID",
    "TWILIO_AUTH_TOKEN",
    "TWILIO_FROM_NUMBER",
    "SMS_WEBHOOK_URL",
    "SMS_WEBHOOK_SECRET",
  ] as const;
  const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;

  try {
    for (const k of envKeys) delete process.env[k];
    assert.deepEqual(getSmsNotificationStatus(), {
      configured: false,
      provider: null,
      recipients: ["7760013106", "9353772729"],
    });

    const unconfiguredResult = await sendAdminSmsAlert({
      category: "enquiry",
      message: enquiryText,
    });
    assert.equal(unconfiguredResult.sent, false);
    assert.equal(unconfiguredResult.provider, null);
    assert.deepEqual(unconfiguredResult.recipients, ["7760013106", "9353772729"]);

    const capturedCalls: Array<{ url: string; body: string; headers: Record<string, string> }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedCalls.push({
        url: String(input),
        body: String(init?.body || ""),
        headers: (init?.headers as Record<string, string>) || {},
      });
      return new Response(JSON.stringify({ return: true }), { status: 200 });
    }) as typeof fetch;

    process.env.FAST2SMS_API_KEY = "fast2sms-test-key";
    assert.equal(getSmsNotificationStatus().provider, "fast2sms");

    const fastResult = await sendAdminSmsAlert({
      category: "booking",
      message: bookingText,
    });
    assert.equal(fastResult.sent, true);
    assert.equal(fastResult.provider, "fast2sms");
    assert.equal(capturedCalls.length, 1);
    assert.equal(capturedCalls[0].url, "https://www.fast2sms.com/dev/bulkV2");
    const parsedFastBody = JSON.parse(capturedCalls[0].body) as Record<string, unknown>;
    assert.equal(parsedFastBody.numbers, "7760013106,9353772729");
    assert.equal(parsedFastBody.message, bookingText);
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
});

test("fuzzy matching handles brand, trek, and trail spelling mistakes", () => {
  assert.equal(damerauLevenshtein("kagadu", "kaggadu"), 1);
  assert.equal(damerauLevenshtein("gokrna", "gokarna"), 1);

  assert.equal(
    matchesFuzzyQuery("kudremukh", ["Kudremukha Peak Trek", "Chikkamagaluru"]),
    true
  );
  assert.equal(
    matchesFuzzyQuery("kudremukh treek", ["Kudremukha Peak Trek", "Chikkamagaluru"]),
    true
  );
  assert.equal(
    matchesFuzzyQuery("kuringal", ["Kurinjal Trek", "Kudremukha"]),
    true
  );
  assert.equal(
    matchesFuzzyQuery("gokrna beach", ["Gokarna Beach Trek", "Kumta"]),
    true
  );
  assert.equal(
    matchesFuzzyQuery("kagadu", ["Kaggadu Adventures"]),
    true
  );
  assert.equal(
    matchesFuzzyQuery("everest summit", ["Kurinjal Trek", "Kudremukha"]),
    false
  );

  const ranked = rankBestMatches(
    "kudremkh",
    [
      { title: "Kurinjal Trek" },
      { title: "Kudremukha Peak Trek" },
      { title: "Gokarna Beach Trek" },
    ],
    (x) => x.title
  );
  assert.equal(ranked[0]?.title, "Kudremukha Peak Trek");
});

test("calculateBookingPaymentSplit computes 40% advance and 60% pickup balance", () => {
  assert.equal(calculateBookingPaymentSplit(null, 2), null);
  assert.equal(calculateBookingPaymentSplit(0, 2), null);
  assert.equal(calculateBookingPaymentSplit(-100, 1), null);

  const exact = calculateBookingPaymentSplit(2500, 2);
  assert.deepEqual(exact, {
    unitPrice: 2500,
    participantsCount: 2,
    totalAmount: 5000,
    advancePercent: 40,
    balancePercent: 60,
    advanceAmount: 2000,
    balanceAmount: 3000,
  });

  const odd = calculateBookingPaymentSplit(1499, 1);
  assert.ok(odd);
  assert.equal(odd.totalAmount, 1499);
  assert.equal(odd.advanceAmount, 600);
  assert.equal(odd.balanceAmount, 899);
  assert.equal(odd.advanceAmount + odd.balanceAmount, odd.totalAmount);

  const sms = formatBookingSmsText({
    referenceCode: "KGD-20261223-AB12",
    eventTitle: "Kudremukha Trek",
    eventDate: "2026-12-27",
    fullName: "Aarav",
    mobile: "9876543210",
    participantsCount: 2,
    totalAmount: 5000,
    advanceAmount: 2000,
    balanceAmount: 3000,
  });
  assert.match(sms, /40% Adv Rs\.2000, Pickup Rs\.3000/);
});

test("parseItineraryPoints converts summary and multiline text into bullet points", () => {
  assert.deepEqual(parseItineraryPoints(""), []);
  assert.deepEqual(
    parseItineraryPoints("- Reach base camp\n• Fresh breakfast\n1. Summit trek"),
    ["Reach base camp", "Fresh breakfast", "Summit trek"]
  );
  assert.deepEqual(
    parseItineraryPoints(
      "Reach Mullodi base, breakfast, ascend shola ridges to Kudremukh Peak."
    ),
    [
      "Reach Mullodi base",
      "Breakfast",
      "Ascend shola ridges to Kudremukh Peak",
    ]
  );
});

test("attachBatchSerialNumbers assigns sequential batch-wise serials per event", () => {
  const rows = [
    { id: "r3", event_id: "ev-a", created_at: "2026-12-23T10:00:00Z" },
    { id: "r1", event_id: "ev-a", created_at: "2026-12-21T10:00:00Z" },
    { id: "r2", event_id: "ev-b", created_at: "2026-12-22T10:00:00Z" },
  ];
  const withSerial = attachBatchSerialNumbers(rows);
  const byId = Object.fromEntries(withSerial.map((r) => [r.id, r.batch_serial_number]));
  assert.equal(byId.r1, 1);
  assert.equal(byId.r3, 2);
  assert.equal(byId.r2, 1);
  assert.equal(formatBatchSerial(byId.r1), "#01");
  assert.equal(formatBatchSerial(byId.r3), "#02");
});

test("resolveBookingSmsRecipients always includes 7760013106 and 9353772729", () => {
  assert.deepEqual(resolveBookingSmsRecipients("9876543210"), [
    "7760013106",
    "9353772729",
    "9876543210",
  ]);
  assert.deepEqual(resolveBookingSmsRecipients("9353772729, 7760013106"), [
    "9353772729",
    "7760013106",
  ]);
});

test("ntfy notifications resolve topics and dispatch HTTP push alerts", async () => {
  const ntfyKeys = [
    "NTFY_SERVER_URL",
    "NTFY_TOPIC",
    "NTFY_TOPICS",
    "NTFY_TOPIC_7760013106",
    "NTFY_TOPIC_9353772729",
    "NTFY_TOKEN",
  ] as const;
  const saved = Object.fromEntries(ntfyKeys.map((k) => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;

  try {
    for (const k of ntfyKeys) delete process.env[k];
    assert.equal(getNtfyNotificationStatus().configured, false);

    process.env.NTFY_TOPIC_7760013106 = "kaggadu-alert-1";
    process.env.NTFY_TOPIC_9353772729 = "kaggadu-alert-2";
    assert.deepEqual(resolveNtfyTopics(), ["kaggadu-alert-1", "kaggadu-alert-2"]);

    const calls: Array<{ url: string; body: string; title: string }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      calls.push({
        url: String(input),
        body: String(init?.body || ""),
        title: headers.get("Title") || "",
      });
      return new Response("ok", { status: 200 });
    }) as typeof fetch;

    const res = await sendAdminNtfyAlert({
      title: "New Booking • Trek — ₹1,500 🏔️",
      message: "Test booking body",
    });
    assert.equal(res.sent, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, "https://ntfy.sh/kaggadu-alert-1");
    assert.equal(calls[1].url, "https://ntfy.sh/kaggadu-alert-2");
    assert.equal(calls[0].title, "New Booking - Trek - Rs.1,500");
  } finally {
    globalThis.fetch = originalFetch;
    for (const k of ntfyKeys) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
});

test("extractItineraryFromDescription parses day-by-day description blocks and clarity parts", () => {
  const extracted = extractItineraryFromDescription(
    "day 0:\nNight departure Bangalore .\nday 1:\nVisit Mirjan Fort.( if time permits).\nHave lunch (self sponsored).\nday 2:\nWake up early morning, Freshen up and breakfast.\n& checkout from the campsite."
  );
  assert.equal(extracted.introDescription, "");
  assert.equal(extracted.itinerary.length, 3);
  assert.equal(extracted.itinerary[0].day, "Day 0");
  assert.deepEqual(parseItineraryPoints(extracted.itinerary[1].description), [
    "Visit Mirjan Fort (if time permits)",
    "Have lunch (self sponsored)",
  ]);
  assert.deepEqual(parseItineraryPoints(extracted.itinerary[2].description), [
    "Wake up early morning, Freshen up and breakfast",
    "Checkout from the campsite",
  ]);

  assert.deepEqual(splitItineraryPointClarity("Have lunch (self sponsored)"), {
    primary: "Have lunch",
    note: "(self sponsored)",
  });
});

test("executeWithOptionalColumnFallback caches missing optional columns per table", async () => {
  const tableKey = `test-table-${Date.now()}`;
  let attempts = 0;

  const first = await executeWithOptionalColumnFallback(
    { title: "Test", instagram_highlights_url: "https://instagram.com/s/abc" },
    async (safePayload) => {
      attempts++;
      if ("instagram_highlights_url" in safePayload) {
        return {
          data: null,
          error: {
            message:
              "Could not find the 'instagram_highlights_url' column of 'events' in the schema cache",
          },
        };
      }
      return { data: safePayload, error: null };
    },
    tableKey
  );

  assert.equal(attempts, 2);
  assert.equal(first.error, null);
  assert.deepEqual(first.omittedColumns, ["instagram_highlights_url"]);
  assert.equal(isOptionalColumnKnownMissing(tableKey, "instagram_highlights_url"), true);

  let secondAttempts = 0;
  const second = await executeWithOptionalColumnFallback(
    { title: "Test 2", instagram_highlights_url: "https://instagram.com/s/def" },
    async (safePayload) => {
      secondAttempts++;
      assert.equal("instagram_highlights_url" in safePayload, false);
      return { data: safePayload, error: null };
    },
    tableKey
  );

  assert.equal(secondAttempts, 1);
  assert.equal(second.error, null);
  assert.deepEqual(second.omittedColumns, ["instagram_highlights_url"]);
});

test("offer helpers validate URLs, filter expired/draft offers, and normalize payloads", () => {
  assert.deepEqual(getNextWeekendRange("2026-12-07", 0), {
    start_date: "2026-12-12",
    end_date: "2026-12-13",
  });
  assert.deepEqual(getNextWeekendRange("2026-12-07", 1), {
    start_date: "2026-12-19",
    end_date: "2026-12-20",
  });

  assert.deepEqual(sanitizeOfferCtaUrl("/events"), { ok: true, value: "/events" });
  assert.deepEqual(sanitizeOfferCtaUrl("https://www.kaggadu.com/treks"), {
    ok: true,
    value: "https://www.kaggadu.com/treks",
  });
  assert.equal(sanitizeOfferCtaUrl("//evil.example/path").ok, false);
  assert.equal(sanitizeOfferCtaUrl("javascript:alert(1)").ok, false);

  assert.equal(sanitizeOfferImageUrl("data:image/svg+xml;base64,PHN2Zz4=").ok, false);
  assert.equal(sanitizeOfferImageUrl("data:image/webp;base64,AAAA").ok, true);

  const created = validateOfferCreatePayload({
    title: "Early Bird Deal",
    badge: "early bird",
    coupon_code: " kaggadu 15 ",
    discount_text: "15% OFF",
    original_price: "3,999",
    offer_price: "3399",
    valid_until: "2026-12-31",
    cta_url: "/events",
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.data.coupon_code, "KAGGADU15");
    assert.equal(created.data.original_price, 3999);
    assert.equal(created.data.offer_price, 3399);
    assert.equal(created.data.is_published, true);
  }

  assert.equal(validateOfferCreatePayload({ title: "   " }).ok, false);
  assert.equal(
    validateOfferCreatePayload({ title: "Bad date", valid_until: "31-12-2026" }).ok,
    false
  );
  assert.equal(
    validateOfferCreatePayload({ title: "Neg price", offer_price: "-10" }).ok,
    false
  );
  assert.equal(
    validateOfferPatchPayload({ cta_url: "javascript:void(0)" }).ok,
    false
  );

  assert.equal(isOfferExpired({ valid_until: "2026-12-28" }, "2026-12-29"), true);
  assert.equal(isOfferExpired({ valid_until: "2026-12-29" }, "2026-12-29"), false);
  assert.equal(
    isOfferActive({ is_published: false, valid_until: "2027-01-10" }, "2026-12-29"),
    false
  );
  assert.equal(formatOfferValidUntil("2026-12-31"), "31 Dec 2026");

  const active = filterActiveOffers(
    [
      {
        id: "draft",
        title: "Draft Offer",
        badge: null,
        description: "",
        coupon_code: null,
        discount_text: null,
        original_price: null,
        offer_price: null,
        valid_until: null,
        cta_label: null,
        cta_url: null,
        cover_image_url: null,
        is_published: false,
        sort_order: 0,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "expired",
        title: "Expired Offer",
        badge: null,
        description: "",
        coupon_code: null,
        discount_text: null,
        original_price: null,
        offer_price: null,
        valid_until: "2026-12-20",
        cta_label: null,
        cta_url: null,
        cover_image_url: null,
        is_published: true,
        sort_order: 0,
        created_at: "2026-12-02T00:00:00Z",
        updated_at: "2026-12-02T00:00:00Z",
      },
      {
        id: "live-2",
        title: "Live Second",
        badge: null,
        description: "",
        coupon_code: null,
        discount_text: null,
        original_price: null,
        offer_price: null,
        valid_until: "2027-01-15",
        cta_label: null,
        cta_url: null,
        cover_image_url: null,
        is_published: true,
        sort_order: 2,
        created_at: "2026-12-03T00:00:00Z",
        updated_at: "2026-12-03T00:00:00Z",
      },
      {
        id: "live-1",
        title: "Live First",
        badge: null,
        description: "",
        coupon_code: null,
        discount_text: null,
        original_price: null,
        offer_price: null,
        valid_until: null,
        cta_label: null,
        cta_url: null,
        cover_image_url: null,
        is_published: true,
        sort_order: 1,
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
    ],
    "2026-12-29"
  );
  assert.deepEqual(
    active.map((o) => o.id),
    ["live-1", "live-2"]
  );
});
