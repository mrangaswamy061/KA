import { redirect } from "next/navigation";
import { getAuthenticatedStaffProfile } from "@/lib/services/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getWebsiteSettings } from "@/lib/services/public-data";
import { attachEventBookingCounts } from "@/lib/services/event-enrichment";
import { syncConductedEventsToDraft } from "@/lib/events/auto-archive";
import {
  normalizeAdventureRecord,
  normalizeEventRecord,
} from "@/lib/events/instagram-highlights";
import { getSmsNotificationStatus } from "@/lib/notifications/sms";
import { getNtfyNotificationStatus } from "@/lib/notifications/ntfy";
import { readLocalDb } from "@/lib/db/local-store";
import { attachBatchSerialNumbers } from "@/lib/utils/format";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import type {
  Adventure,
  CollaborationEnquiry,
  Enquiry,
  EventRecord,
  Registration,
  TrekLeader,
  VolunteerRegistration,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const profile = await getAuthenticatedStaffProfile();
  if (!profile) {
    redirect("/admin/login");
  }

  await syncConductedEventsToDraft({ force: true, revalidate: false });

  const supabase = createAdminSupabaseClient();
  if (!supabase) {
    const db = readLocalDb();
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

    const initialEventsWithCounts = await attachEventBookingCounts(
      db.events.map(normalizeEventRecord)
    );

    return (
      <AdminDashboardClient
        profile={profile}
        initialAdventures={db.adventures.map(normalizeAdventureRecord)}
        initialEvents={initialEventsWithCounts}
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
    settings,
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
    getWebsiteSettings(),
  ]);

  const eventsWithCounts = await attachEventBookingCounts(
    ((events as EventRecord[]) || []).map(normalizeEventRecord)
  );

  return (
    <AdminDashboardClient
      profile={profile}
      initialAdventures={((adventures as Adventure[]) || []).map(normalizeAdventureRecord)}
      initialEvents={eventsWithCounts}
      initialLeaders={(trekLeaders as TrekLeader[]) || []}
      initialRegistrations={attachBatchSerialNumbers(
        (registrations as Registration[]) || []
      )}
      initialVolunteerRegistrations={attachBatchSerialNumbers(
        (volunteerRegistrations as VolunteerRegistration[]) || []
      )}
      initialEnquiries={(enquiries as Enquiry[]) || []}
      initialCollaborations={(collaborations as CollaborationEnquiry[]) || []}
      initialSettings={settings}
      smsStatus={getSmsNotificationStatus()}
      ntfyStatus={getNtfyNotificationStatus()}
    />
  );
}
