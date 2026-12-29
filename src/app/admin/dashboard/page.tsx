import { redirect } from "next/navigation";
import { after } from "next/server";
import { getAuthenticatedStaffState } from "@/lib/services/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  archiveConductedEventIds,
  isConductedEvent,
} from "@/lib/events/auto-archive";
import {
  normalizeAdventureRecord,
  normalizeEventRecord,
} from "@/lib/events/instagram-highlights";
import { getSmsNotificationStatus } from "@/lib/notifications/sms";
import { getNtfyNotificationStatus } from "@/lib/notifications/ntfy";
import { getAllOffersForAdmin } from "@/lib/services/offers";
import { readLocalDb } from "@/lib/db/local-store";
import {
  attachBatchSerialNumbers,
  getIstTodayDateString,
} from "@/lib/utils/format";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import type {
  Adventure,
  CollaborationEnquiry,
  Enquiry,
  EventRecord,
  Registration,
  TrekLeader,
  VolunteerRegistration,
  WebsiteSettings,
} from "@/types/database";

export const dynamic = "force-dynamic";

const ACTIVE_BOOKING_STATUSES = new Set(["new", "contacted", "confirmed"]);

function buildEventsWithCountsAndArchive(
  rawEvents: EventRecord[],
  registrations: Array<{ event_id: string; status: string; participants_count: number }>,
  volunteerRegistrations: Array<{ event_id: string; status: string; participants_count: number }>,
  todayIst: string
): { events: EventRecord[]; expiredIds: string[] } {
  const counts = new Map<string, number>();
  for (const row of registrations) {
    if (ACTIVE_BOOKING_STATUSES.has(row.status)) {
      counts.set(row.event_id, (counts.get(row.event_id) || 0) + (row.participants_count || 0));
    }
  }
  for (const row of volunteerRegistrations) {
    if (ACTIVE_BOOKING_STATUSES.has(row.status)) {
      counts.set(row.event_id, (counts.get(row.event_id) || 0) + (row.participants_count || 0));
    }
  }

  const expiredIds: string[] = [];
  const events = rawEvents.map((ev) => {
    const normalized = normalizeEventRecord(ev);
    const shouldArchive = isConductedEvent(normalized, todayIst);
    if (shouldArchive) {
      expiredIds.push(normalized.id);
    }
    return {
      ...normalized,
      status: shouldArchive ? ("draft" as const) : normalized.status,
      registered_count: counts.get(normalized.id) ?? 0,
    };
  });

  return { events, expiredIds };
}

export default async function AdminDashboardPage() {
  const { profile, reason } = await getAuthenticatedStaffState();
  if (!profile) {
    redirect(
      reason === "unauthorized" ? "/admin/login?error=unauthorized" : "/admin/login"
    );
  }

  const todayIst = getIstTodayDateString();
  const supabase = createAdminSupabaseClient();

  if (!supabase) {
    const db = readLocalDb();
    const initialOffers = await getAllOffersForAdmin();
    const eventById = new Map(db.events.map((e) => [e.id, e]));
    const regsWithEvent: Registration[] = attachBatchSerialNumbers(
      db.registrations.map((r) => ({
        ...r,
        event: eventById.get(r.event_id),
      }))
    );
    const volRegsWithEvent: VolunteerRegistration[] = attachBatchSerialNumbers(
      db.volunteer_registrations.map((r) => ({
        ...r,
        event: eventById.get(r.event_id),
      }))
    );

    const { events: initialEventsWithCounts, expiredIds } =
      buildEventsWithCountsAndArchive(
        db.events,
        db.registrations,
        db.volunteer_registrations,
        todayIst
      );

    if (expiredIds.length > 0) {
      after(() => archiveConductedEventIds(expiredIds, { revalidate: false }));
    }

    return (
      <AdminDashboardClient
        profile={profile}
        initialAdventures={db.adventures.map(normalizeAdventureRecord)}
        initialEvents={initialEventsWithCounts}
        initialOffers={initialOffers}
        initialLeaders={db.trek_leaders}
        initialRegistrations={regsWithEvent}
        initialVolunteerRegistrations={volRegsWithEvent}
        initialEnquiries={db.enquiries}
        initialCollaborations={db.collaboration_enquiries}
        initialSettings={db.website_settings}
        smsStatus={getSmsNotificationStatus()}
        ntfyStatus={getNtfyNotificationStatus()}
      />
    );
  }

  const [
    { data: adventures },
    { data: events },
    { data: trekLeaders },
    { data: registrations },
    { data: volunteerRegistrations },
    { data: enquiries },
    { data: collaborations },
    { data: settingsRow },
    initialOffers,
  ] = await Promise.all([
    supabase.from("adventures").select("*").order("created_at", { ascending: false }),
    supabase.from("events").select("*").order("start_date", { ascending: true }),
    supabase.from("trek_leaders").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("registrations")
      .select("*, event:events(id, title, slug, start_date, category, price)")
      .order("created_at", { ascending: false }),
    supabase
      .from("volunteer_registrations")
      .select("*, event:events(id, title, slug, start_date)")
      .order("created_at", { ascending: false }),
    supabase.from("enquiries").select("*").order("created_at", { ascending: false }),
    supabase
      .from("collaboration_enquiries")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("website_settings").select("*").limit(1).maybeSingle(),
    getAllOffersForAdmin(),
  ]);

  const regList = attachBatchSerialNumbers((registrations as Registration[]) || []);
  const volRegList = attachBatchSerialNumbers(
    (volunteerRegistrations as VolunteerRegistration[]) || []
  );

  // Compute seat counts in-memory and archive past events after streaming the response.
  const { events: eventsWithCounts, expiredIds } = buildEventsWithCountsAndArchive(
    (events as EventRecord[]) || [],
    regList,
    volRegList,
    todayIst
  );

  if (expiredIds.length > 0) {
    after(() => archiveConductedEventIds(expiredIds, { revalidate: false }));
  }

  const fallbackSettings = readLocalDb().website_settings;
  const mergedSettings: WebsiteSettings = settingsRow
    ? { ...fallbackSettings, ...(settingsRow as Partial<WebsiteSettings>) }
    : fallbackSettings;

  return (
    <AdminDashboardClient
      profile={profile}
      initialAdventures={((adventures as Adventure[]) || []).map(normalizeAdventureRecord)}
      initialEvents={eventsWithCounts}
      initialOffers={initialOffers}
      initialLeaders={(trekLeaders as TrekLeader[]) || []}
      initialRegistrations={regList}
      initialVolunteerRegistrations={volRegList}
      initialEnquiries={(enquiries as Enquiry[]) || []}
      initialCollaborations={(collaborations as CollaborationEnquiry[]) || []}
      initialSettings={mergedSettings}
      smsStatus={getSmsNotificationStatus()}
      ntfyStatus={getNtfyNotificationStatus()}
    />
  );
}
