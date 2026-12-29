"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Compass,
  Calendar,
  HeartHandshake,
  Users,
  ClipboardList,
  MessageSquare,
  Image as ImageIcon,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Download,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Pencil,
  X,
  Bell,
  Tag,
} from "lucide-react";
import type { SmsNotificationStatus } from "@/lib/notifications/sms";
import type { NtfyNotificationStatus } from "@/lib/notifications/ntfy";
import { InstagramIcon } from "@/components/ui/InstagramCta";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  attachBatchSerialNumbers,
  formatBatchSerial,
  formatEventDate,
  formatINR,
  getIstTodayDateString,
} from "@/lib/utils/format";
import { optimizeImageForUpload } from "@/lib/utils/image-optimize";
import {
  EVENT_CATEGORY_LABELS,
  getEventCoverImageUrl,
  getEventSeatAvailability,
  getNextWeekendRange,
  isEventExpired,
  pickUpcomingWeekendEvents,
} from "@/lib/events/weekend";
import { isOfferActive, sortOffers } from "@/lib/offers/helpers";
import type {
  Adventure,
  AdventureCategory,
  CollaborationEnquiry,
  Enquiry,
  EventRecord,
  EventStatus,
  OfferRecord,
  Profile,
  Registration,
  RegistrationStatus,
  TrekLeader,
  VolunteerRegistration,
  WebsiteSettings,
} from "@/types/database";
import {
  AdminEventCard,
  AdventureFormFields,
  EventFormFields,
  InlineEventEditor,
} from "./AdminFormParts";
import { AdminOffersTab } from "./AdminOffersTab";
import {
  EnquiriesTab,
  LeadersTab,
  MediaTab,
  RegistrationsTab,
  SettingsTab,
  VolunteersTab,
} from "./AdminSecondaryTabs";
import {
  adventureDraftToPayload,
  adventureToDraft,
  createEmptyAdventureDraft,
  createEmptyEventDraft,
  createEmptyLeaderDraft,
  createEmptyOfferDraft,
  eventDraftFromAdventure,
  eventRecordToDraft,
  leaderToDraft,
  offerDraftToPayload,
  offerToDraft,
  type AdventureFormDraft,
  type EventFormDraft,
  type LeaderFormDraft,
  type MediaItem,
  type OfferFormDraft,
  type TabId,
} from "./admin-types";

interface AdminDashboardClientProps {
  profile: Profile;
  initialAdventures: Adventure[];
  initialEvents: EventRecord[];
  initialOffers: OfferRecord[];
  initialLeaders: TrekLeader[];
  initialRegistrations: Registration[];
  initialVolunteerRegistrations: VolunteerRegistration[];
  initialEnquiries: Enquiry[];
  initialCollaborations: CollaborationEnquiry[];
  initialSettings: WebsiteSettings;
  smsStatus: SmsNotificationStatus;
  ntfyStatus: NtfyNotificationStatus;
}

const TABS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "adventures", label: "Treks, Trips & Kids", icon: Compass },
  { id: "events", label: "Event Calendar", icon: Calendar },
  { id: "offers", label: "Offer Zone", icon: Tag },
  { id: "volunteers", label: "Volunteers", icon: HeartHandshake },
  { id: "leaders", label: "Trek Leaders", icon: Users },
  { id: "registrations", label: "Registrations", icon: ClipboardList },
  { id: "enquiries", label: "Enquiries", icon: MessageSquare },
  { id: "media", label: "Media Library", icon: ImageIcon },
  { id: "settings", label: "Website Settings", icon: Settings },
];

async function requestJson<T = Record<string, unknown>>(
  input: string,
  init?: RequestInit
): Promise<{ ok: boolean; data: T & { error?: string } }> {
  try {
    const res = await fetch(input, init);
    let data: T & { error?: string } = {} as T & { error?: string };
    try {
      data = (await res.json()) as T & { error?: string };
    } catch {
      data = {
        error: res.ok ? undefined : `Server returned status ${res.status}.`,
      } as T & { error?: string };
    }
    return { ok: res.ok, data };
  } catch {
    return {
      ok: false,
      data: {
        error: "Network error. Please check your connection and try again.",
      } as T & { error?: string },
    };
  }
}

export function AdminDashboardClient({
  profile,
  initialAdventures,
  initialEvents,
  initialOffers,
  initialLeaders,
  initialRegistrations,
  initialVolunteerRegistrations,
  initialEnquiries,
  initialCollaborations,
  initialSettings,
  smsStatus,
  ntfyStatus,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const isAdmin = profile.role === "admin";
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [adventures, setAdventures] = useState(initialAdventures);
  const [events, setEvents] = useState(initialEvents);
  const [offers, setOffers] = useState(initialOffers);
  const [leaders, setLeaders] = useState(initialLeaders);
  const [registrations, setRegistrations] = useState(initialRegistrations);
  const [volRegs, setVolRegs] = useState(initialVolunteerRegistrations);
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [collaborations, setCollaborations] = useState(initialCollaborations);
  const [settings, setSettings] = useState(initialSettings);

  // Filters
  const [advCategoryFilter, setAdvCategoryFilter] = useState<AdventureCategory | "all">("all");
  const [eventListFilter, setEventListFilter] = useState<"all" | "upcoming" | "expired">("all");
  const [regSearch, setRegSearch] = useState("");
  const [regEventFilter, setRegEventFilter] = useState("all");
  const [enqSearch, setEnqSearch] = useState("");

  // Creation & edit forms state
  const [newAdv, setNewAdv] = useState<AdventureFormDraft>(() =>
    createEmptyAdventureDraft()
  );
  const [editingAdvId, setEditingAdvId] = useState<string | null>(null);
  const [editingAdv, setEditingAdv] = useState<AdventureFormDraft | null>(null);

  const [newEvent, setNewEvent] = useState<EventFormDraft>(() =>
    createEmptyEventDraft("published")
  );
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventFormDraft | null>(null);
  const [editingHeroSlot, setEditingHeroSlot] = useState(false);

  const [newLeader, setNewLeader] = useState<LeaderFormDraft>(createEmptyLeaderDraft);
  const [editingLeaderId, setEditingLeaderId] = useState<string | null>(null);
  const [editingLeader, setEditingLeader] = useState<LeaderFormDraft | null>(null);

  const [newOffer, setNewOffer] = useState<OfferFormDraft>(createEmptyOfferDraft);
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [editingOffer, setEditingOffer] = useState<OfferFormDraft | null>(null);

  // Media state with client-side per-folder cache
  const [mediaFolder, setMediaFolder] = useState("treks");
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const mediaCacheRef = useRef<Record<string, MediaItem[]>>({});

  // Independent per-item busy flags so updating one row never blocks others
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const newEventFormRef = useRef<HTMLFormElement | null>(null);
  const newEventTitleRef = useRef<HTMLInputElement | null>(null);
  const newAdvTitleRef = useRef<HTMLInputElement | null>(null);
  const newOfferTitleRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const setItemBusy = useCallback((id: string, busy: boolean) => {
    setBusyIds((prev) => {
      if (busy) return { ...prev, [id]: true };
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  // Stable IST today string computed once per mount
  const today = useMemo(() => getIstTodayDateString(), []);

  const stats = useMemo(
    () => ({
      totalEvents: events.length,
      upcomingEvents: events.filter((e) => e.start_date >= today && e.status === "published")
        .length,
      totalRegistrations: registrations.length,
      pendingEnquiries:
        enquiries.filter((e) => e.status === "new").length +
        collaborations.filter((c) => c.status === "new").length,
      volunteerRegistrations: volRegs.length,
      publishedActivities: adventures.filter((a) => a.is_published).length,
      activeOffers: offers.filter((o) => isOfferActive(o, today)).length,
    }),
    [events, offers, registrations, enquiries, collaborations, volRegs, adventures, today]
  );

  const featuredWeekendEvents = useMemo(
    () => pickUpcomingWeekendEvents(events, today, 3),
    [events, today]
  );

  const featuredEditingEvent = useMemo(
    () =>
      editingEventId &&
      editingEvent &&
      featuredWeekendEvents.some((ev) => ev.id === editingEventId)
        ? featuredWeekendEvents.find((ev) => ev.id === editingEventId) || null
        : null,
    [featuredWeekendEvents, editingEventId, editingEvent]
  );

  const eventFilterCounts = useMemo(() => {
    let upcoming = 0;
    let expired = 0;
    for (const ev of events) {
      if (isEventExpired(ev, today)) expired++;
      else upcoming++;
    }
    return { all: events.length, upcoming, expired };
  }, [events, today]);

  const filteredEvents = useMemo(() => {
    if (eventListFilter === "all") return events;
    return events.filter((ev) => {
      const expired = isEventExpired(ev, today);
      return eventListFilter === "upcoming" ? !expired : expired;
    });
  }, [events, eventListFilter, today]);

  const filteredAdventures = useMemo(
    () =>
      advCategoryFilter === "all"
        ? adventures
        : adventures.filter((a) => a.category === advCategoryFilter),
    [adventures, advCategoryFilter]
  );

  const registrationsWithSerial = useMemo(
    () => attachBatchSerialNumbers(registrations),
    [registrations]
  );

  const volRegsWithSerial = useMemo(
    () => attachBatchSerialNumbers(volRegs),
    [volRegs]
  );

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return registrationsWithSerial.filter((r) => {
      const matchesEvent = regEventFilter === "all" || r.event_id === regEventFilter;
      const matchesQ =
        !q ||
        r.full_name.toLowerCase().includes(q) ||
        r.reference_code.toLowerCase().includes(q) ||
        (formatBatchSerial(r.batch_serial_number) || "").toLowerCase().includes(q) ||
        r.mobile.includes(q);
      return matchesEvent && matchesQ;
    });
  }, [registrationsWithSerial, regSearch, regEventFilter]);

  const handleSignOut = useCallback(async () => {
    if (submittingAction === "sign-out") return;
    setSubmittingAction("sign-out");
    await Promise.all([
      requestJson("/api/admin/local-logout", { method: "POST" }),
      isSupabaseConfigured() ? createClient().auth.signOut() : Promise.resolve(),
    ]);
    router.replace("/admin/login");
  }, [router, submittingAction]);

  const prepareAddTrek = useCallback(() => {
    setNewAdv((prev) => ({
      ...createEmptyAdventureDraft(prev.category || "trek"),
      is_published: true,
    }));
    setActiveTab("adventures");
    requestAnimationFrame(() => {
      newAdvTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      newAdvTitleRef.current?.focus();
    });
  }, []);

  const prepareAddWeekendEvent = useCallback(() => {
    const { start_date, end_date } = getNextWeekendRange(today);
    setNewEvent({
      ...createEmptyEventDraft("published"),
      start_date,
      end_date,
    });
    setActiveTab("events");
    showToast("ok", "Ready to add an upcoming event. Next weekend dates pre-filled.");
    requestAnimationFrame(() => {
      newEventFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      newEventTitleRef.current?.focus();
    });
  }, [today, showToast]);

  const prepareAddOffer = useCallback(() => {
    setNewOffer(createEmptyOfferDraft());
    setActiveTab("offers");
    requestAnimationFrame(() => {
      newOfferTitleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      newOfferTitleRef.current?.focus();
    });
  }, []);

  const scheduleFromAdventure = useCallback(
    (adv: Adventure) => {
      const range = getNextWeekendRange(today);
      setNewEvent(eventDraftFromAdventure(adv, range));
      setActiveTab("events");
      showToast("ok", `Pre-filled "${adv.title}" with next weekend dates. Review & Create Event.`);
      requestAnimationFrame(() => {
        newEventFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    },
    [today, showToast]
  );

  // Media helpers with client-side folder caching
  const loadMedia = useCallback(
    async (folder: string, force = false) => {
      setMediaFolder(folder);
      if (!force && mediaCacheRef.current[folder]) {
        setMediaItems(mediaCacheRef.current[folder]);
        return;
      }
      setMediaLoading(true);
      const { ok, data } = await requestJson<{ items: MediaItem[] }>(
        `/api/admin/media?folder=${encodeURIComponent(folder)}`
      );
      setMediaLoading(false);
      if (ok) {
        const items = data.items || [];
        mediaCacheRef.current[folder] = items;
        setMediaItems(items);
      } else {
        showToast("err", data.error || "Failed to load media.");
      }
    },
    [showToast]
  );

  const uploadImageToField = useCallback(
    async (
      file: File,
      folder: string,
      fieldKey: string,
      onSuccess: (publicUrl: string) => void
    ) => {
      if (uploadingField) return;
      setUploadingField(fieldKey);
      const optimized = await optimizeImageForUpload(file);
      const fd = new FormData();
      fd.append("file", optimized.file);
      fd.append("folder", folder);
      const { ok, data } = await requestJson<{ path: string; publicUrl: string }>(
        "/api/admin/media",
        { method: "POST", body: fd }
      );
      setUploadingField(null);
      if (!ok) {
        showToast("err", data.error || "Image upload failed.");
        return;
      }
      // Keep folder cache in sync if already loaded.
      if (mediaCacheRef.current[folder]) {
        mediaCacheRef.current[folder] = [
          { name: optimized.file.name, path: data.path, publicUrl: data.publicUrl },
          ...mediaCacheRef.current[folder],
        ];
      }
      onSuccess(data.publicUrl);
      showToast(
        "ok",
        optimized.wasCompressed
          ? `Optimized & uploaded as WebP (${Math.round(optimized.finalBytes / 1024)} KB).`
          : "Image uploaded."
      );
    },
    [uploadingField, showToast]
  );

  const uploadMedia = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || uploadingField) return;
      setUploadingField("media");
      const optimized = await optimizeImageForUpload(file);
      const fd = new FormData();
      fd.append("file", optimized.file);
      fd.append("folder", mediaFolder);
      const { ok, data } = await requestJson<{ path: string; publicUrl: string }>(
        "/api/admin/media",
        { method: "POST", body: fd }
      );
      setUploadingField(null);
      e.target.value = "";
      if (!ok) {
        showToast("err", data.error || "Upload failed.");
        return;
      }
      const added: MediaItem = {
        name: optimized.file.name,
        path: data.path,
        publicUrl: data.publicUrl,
      };
      setMediaItems((prev) => {
        const next = [added, ...prev];
        mediaCacheRef.current[mediaFolder] = next;
        return next;
      });
      showToast(
        "ok",
        optimized.wasCompressed
          ? `Optimized & uploaded as WebP (${Math.round(optimized.finalBytes / 1024)} KB).`
          : "Image uploaded."
      );
    },
    [mediaFolder, uploadingField, showToast]
  );

  const deleteMedia = useCallback(
    async (path: string) => {
      let snapshot: MediaItem[] = [];
      setMediaItems((prev) => {
        snapshot = prev;
        const next = prev.filter((m) => m.path !== path);
        mediaCacheRef.current[mediaFolder] = next;
        return next;
      });
      setItemBusy(path, true);
      const { ok, data } = await requestJson(
        `/api/admin/media?path=${encodeURIComponent(path)}`,
        { method: "DELETE" }
      );
      setItemBusy(path, false);
      if (!ok) {
        mediaCacheRef.current[mediaFolder] = snapshot;
        setMediaItems(snapshot);
        showToast("err", data.error || "Delete failed.");
        return;
      }
      showToast("ok", "Media deleted.");
    },
    [mediaFolder, setItemBusy, showToast]
  );

  const copyMediaUrl = useCallback(
    async (url: string) => {
      try {
        await navigator.clipboard.writeText(url);
        showToast("ok", "Image URL copied.");
      } catch {
        showToast("err", "Unable to copy URL in this browser.");
      }
    },
    [showToast]
  );

  // Adventure CRUD (single-step creation with optional Event schedule)
  async function createAdventure(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("adventure");
    const hasDate = Boolean(newAdv.start_date.trim());
    const { ok, data } = await requestJson<{
      item: Adventure;
      scheduledEvent?: EventRecord | null;
      eventError?: string;
      warning?: string;
    }>("/api/admin/adventures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adventureDraftToPayload(newAdv, false, isAdmin, hasDate)),
    });
    setSubmittingAction(null);
    if (!ok) {
      showToast("err", data.error || "Failed to create activity.");
      return;
    }

    setAdventures((prev) => [data.item, ...prev]);
    if (data.scheduledEvent) {
      const createdEv = data.scheduledEvent;
      setEvents((prev) =>
        [...prev, createdEv].sort((a, b) => a.start_date.localeCompare(b.start_date))
      );
    }
    setNewAdv(createEmptyAdventureDraft(newAdv.category));

    if (data.eventError) {
      showToast(
        "err",
        `Activity created, but date failed to schedule: ${data.eventError}`
      );
    } else if (data.warning) {
      showToast("ok", data.warning);
    } else if (data.scheduledEvent) {
      showToast(
        "ok",
        `${data.item.title} ${data.item.is_published ? "published" : "saved"} & added to Event Calendar!`
      );
    } else {
      showToast(
        "ok",
        `${data.item.title} ${data.item.is_published ? "published" : "saved as draft"}.`
      );
    }
  }

  const startEditingAdventure = useCallback(
    (item: Adventure) => {
      if (editingAdvId === item.id) {
        setEditingAdvId(null);
        setEditingAdv(null);
        return;
      }
      setEditingAdvId(item.id);
      setEditingAdv(adventureToDraft(item));
    },
    [editingAdvId]
  );

  async function saveAdventureEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAdvId || !editingAdv || submittingAction) return;
    const targetId = editingAdvId;
    setSubmittingAction("adventure-edit");
    const { ok, data } = await requestJson<{ item: Adventure }>("/api/admin/adventures", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: targetId,
        ...adventureDraftToPayload(editingAdv, true, isAdmin),
      }),
    });
    setSubmittingAction(null);
    if (!ok) {
      showToast("err", data.error || "Failed to update activity.");
      return;
    }
    setAdventures((prev) => prev.map((a) => (a.id === targetId ? data.item : a)));
    setEditingAdvId(null);
    setEditingAdv(null);
    showToast("ok", "Activity updated.");
  }

  const toggleAdventurePublish = useCallback(
    async (item: Adventure) => {
      const nextPublished = !item.is_published;
      // Optimistic update for instant feedback
      setAdventures((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, is_published: nextPublished } : a))
      );
      if (editingAdvId === item.id) {
        setEditingAdv((prev) => (prev ? { ...prev, is_published: nextPublished } : prev));
      }
      setItemBusy(item.id, true);
      const { ok, data } = await requestJson<{ item: Adventure }>("/api/admin/adventures", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, is_published: nextPublished }),
      });
      setItemBusy(item.id, false);
      if (!ok) {
        setAdventures((prev) =>
          prev.map((a) => (a.id === item.id ? { ...a, is_published: item.is_published } : a))
        );
        if (editingAdvId === item.id) {
          setEditingAdv((prev) =>
            prev ? { ...prev, is_published: item.is_published } : prev
          );
        }
        showToast("err", data.error || "Update failed.");
        return;
      }
      setAdventures((prev) => prev.map((a) => (a.id === item.id ? data.item : a)));
      showToast(
        "ok",
        `${item.title} ${data.item.is_published ? "published" : "moved to draft"}.`
      );
    },
    [editingAdvId, setItemBusy, showToast]
  );

  const deleteAdventure = useCallback(
    async (id: string) => {
      let snapshot: Adventure[] = [];
      setAdventures((prev) => {
        snapshot = prev;
        return prev.filter((a) => a.id !== id);
      });
      setItemBusy(id, true);
      const { ok, data } = await requestJson(
        `/api/admin/adventures?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      setItemBusy(id, false);
      if (!ok) {
        setAdventures(snapshot);
        showToast("err", data.error || "Failed to delete activity.");
        return;
      }
      if (editingAdvId === id) {
        setEditingAdvId(null);
        setEditingAdv(null);
      }
      showToast("ok", "Activity deleted.");
    },
    [editingAdvId, setItemBusy, showToast]
  );

  // Event CRUD
  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("event");
    const eventPayload = isAdmin
      ? newEvent
      : { ...newEvent, instagram_highlights_url: undefined };
    const { ok, data } = await requestJson<{ item: EventRecord; warning?: string }>(
      "/api/admin/events",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventPayload),
      }
    );
    setSubmittingAction(null);
    if (!ok) {
      showToast("err", data.error || "Failed to create event.");
      return;
    }
    setEvents((prev) =>
      [...prev, data.item].sort((a, b) => a.start_date.localeCompare(b.start_date))
    );
    setNewEvent(createEmptyEventDraft("published"));
    showToast("ok", data.warning || "Event created.");
  }

  const startEditingEvent = useCallback(
    (ev: EventRecord, fromHeroSlot = false) => {
      if (editingEventId === ev.id && editingHeroSlot === fromHeroSlot) {
        setEditingEventId(null);
        setEditingEvent(null);
        setEditingHeroSlot(false);
        return;
      }
      setEditingEventId(ev.id);
      setEditingEvent(eventRecordToDraft(ev));
      setEditingHeroSlot(fromHeroSlot);
    },
    [editingEventId, editingHeroSlot]
  );

  const cancelEditingEvent = useCallback(() => {
    setEditingEventId(null);
    setEditingEvent(null);
    setEditingHeroSlot(false);
  }, []);

  const handleStartEditListEvent = useCallback(
    (targetEv: EventRecord) => startEditingEvent(targetEv, false),
    [startEditingEvent]
  );

  const saveEventEdit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingEventId || !editingEvent || submittingAction) return;
      const targetId = editingEventId;
      setSubmittingAction("event-edit");
      const eventEditPayload = isAdmin
        ? { id: targetId, ...editingEvent }
        : { id: targetId, ...editingEvent, instagram_highlights_url: undefined };
      const { ok, data } = await requestJson<{
        item: EventRecord;
        omittedColumns?: string[];
        warning?: string;
      }>("/api/admin/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eventEditPayload),
      });
      setSubmittingAction(null);
      if (!ok) {
        showToast("err", data.error || "Failed to update event.");
        return;
      }
      setEvents((prev) =>
        prev
          .map((ev) =>
            ev.id === targetId
              ? { ...data.item, registered_count: ev.registered_count }
              : ev
          )
          .sort((a, b) => a.start_date.localeCompare(b.start_date))
      );
      setEditingEventId(null);
      setEditingEvent(null);
      setEditingHeroSlot(false);
      showToast("ok", data.warning || "Event updated.");
    },
    [editingEventId, editingEvent, submittingAction, isAdmin, showToast]
  );

  const updateEventStatus = useCallback(
    async (id: string, status: EventStatus) => {
      let prevStatus: EventStatus | null = null;
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id === id) {
            prevStatus = ev.status;
            return { ...ev, status };
          }
          return ev;
        })
      );
      if (editingEventId === id) {
        setEditingEvent((prev) => (prev ? { ...prev, status } : prev));
      }
      setItemBusy(id, true);
      const { ok, data } = await requestJson<{ item: EventRecord }>("/api/admin/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      setItemBusy(id, false);
      if (!ok) {
        if (prevStatus) {
          const rollback = prevStatus;
          setEvents((prev) =>
            prev.map((ev) => (ev.id === id ? { ...ev, status: rollback } : ev))
          );
          if (editingEventId === id) {
            setEditingEvent((prev) => (prev ? { ...prev, status: rollback } : prev));
          }
        }
        showToast("err", data.error || "Status update failed.");
        return;
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === id ? { ...data.item, registered_count: ev.registered_count } : ev
        )
      );
      showToast("ok", "Event status updated.");
    },
    [editingEventId, setItemBusy, showToast]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      let snapshot: EventRecord[] = [];
      setEvents((prev) => {
        snapshot = prev;
        return prev.filter((ev) => ev.id !== id);
      });
      setItemBusy(id, true);
      const { ok, data } = await requestJson(
        `/api/admin/events?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      setItemBusy(id, false);
      if (!ok) {
        setEvents(snapshot);
        showToast(
          "err",
          data.error || "Cannot delete event (may have linked registrations)."
        );
        return;
      }
      if (editingEventId === id) {
        setEditingEventId(null);
        setEditingEvent(null);
      }
      showToast("ok", "Event deleted.");
    },
    [editingEventId, setItemBusy, showToast]
  );

  // Leader CRUD
  const createLeader = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submittingAction) return;
      setSubmittingAction("leader");
      const { ok, data } = await requestJson<{ item: TrekLeader }>(
        "/api/admin/trek-leaders",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: newLeader.full_name,
            specialisation: newLeader.specialisation,
            experience: newLeader.experience,
            bio: newLeader.bio,
            avatar_url: newLeader.avatar_url,
            is_published: newLeader.is_published,
          }),
        }
      );
      setSubmittingAction(null);
      if (!ok) {
        showToast("err", data.error || "Failed to create leader.");
        return;
      }
      setLeaders((prev) => [...prev, data.item]);
      setNewLeader(createEmptyLeaderDraft());
      showToast("ok", "Leader profile added.");
    },
    [newLeader, submittingAction, showToast]
  );

  const startEditingLeader = useCallback(
    (leader: TrekLeader) => {
      if (editingLeaderId === leader.id) {
        setEditingLeaderId(null);
        setEditingLeader(null);
        return;
      }
      setEditingLeaderId(leader.id);
      setEditingLeader(leaderToDraft(leader));
    },
    [editingLeaderId]
  );

  const cancelEditingLeader = useCallback(() => {
    setEditingLeaderId(null);
    setEditingLeader(null);
  }, []);

  const saveLeaderEdit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingLeaderId || !editingLeader || submittingAction) return;
      const targetId = editingLeaderId;
      setSubmittingAction("leader-edit");
      const { ok, data } = await requestJson<{ item: TrekLeader }>(
        "/api/admin/trek-leaders",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: targetId, ...editingLeader }),
        }
      );
      setSubmittingAction(null);
      if (!ok) {
        showToast("err", data.error || "Failed to update leader.");
        return;
      }
      setLeaders((prev) =>
        prev
          .map((l) => (l.id === targetId ? data.item : l))
          .sort((a, b) => a.sort_order - b.sort_order)
      );
      setEditingLeaderId(null);
      setEditingLeader(null);
      showToast("ok", "Leader profile updated.");
    },
    [editingLeaderId, editingLeader, submittingAction, showToast]
  );

  const toggleLeaderPublish = useCallback(
    async (leader: TrekLeader) => {
      const nextPublished = !leader.is_published;
      setLeaders((prev) =>
        prev.map((l) => (l.id === leader.id ? { ...l, is_published: nextPublished } : l))
      );
      setItemBusy(leader.id, true);
      const { ok, data } = await requestJson<{ item: TrekLeader }>(
        "/api/admin/trek-leaders",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: leader.id, is_published: nextPublished }),
        }
      );
      setItemBusy(leader.id, false);
      if (!ok) {
        setLeaders((prev) =>
          prev.map((l) =>
            l.id === leader.id ? { ...l, is_published: leader.is_published } : l
          )
        );
        showToast("err", data.error || "Update failed.");
        return;
      }
      setLeaders((prev) => prev.map((l) => (l.id === leader.id ? data.item : l)));
      showToast("ok", "Leader visibility updated.");
    },
    [setItemBusy, showToast]
  );

  const deleteLeader = useCallback(
    async (id: string) => {
      let snapshot: TrekLeader[] = [];
      setLeaders((prev) => {
        snapshot = prev;
        return prev.filter((l) => l.id !== id);
      });
      setItemBusy(id, true);
      const { ok, data } = await requestJson(
        `/api/admin/trek-leaders?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      setItemBusy(id, false);
      if (!ok) {
        setLeaders(snapshot);
        showToast("err", data.error || "Failed to delete leader.");
        return;
      }
      if (editingLeaderId === id) {
        setEditingLeaderId(null);
        setEditingLeader(null);
      }
      showToast("ok", "Leader deleted.");
    },
    [editingLeaderId, setItemBusy, showToast]
  );

  const uploadLeaderPhoto = useCallback(
    async (file: File, leaderId?: string) => {
      if (uploadingField) return;
      setUploadingField(leaderId || "leader-new");
      const optimized = await optimizeImageForUpload(file);
      const fd = new FormData();
      fd.append("file", optimized.file);
      fd.append("folder", "leaders");
      const { ok, data } = await requestJson<{ publicUrl: string }>(
        "/api/admin/media",
        { method: "POST", body: fd }
      );
      if (!ok) {
        setUploadingField(null);
        showToast("err", data.error || "Photo upload failed.");
        return;
      }

      if (!leaderId) {
        setUploadingField(null);
        setNewLeader((prev) => ({ ...prev, avatar_url: data.publicUrl }));
        showToast("ok", "Trek guide photo uploaded.");
        return;
      }

      const patch = await requestJson<{ item: TrekLeader }>("/api/admin/trek-leaders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leaderId, avatar_url: data.publicUrl }),
      });
      setUploadingField(null);
      if (!patch.ok) {
        showToast("err", patch.data.error || "Failed to update leader photo.");
        return;
      }
      setLeaders((prev) => prev.map((l) => (l.id === leaderId ? patch.data.item : l)));
      if (editingLeaderId === leaderId) {
        setEditingLeader((prev) =>
          prev ? { ...prev, avatar_url: patch.data.item.avatar_url || "" } : prev
        );
      }
      showToast("ok", "Trek guide photo updated.");
    },
    [editingLeaderId, uploadingField, showToast]
  );

  // Optimistic Registration & Enquiry status updates
  const updateRegistration = useCallback(
    async (
      id: string,
      updates: { status?: RegistrationStatus; internal_notes?: string },
      type: "standard" | "volunteer" = "standard"
    ) => {
      let prevVol: VolunteerRegistration | undefined;
      let prevReg: Registration | undefined;
      if (type === "volunteer") {
        setVolRegs((prev) =>
          prev.map((r) => {
            if (r.id === id) {
              prevVol = r;
              return { ...r, ...updates };
            }
            return r;
          })
        );
      } else {
        setRegistrations((prev) =>
          prev.map((r) => {
            if (r.id === id) {
              prevReg = r;
              return { ...r, ...updates };
            }
            return r;
          })
        );
      }

      setItemBusy(id, true);
      const { ok, data } = await requestJson<{ item: Registration | VolunteerRegistration }>(
        "/api/admin/registrations",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, type, ...updates }),
        }
      );
      setItemBusy(id, false);
      if (!ok) {
        if (type === "volunteer" && prevVol) {
          const rollback = prevVol;
          setVolRegs((prev) => prev.map((r) => (r.id === id ? rollback : r)));
        } else if (type === "standard" && prevReg) {
          const rollback = prevReg;
          setRegistrations((prev) => prev.map((r) => (r.id === id ? rollback : r)));
        }
        showToast("err", data.error || "Failed to update registration.");
        return;
      }
      if (type === "volunteer") {
        setVolRegs((prev) =>
          prev.map((r) =>
            r.id === id
              ? { ...r, status: data.item.status, internal_notes: data.item.internal_notes }
              : r
          )
        );
      } else {
        setRegistrations((prev) =>
          prev.map((r) =>
            r.id === id
              ? { ...r, status: data.item.status, internal_notes: data.item.internal_notes }
              : r
          )
        );
      }
      showToast("ok", "Registration updated.");
    },
    [setItemBusy, showToast]
  );

  const updateEnquiry = useCallback(
    async (
      id: string,
      kind: "general" | "collaboration",
      updates: { status?: string; internal_notes?: string }
    ) => {
      let prevCollab: CollaborationEnquiry | undefined;
      let prevEnq: Enquiry | undefined;
      if (kind === "collaboration") {
        setCollaborations((prev) =>
          prev.map((c) => {
            if (c.id === id) {
              prevCollab = c;
              return { ...c, ...updates } as CollaborationEnquiry;
            }
            return c;
          })
        );
      } else {
        setEnquiries((prev) =>
          prev.map((e) => {
            if (e.id === id) {
              prevEnq = e;
              return { ...e, ...updates } as Enquiry;
            }
            return e;
          })
        );
      }

      setItemBusy(id, true);
      const { ok, data } = await requestJson<{ item: Enquiry | CollaborationEnquiry }>(
        "/api/admin/enquiries",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, kind, ...updates }),
        }
      );
      setItemBusy(id, false);
      if (!ok) {
        if (kind === "collaboration" && prevCollab) {
          const rollback = prevCollab;
          setCollaborations((prev) => prev.map((c) => (c.id === id ? rollback : c)));
        } else if (kind === "general" && prevEnq) {
          const rollback = prevEnq;
          setEnquiries((prev) => prev.map((e) => (e.id === id ? rollback : e)));
        }
        showToast("err", data.error || "Failed to update enquiry.");
        return;
      }
      if (kind === "collaboration") {
        setCollaborations((prev) =>
          prev.map((c) => (c.id === id ? (data.item as CollaborationEnquiry) : c))
        );
      } else {
        setEnquiries((prev) =>
          prev.map((e) => (e.id === id ? (data.item as Enquiry) : e))
        );
      }
      showToast("ok", "Enquiry updated.");
    },
    [setItemBusy, showToast]
  );

  const saveSettings = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submittingAction) return;
      setSubmittingAction("settings");
      const { ok, data } = await requestJson<{ settings: WebsiteSettings }>(
        "/api/admin/settings",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }
      );
      setSubmittingAction(null);
      if (!ok) {
        showToast("err", data.error || "Failed to save settings.");
        return;
      }
      setSettings(data.settings);
      showToast("ok", "Website settings saved.");
    },
    [settings, submittingAction, showToast]
  );

  const downloadExcelWorkbook = useCallback(async () => {
    if (submittingAction === "excel-export") return;
    setSubmittingAction("excel-export");
    try {
      const res = await fetch("/api/admin/contacts-excel", {
        credentials: "include",
      });
      if (!res.ok) {
        showToast("err", "Unable to export Excel workbook.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "kaggadu-contacts.xlsx";
      a.click();
      URL.revokeObjectURL(url);
      showToast("ok", "Excel contacts sheet downloaded.");
    } catch {
      showToast("err", "Network error exporting Excel sheet.");
    } finally {
      setSubmittingAction(null);
    }
  }, [submittingAction, showToast]);

  const scheduleVolunteerDrive = useCallback(() => {
    setNewEvent({ ...createEmptyEventDraft("published"), category: "volunteer" });
    setActiveTab("events");
  }, []);

  // Offer Zone CRUD
  const createOfferItem = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (submittingAction) return;
      setSubmittingAction("offer");
      const { ok, data } = await requestJson<{ item: OfferRecord }>(
        "/api/admin/offers",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(offerDraftToPayload(newOffer)),
        }
      );
      setSubmittingAction(null);
      if (!ok) {
        showToast("err", data.error || "Failed to create offer.");
        return;
      }
      setOffers((prev) => sortOffers([data.item, ...prev]));
      setNewOffer(createEmptyOfferDraft());
      showToast(
        "ok",
        data.item.is_published
          ? "Offer published to the Offer Zone!"
          : "Offer saved as draft."
      );
    },
    [newOffer, submittingAction, showToast]
  );

  const startEditingOffer = useCallback(
    (offer: OfferRecord) => {
      if (editingOfferId === offer.id) {
        setEditingOfferId(null);
        setEditingOffer(null);
        return;
      }
      setEditingOfferId(offer.id);
      setEditingOffer(offerToDraft(offer));
    },
    [editingOfferId]
  );

  const cancelEditingOffer = useCallback(() => {
    setEditingOfferId(null);
    setEditingOffer(null);
  }, []);

  const saveOfferEdit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingOfferId || !editingOffer || submittingAction) return;
      const targetId = editingOfferId;
      setSubmittingAction("offer-edit");
      const { ok, data } = await requestJson<{ item: OfferRecord }>(
        "/api/admin/offers",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: targetId, ...offerDraftToPayload(editingOffer) }),
        }
      );
      setSubmittingAction(null);
      if (!ok) {
        showToast("err", data.error || "Failed to update offer.");
        return;
      }
      setOffers((prev) =>
        sortOffers(prev.map((o) => (o.id === targetId ? data.item : o)))
      );
      setEditingOfferId(null);
      setEditingOffer(null);
      showToast("ok", "Offer updated.");
    },
    [editingOfferId, editingOffer, submittingAction, showToast]
  );

  const toggleOfferPublish = useCallback(
    async (offer: OfferRecord) => {
      const nextPublished = !offer.is_published;
      setOffers((prev) =>
        prev.map((o) =>
          o.id === offer.id ? { ...o, is_published: nextPublished } : o
        )
      );
      setItemBusy(offer.id, true);
      const { ok, data } = await requestJson<{ item: OfferRecord }>(
        "/api/admin/offers",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: offer.id, is_published: nextPublished }),
        }
      );
      setItemBusy(offer.id, false);
      if (!ok) {
        setOffers((prev) =>
          prev.map((o) =>
            o.id === offer.id ? { ...o, is_published: offer.is_published } : o
          )
        );
        showToast("err", data.error || "Update failed.");
        return;
      }
      setOffers((prev) =>
        sortOffers(prev.map((o) => (o.id === offer.id ? data.item : o)))
      );
      showToast(
        "ok",
        data.item.is_published ? "Offer published." : "Offer moved to draft."
      );
    },
    [setItemBusy, showToast]
  );

  const deleteOfferItem = useCallback(
    async (id: string) => {
      let snapshot: OfferRecord[] = [];
      setOffers((prev) => {
        snapshot = prev;
        return prev.filter((o) => o.id !== id);
      });
      setItemBusy(id, true);
      const { ok, data } = await requestJson(
        `/api/admin/offers?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      setItemBusy(id, false);
      if (!ok) {
        setOffers(snapshot);
        showToast("err", data.error || "Failed to delete offer.");
        return;
      }
      if (editingOfferId === id) {
        setEditingOfferId(null);
        setEditingOffer(null);
      }
      showToast("ok", "Offer deleted.");
    },
    [editingOfferId, setItemBusy, showToast]
  );

  const newAdvSubmitLabel = useMemo(() => {
    const noun =
      newAdv.category === "trek"
        ? "Trek"
        : newAdv.category === "trip"
        ? "Trip"
        : newAdv.category === "camping"
        ? "Camp"
        : "Activity";
    if (submittingAction === "adventure") return "Saving...";
    if (newAdv.start_date.trim()) {
      return newAdv.is_published
        ? `Create & Publish ${noun} + Date`
        : `Save Draft ${noun} + Date`;
    }
    return newAdv.is_published ? `Create & Publish ${noun}` : `Save Draft ${noun}`;
  }, [newAdv.category, newAdv.is_published, newAdv.start_date, submittingAction]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A241F]">
      {/* Top Admin Bar */}
      <header className="bg-[#0f291e] text-[#FFFFFF] border-b border-[#0f291e] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <span className="font-editorial text-base sm:text-lg font-semibold truncate">
            Kaggadu Admin
          </span>
          <span className="hidden sm:inline-block rounded-full bg-[#0f291e] px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-[#CBD5CE]">
            {profile.role}
          </span>
        </div>
        <div className="flex items-center gap-2.5 sm:gap-4 text-xs shrink-0">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-[#FAF9F6]/85 hover:text-[#FFFFFF] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden min-[380px]:inline">Back to Site</span>
            <span className="min-[380px]:hidden">Site</span>
          </Link>
          <button
            type="button"
            disabled={submittingAction === "sign-out"}
            onClick={handleSignOut}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#0f291e] px-3 py-1.5 font-semibold hover:bg-[#1A241F]/80 disabled:opacity-50 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {submittingAction === "sign-out" ? "Signing Out..." : "Sign Out"}
          </button>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-5 sm:right-5 z-50 rounded-lg px-4 py-3 text-sm font-medium shadow-md flex items-center gap-2 ${
            toast.type === "ok"
              ? "bg-[#0f291e] text-[#FFFFFF]"
              : "bg-red-700 text-white"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 min-w-0">
          <div className="flex lg:flex-col overflow-x-auto lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-1.5 lg:gap-1 pb-1 lg:pb-0">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    if (t.id === "media" && !mediaCacheRef.current[mediaFolder]) {
                      loadMedia(mediaFolder);
                    }
                  }}
                  className={`shrink-0 whitespace-nowrap lg:w-full min-h-[44px] flex items-center gap-2 lg:gap-3 rounded-lg px-3.5 lg:px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#0f291e] text-[#FFFFFF]"
                      : "bg-[#FFFFFF] lg:bg-transparent border border-[#CBD5CE] lg:border-0 text-[#1A241F] hover:bg-[#CBD5CE]/70"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Panel */}
        <section className="lg:col-span-9 min-w-0 space-y-6">
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
                  Dashboard Overview
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={prepareAddWeekendEvent}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#b8431d] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Upcoming Event
                  </button>
                  <button
                    type="button"
                    onClick={prepareAddOffer}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#b8431d] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#b8431d] hover:bg-[#b8431d] hover:text-[#FFFFFF] transition-colors"
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Offer
                  </button>
                  <button
                    type="button"
                    onClick={prepareAddTrek}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#0f291e] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Trek
                  </button>
                  <button
                    type="button"
                    disabled={submittingAction === "excel-export"}
                    onClick={downloadExcelWorkbook}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A241F] disabled:opacity-60 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {submittingAction === "excel-export"
                      ? "Exporting..."
                      : "Download Contacts Excel (.xlsx)"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(
                  [
                    { label: "Total Events", value: stats.totalEvents, tab: "events" },
                    { label: "Upcoming Published Events", value: stats.upcomingEvents, tab: "events" },
                    { label: "Active Offers", value: stats.activeOffers, tab: "offers" },
                    { label: "Total Registrations", value: stats.totalRegistrations, tab: "registrations" },
                    { label: "Pending Enquiries", value: stats.pendingEnquiries, tab: "enquiries" },
                    { label: "Volunteer Registrations", value: stats.volunteerRegistrations, tab: "volunteers" },
                    { label: "Published Activities", value: stats.publishedActivities, tab: "adventures" },
                  ] as const
                ).map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setActiveTab(card.tab)}
                    className="text-left rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 hover:border-[#0f291e] transition-colors"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
                      {card.label}
                    </p>
                    <p className="font-editorial text-3xl font-semibold text-[#0f291e] mt-2">
                      {card.value}
                    </p>
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Bell className="h-4 w-4 text-[#b8431d]" aria-hidden="true" />
                      <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
                        Booking &amp; Enquiry Notifications (ntfy + SMS)
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                          ntfyStatus.configured
                            ? "bg-[#0f291e] text-[#FFFFFF]"
                            : "bg-[#b8431d]/10 text-[#b8431d] border border-[#b8431d]/25"
                        }`}
                      >
                        {ntfyStatus.configured
                          ? `ntfy Active (${ntfyStatus.topics.length} topic)`
                          : "ntfy Topic Required"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                          smsStatus.configured
                            ? "bg-[#0f291e] text-[#FFFFFF]"
                            : "bg-[#FAF9F6] text-[#526058] border border-[#CBD5CE]"
                        }`}
                      >
                        {smsStatus.configured
                          ? `SMS Active (${smsStatus.provider})`
                          : "SMS Optional"}
                      </span>
                    </div>
                    <p className="text-xs text-[#1A241F]/80">
                      Alert Numbers: <strong>{smsStatus.recipients.join(", ")}</strong> • Triggers on Event Bookings, Volunteer Registrations, Contact Enquiries &amp; Collaborations.
                    </p>
                    {ntfyStatus.configured ? (
                      <p className="text-xs text-[#526058]">
                        ntfy Server: <code className="font-mono text-[#0f291e]">{ntfyStatus.serverUrl}</code> • Subscribe to topic(s){" "}
                        <code className="font-mono text-[#0f291e]">{ntfyStatus.topics.join(", ")}</code> in the ntfy app on both phones.
                      </p>
                    ) : (
                      <p className="text-xs text-[#526058] pt-1">
                        For instant free push alerts on <strong>7760013106</strong> &amp; <strong>9353772729</strong>, install the <strong>ntfy</strong> app, pick a private topic name, and set{" "}
                        <code className="font-mono text-[#0f291e]">NTFY_TOPIC</code> (or{" "}
                        <code className="font-mono text-[#0f291e]">NTFY_TOPICS</code>) in Vercel Environment Variables.
                      </p>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={submittingAction === "test-sms"}
                      onClick={async () => {
                        if (submittingAction) return;
                        setSubmittingAction("test-sms");
                        const { ok, data } = await requestJson<{ error?: string }>(
                          "/api/admin/notifications/test-sms",
                          { method: "POST" }
                        );
                        setSubmittingAction(null);
                        if (!ok) {
                          showToast("err", data.error || "Failed to send test alert.");
                        } else {
                          showToast(
                            "ok",
                            `Test alert sent for ${smsStatus.recipients.join(", ")}.`
                          );
                        }
                      }}
                      className="rounded-md border border-[#0f291e] px-3.5 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] disabled:opacity-50 transition-colors shrink-0"
                    >
                      {submittingAction === "test-sms" ? "Sending..." : "Send Test Alert"}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
                      Homepage Hero: Upcoming Weekend Events (3 Slots)
                    </h2>
                    <p className="text-xs text-[#1A241F]/75 mt-0.5">
                      These upcoming weekend departures appear right below the Hero title on the home page.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prepareAddWeekendEvent}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#b8431d] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Upcoming Event
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("events")}
                      className="rounded-md border border-[#CBD5CE] px-3.5 py-2 text-xs font-semibold text-[#0f291e] hover:border-[#0f291e]"
                    >
                      Manage Calendar
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[0, 1, 2].map((slotIdx) => {
                    const ev = featuredWeekendEvents[slotIdx];
                    if (!ev) {
                      return (
                        <div
                          key={`ov-slot-${slotIdx}`}
                          className="rounded-lg border border-dashed border-[#CBD5CE] bg-[#FAF9F6]/60 p-4 flex flex-col justify-between gap-2"
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#526058]">
                            Weekend Slot {slotIdx + 1} (Empty)
                          </p>
                          <button
                            type="button"
                            onClick={prepareAddWeekendEvent}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f291e] hover:underline self-start"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add Weekend Event
                          </button>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-[#CBD5CE] bg-[#FAF9F6]/50 overflow-hidden flex flex-col"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                          alt={ev.cover_image_alt || ev.title}
                          loading="lazy"
                          decoding="async"
                          className="h-24 w-full object-cover border-b border-[#CBD5CE]"
                        />
                        <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#526058]">
                                Slot {slotIdx + 1} • {EVENT_CATEGORY_LABELS[ev.category]}
                              </span>
                              <span className="text-[11px] text-[#0f291e] font-medium">
                                {formatEventDate(ev.start_date, ev.end_date)}
                              </span>
                            </div>
                            <p className="font-editorial text-base font-semibold text-[#0f291e]">
                              {ev.title}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-xs text-[#1A241F]/75">
                              {formatINR(ev.price)}
                              {getEventSeatAvailability(ev).label
                                ? ` • ${getEventSeatAvailability(ev).label}`
                                : ""}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEventId(ev.id);
                                setEditingEvent(eventRecordToDraft(ev));
                                setEditingHeroSlot(true);
                                setActiveTab("events");
                              }}
                              className="inline-flex items-center gap-1 rounded border border-[#CBD5CE] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#0f291e] hover:border-[#0f291e]"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                              Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ADVENTURES (Single-step Add Trek + optional departure date) */}
          {activeTab === "adventures" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
                  Treks, Trips, Camping &amp; Kids Programs
                </h1>
                <select
                  value={advCategoryFilter}
                  onChange={(e) =>
                    setAdvCategoryFilter(e.target.value as AdventureCategory | "all")
                  }
                  className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
                >
                  <option value="all">All Categories</option>
                  <option value="trek">Treks</option>
                  <option value="trip">Trips</option>
                  <option value="camping">Camping</option>
                  <option value="kids">For Kids</option>
                </select>
              </div>

              <form
                onSubmit={createAdventure}
                className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4"
              >
                <div className="space-y-1">
                  <h2 className="font-editorial text-xl font-semibold text-[#0f291e] flex items-center gap-2">
                    <Plus className="h-4 w-4 text-[#b8431d]" aria-hidden="true" />
                    Add New Trek / Activity
                  </h2>
                  <p className="text-xs text-[#526058]">
                    One step: creates and publishes immediately. Add a departure date below to also list it on the Event Calendar &amp; Homepage.
                  </p>
                </div>
                <AdventureFormFields
                  draft={newAdv}
                  onChange={setNewAdv}
                  uploadKey="adventure"
                  uploadingField={uploadingField}
                  onUploadCover={uploadImageToField}
                  showScheduleSection
                  today={today}
                  titleInputRef={newAdvTitleRef}
                  canEditInstagramHighlights={isAdmin}
                />
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#CBD5CE]/70">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0f291e]">
                    <input
                      type="checkbox"
                      checked={newAdv.is_published}
                      onChange={(e) =>
                        setNewAdv((prev) => ({ ...prev, is_published: e.target.checked }))
                      }
                    />
                    Publish immediately
                  </label>
                  <button
                    type="submit"
                    disabled={submittingAction === "adventure"}
                    className="rounded-md bg-[#b8431d] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
                  >
                    {newAdvSubmitLabel}
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {filteredAdventures.map((item) => {
                  const isEditing = editingAdvId === item.id && editingAdv !== null;
                  const isBusy = Boolean(busyIds[item.id]);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <span className="text-[11px] uppercase font-semibold text-[#526058]">
                            {item.category} • {item.location || "No location"}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-editorial text-lg font-semibold text-[#0f291e]">
                              {item.title}
                            </h3>
                            {item.instagram_highlights_url && (
                              <a
                                href={item.instagram_highlights_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full bg-[#b8431d]/10 border border-[#b8431d]/25 px-2 py-0.5 text-[10px] font-semibold text-[#b8431d] hover:underline"
                              >
                                <InstagramIcon className="h-2.5 w-2.5" />
                                IG Highlights
                              </a>
                            )}
                          </div>
                          <p className="text-xs text-[#1A241F]/75">
                            {formatINR(item.price)} • {item.duration || "Duration N/A"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => scheduleFromAdventure(item)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#b8431d]/40 bg-[#b8431d]/5 px-2.5 py-1.5 text-xs font-semibold text-[#b8431d] hover:bg-[#b8431d] hover:text-[#FFFFFF] transition-colors disabled:opacity-50"
                          >
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            Schedule Date
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEditingAdventure(item)}
                            aria-label={
                              isEditing ? `Close editor for ${item.title}` : `Edit ${item.title}`
                            }
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              isEditing
                                ? "border-[#0f291e] bg-[#0f291e] text-[#FFFFFF]"
                                : "border-[#CBD5CE] text-[#0f291e] hover:border-[#0f291e] hover:bg-[#FAF9F6]"
                            }`}
                          >
                            {isEditing ? (
                              <>
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                                Close
                              </>
                            ) : (
                              <>
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => toggleAdventurePublish(item)}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                              item.is_published
                                ? "bg-[#0f291e] text-[#FFFFFF]"
                                : "border border-[#CBD5CE] text-[#1A241F]"
                            }`}
                          >
                            {item.is_published ? "Published" : "Draft (Publish)"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => deleteAdventure(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="rounded-md p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isEditing && editingAdv && (
                        <form
                          onSubmit={saveAdventureEdit}
                          className="border-t border-[#CBD5CE] pt-4 space-y-4"
                        >
                          <AdventureFormFields
                            draft={editingAdv}
                            onChange={(updater) =>
                              setEditingAdv((prev) => (prev ? updater(prev) : prev))
                            }
                            uploadKey={`adventure-edit-${item.id}`}
                            uploadingField={uploadingField}
                            onUploadCover={uploadImageToField}
                            showExtendedFields
                            canEditInstagramHighlights={isAdmin}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="inline-flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={editingAdv.is_published}
                                onChange={(e) =>
                                  setEditingAdv((prev) =>
                                    prev ? { ...prev, is_published: e.target.checked } : prev
                                  )
                                }
                              />
                              Published on site
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAdvId(null);
                                  setEditingAdv(null);
                                }}
                                className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1A241F] hover:bg-[#FAF9F6]"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={submittingAction === "adventure-edit"}
                                className="rounded-md bg-[#b8431d] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
                              >
                                {submittingAction === "adventure-edit"
                                  ? "Saving..."
                                  : "Save Changes"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* EVENTS CALENDAR */}
          {activeTab === "events" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
                  Event Calendar Management
                </h1>
                <button
                  type="button"
                  onClick={prepareAddWeekendEvent}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#b8431d] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#963414] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Upcoming Event
                </button>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-[#0f291e]/25 p-6 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
                    Live on Home Page Below Hero Title
                  </p>
                  <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
                    Upcoming Weekend Events (3 Hero Slots)
                  </h2>
                  <p className="text-xs text-[#1A241F]/75">
                    Edit any featured weekend event inline or add a new published weekend event below to update the 3 Hero cards.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[0, 1, 2].map((slotIdx) => {
                    const ev = featuredWeekendEvents[slotIdx];
                    if (!ev) {
                      return (
                        <div
                          key={`hero-slot-empty-${slotIdx}`}
                          className="rounded-lg border border-dashed border-[#CBD5CE] bg-[#FAF9F6]/60 p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#526058]">
                              Weekend Slot {slotIdx + 1}
                            </span>
                            <p className="text-sm font-medium text-[#1A241F]/80">
                              No weekend event assigned yet
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={prepareAddWeekendEvent}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f291e] hover:underline self-start"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add Weekend Event
                          </button>
                        </div>
                      );
                    }
                    const isHeroEditing =
                      editingHeroSlot && editingEventId === ev.id && editingEvent !== null;
                    return (
                      <div
                        key={`hero-slot-${ev.id}`}
                        className="rounded-lg border border-[#CBD5CE] bg-[#FAF9F6]/50 overflow-hidden flex flex-col justify-between"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                          alt={ev.cover_image_alt || ev.title}
                          loading="lazy"
                          decoding="async"
                          className="h-24 w-full object-cover border-b border-[#CBD5CE]"
                        />
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#526058]">
                                Slot {slotIdx + 1} • {EVENT_CATEGORY_LABELS[ev.category]}
                              </span>
                              <span className="rounded bg-[#0f291e]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0f291e]">
                                {ev.status.replace(/_/g, " ")}
                              </span>
                            </div>
                            <h3 className="font-editorial text-base font-semibold text-[#0f291e]">
                              {ev.title}
                            </h3>
                            <p className="text-xs text-[#1A241F]/75">
                              {formatEventDate(ev.start_date, ev.end_date)} • {ev.location}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#CBD5CE]">
                            <span className="text-xs font-semibold text-[#0f291e]">
                              {formatINR(ev.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => startEditingEvent(ev, true)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                isHeroEditing
                                  ? "border-[#0f291e] bg-[#0f291e] text-[#FFFFFF]"
                                  : "border-[#CBD5CE] bg-[#FFFFFF] text-[#0f291e] hover:border-[#0f291e]"
                              }`}
                            >
                              {isHeroEditing ? (
                                <>
                                  <X className="h-3 w-3" aria-hidden="true" />
                                  Close
                                </>
                              ) : (
                                <>
                                  <Pencil className="h-3 w-3" aria-hidden="true" />
                                  Edit
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {editingHeroSlot && featuredEditingEvent && editingEvent && (
                  <InlineEventEditor
                    editingEvent={editingEvent}
                    setEditingEvent={setEditingEvent}
                    onSaveEdit={saveEventEdit}
                    onCancelEdit={cancelEditingEvent}
                    adventures={adventures}
                    uploadKey={`hero-event-edit-${featuredEditingEvent.id}`}
                    uploadingField={uploadingField}
                    submittingAction={submittingAction}
                    onUploadCover={uploadImageToField}
                    canEditInstagramHighlights={isAdmin}
                  />
                )}
              </div>

              <form
                ref={newEventFormRef}
                onSubmit={createEvent}
                className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4"
              >
                <div className="space-y-1">
                  <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
                    Schedule New Event
                  </h2>
                  <p className="text-xs text-[#526058]">
                    Select an existing Trek / Activity to auto-fill its details, or enter a standalone event.
                  </p>
                </div>
                <EventFormFields
                  draft={newEvent}
                  onChange={setNewEvent}
                  adventures={adventures}
                  uploadKey="event"
                  uploadingField={uploadingField}
                  onUploadCover={uploadImageToField}
                  canEditInstagramHighlights={isAdmin}
                  titleInputRef={newEventTitleRef}
                />
                <div className="flex items-center justify-between">
                  <select
                    value={newEvent.status}
                    onChange={(e) =>
                      setNewEvent((prev) => ({
                        ...prev,
                        status: e.target.value as EventStatus,
                      }))
                    }
                    className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="fully_booked">Fully Booked</option>
                    <option value="registration_closed">Registration Closed</option>
                  </select>
                  <button
                    type="submit"
                    disabled={submittingAction === "event"}
                    className="rounded-md bg-[#b8431d] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
                  >
                    {submittingAction === "event" ? "Creating..." : "Create Event"}
                  </button>
                </div>
              </form>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
                    All Scheduled Events ({events.length})
                  </h2>
                  <div
                    className="flex items-center gap-2"
                    role="group"
                    aria-label="Filter scheduled events"
                  >
                    {(
                      [
                        { id: "all", label: `All (${eventFilterCounts.all})` },
                        { id: "upcoming", label: `Upcoming (${eventFilterCounts.upcoming})` },
                        { id: "expired", label: `Expired (${eventFilterCounts.expired})` },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setEventListFilter(opt.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          eventListFilter === opt.id
                            ? "bg-[#0f291e] text-[#FFFFFF]"
                            : "bg-[#FFFFFF] text-[#1A241F] border border-[#CBD5CE] hover:border-[#0f291e]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredEvents.map((ev) => (
                    <AdminEventCard
                      key={ev.id}
                      ev={ev}
                      today={today}
                      isEditing={
                        !editingHeroSlot && editingEventId === ev.id && editingEvent !== null
                      }
                      editingEvent={editingEvent}
                      setEditingEvent={setEditingEvent}
                      onStartEdit={handleStartEditListEvent}
                      onCancelEdit={cancelEditingEvent}
                      onSaveEdit={saveEventEdit}
                      onStatusChange={updateEventStatus}
                      onDelete={deleteEvent}
                      adventures={adventures}
                      isBusy={Boolean(busyIds[ev.id])}
                      submittingAction={submittingAction}
                      uploadingField={uploadingField}
                      onUploadCover={uploadImageToField}
                      canEditInstagramHighlights={isAdmin}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "offers" && (
            <AdminOffersTab
              offers={offers}
              today={today}
              newOffer={newOffer}
              setNewOffer={setNewOffer}
              editingOfferId={editingOfferId}
              editingOffer={editingOffer}
              setEditingOffer={setEditingOffer}
              onCreateOffer={createOfferItem}
              onStartEditOffer={startEditingOffer}
              onCancelEditOffer={cancelEditingOffer}
              onSaveOfferEdit={saveOfferEdit}
              onToggleOfferPublish={toggleOfferPublish}
              onDeleteOffer={deleteOfferItem}
              onUploadCover={uploadImageToField}
              busyIds={busyIds}
              submittingAction={submittingAction}
              uploadingField={uploadingField}
              titleInputRef={newOfferTitleRef}
            />
          )}

          {activeTab === "volunteers" && (
            <VolunteersTab
              events={events}
              volRegsWithSerial={volRegsWithSerial}
              today={today}
              editingHeroSlot={editingHeroSlot}
              editingEventId={editingEventId}
              editingEvent={editingEvent}
              setEditingEvent={setEditingEvent}
              onStartEditEvent={handleStartEditListEvent}
              onCancelEditEvent={cancelEditingEvent}
              onSaveEditEvent={saveEventEdit}
              onEventStatusChange={updateEventStatus}
              onDeleteEvent={deleteEvent}
              onScheduleVolunteerDrive={scheduleVolunteerDrive}
              adventures={adventures}
              busyIds={busyIds}
              submittingAction={submittingAction}
              uploadingField={uploadingField}
              onUploadCover={uploadImageToField}
              canEditInstagramHighlights={isAdmin}
              onDownloadExcel={downloadExcelWorkbook}
              onUpdateRegistration={updateRegistration}
            />
          )}

          {activeTab === "leaders" && (
            <LeadersTab
              leaders={leaders}
              newLeader={newLeader}
              setNewLeader={setNewLeader}
              editingLeaderId={editingLeaderId}
              editingLeader={editingLeader}
              setEditingLeader={setEditingLeader}
              onCreateLeader={createLeader}
              onStartEditLeader={startEditingLeader}
              onCancelEditLeader={cancelEditingLeader}
              onSaveLeaderEdit={saveLeaderEdit}
              onToggleLeaderPublish={toggleLeaderPublish}
              onDeleteLeader={deleteLeader}
              onUploadLeaderPhoto={uploadLeaderPhoto}
              onUploadCover={uploadImageToField}
              busyIds={busyIds}
              submittingAction={submittingAction}
              uploadingField={uploadingField}
            />
          )}

          {activeTab === "registrations" && (
            <RegistrationsTab
              events={events}
              filteredRegistrations={filteredRegistrations}
              regSearch={regSearch}
              setRegSearch={setRegSearch}
              regEventFilter={regEventFilter}
              setRegEventFilter={setRegEventFilter}
              busyIds={busyIds}
              submittingAction={submittingAction}
              onDownloadExcel={downloadExcelWorkbook}
              onUpdateRegistration={updateRegistration}
            />
          )}

          {activeTab === "enquiries" && (
            <EnquiriesTab
              enquiries={enquiries}
              collaborations={collaborations}
              enqSearch={enqSearch}
              setEnqSearch={setEnqSearch}
              busyIds={busyIds}
              submittingAction={submittingAction}
              onDownloadExcel={downloadExcelWorkbook}
              onUpdateEnquiry={updateEnquiry}
            />
          )}

          {activeTab === "media" && (
            <MediaTab
              mediaFolder={mediaFolder}
              mediaItems={mediaItems}
              mediaLoading={mediaLoading}
              uploadingField={uploadingField}
              busyIds={busyIds}
              onLoadMedia={loadMedia}
              onUploadMedia={uploadMedia}
              onDeleteMedia={deleteMedia}
              onCopyUrl={copyMediaUrl}
            />
          )}

          {activeTab === "settings" && (
            <SettingsTab
              settings={settings}
              setSettings={setSettings}
              isAdmin={isAdmin}
              submittingAction={submittingAction}
              uploadingField={uploadingField}
              onSaveSettings={saveSettings}
              onUploadCover={uploadImageToField}
            />
          )}
        </section>
      </div>
    </div>
  );
}
