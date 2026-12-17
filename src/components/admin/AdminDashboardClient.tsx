"use client";

import { useMemo, useRef, useState } from "react";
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
  Upload,
  Pencil,
  X,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  formatEventDate,
  formatINR,
  formatTimeInputValue,
  toCsv,
  toIstDateInputValue,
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
import type {
  Adventure,
  AdventureCategory,
  CollaborationEnquiry,
  Enquiry,
  EventCategory,
  EventRecord,
  EventStatus,
  ItineraryDay,
  Profile,
  Registration,
  RegistrationStatus,
  TrekLeader,
  VolunteerRegistration,
  WebsiteSettings,
} from "@/types/database";

type TabId =
  | "overview"
  | "adventures"
  | "events"
  | "volunteers"
  | "leaders"
  | "registrations"
  | "enquiries"
  | "media"
  | "settings";

interface EventFormDraft {
  category: EventCategory;
  adventure_id: string;
  title: string;
  slug: string;
  location: string;
  map_url: string;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  registration_deadline: string;
  price: string;
  max_participants: string;
  short_description: string;
  description: string;
  registration_instructions: string;
  cover_image_url: string;
  cover_image_alt: string;
  difficulty: string;
  duration: string;
  fitness_requirements: string;
  status: EventStatus;
}

function createEmptyEventDraft(): EventFormDraft {
  return {
    category: "trek",
    adventure_id: "",
    title: "",
    slug: "",
    location: "",
    map_url: "",
    start_date: "",
    end_date: "",
    start_time: "",
    end_time: "",
    registration_deadline: "",
    price: "",
    max_participants: "",
    short_description: "",
    description: "",
    registration_instructions: "",
    cover_image_url: "",
    cover_image_alt: "",
    difficulty: "",
    duration: "",
    fitness_requirements: "",
    status: "draft",
  };
}

function eventRecordToDraft(ev: EventRecord): EventFormDraft {
  return {
    category: ev.category,
    adventure_id: ev.adventure_id || "",
    title: ev.title,
    slug: ev.slug || "",
    location: ev.location || "",
    map_url: ev.map_url || "",
    start_date: ev.start_date || "",
    end_date: ev.end_date || "",
    start_time: formatTimeInputValue(ev.start_time),
    end_time: formatTimeInputValue(ev.end_time),
    registration_deadline: toIstDateInputValue(ev.registration_deadline),
    price: ev.price === null || ev.price === undefined ? "" : String(ev.price),
    max_participants:
      ev.max_participants === null || ev.max_participants === undefined
        ? ""
        : String(ev.max_participants),
    short_description: ev.short_description || "",
    description: ev.description || "",
    registration_instructions: ev.registration_instructions || "",
    cover_image_url: ev.cover_image_url || "",
    cover_image_alt: ev.cover_image_alt || "",
    difficulty: ev.difficulty || "",
    duration: ev.duration || "",
    fitness_requirements: ev.fitness_requirements || "",
    status: ev.status,
  };
}

function getEventUploadFolder(category: EventCategory): string {
  if (category === "trek") return "treks";
  if (category === "trip") return "trips";
  if (category === "volunteer") return "volunteers";
  if (category === "special") return "general";
  return category;
}

function EventFormFields({
  draft,
  onChange,
  adventures,
  uploadKey,
  uploadingField,
  onUploadCover,
  showExtendedFields = false,
}: {
  draft: EventFormDraft;
  onChange: (updater: (prev: EventFormDraft) => EventFormDraft) => void;
  adventures: Adventure[];
  uploadKey: string;
  uploadingField: string | null;
  onUploadCover: (
    file: File,
    folder: string,
    fieldKey: string,
    onSuccess: (publicUrl: string) => void
  ) => void;
  showExtendedFields?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <select
        value={draft.category}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, category: e.target.value as EventCategory }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      >
        <option value="trek">Trek</option>
        <option value="trip">Trip</option>
        <option value="camping">Camping</option>
        <option value="kids">Kids Program</option>
        <option value="volunteer">Volunteer</option>
        <option value="special">Special Event</option>
      </select>
      <input
        type="text"
        required
        placeholder="Event Title"
        value={draft.title}
        onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
        className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      {showExtendedFields && (
        <input
          type="text"
          placeholder="URL Slug (e.g., kudremukh-winter-batch)"
          value={draft.slug}
          onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
          className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm font-mono"
        />
      )}
      <input
        type="date"
        required
        value={draft.start_date}
        onChange={(e) => onChange((prev) => ({ ...prev, start_date: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="date"
        value={draft.end_date}
        onChange={(e) => onChange((prev) => ({ ...prev, end_date: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Location"
        value={draft.location}
        onChange={(e) => onChange((prev) => ({ ...prev, location: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="number"
        placeholder="Price (INR)"
        value={draft.price}
        onChange={(e) => onChange((prev) => ({ ...prev, price: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="number"
        placeholder="Max Participants"
        value={draft.max_participants}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, max_participants: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Google Maps Link (optional)"
        value={draft.map_url}
        onChange={(e) => onChange((prev) => ({ ...prev, map_url: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Start Time (e.g., 6:00 AM)"
        value={draft.start_time}
        onChange={(e) => onChange((prev) => ({ ...prev, start_time: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="End Time (e.g., 6:00 PM)"
        value={draft.end_time}
        onChange={(e) => onChange((prev) => ({ ...prev, end_time: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <div>
        <label className="block text-[11px] font-medium text-[#52615B] mb-0.5">
          Registration Deadline (optional)
        </label>
        <input
          type="date"
          value={draft.registration_deadline}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, registration_deadline: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-1.5 text-sm"
        />
      </div>
      <select
        value={draft.adventure_id}
        onChange={(e) => onChange((prev) => ({ ...prev, adventure_id: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      >
        <option value="">Link to Activity (optional)</option>
        {adventures.map((adv) => (
          <option key={adv.id} value={adv.id}>
            {adv.title} ({adv.category})
          </option>
        ))}
      </select>
      <div className="sm:col-span-2 flex items-center gap-2">
        <input
          type="text"
          placeholder="Cover Image URL (or upload)"
          value={draft.cover_image_url}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, cover_image_url: e.target.value }))
          }
          className="flex-1 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
        />
        <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-[#3E6B48] px-2.5 py-2 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] shrink-0">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {uploadingField === uploadKey ? "Uploading..." : "Upload"}
          <input
            type="file"
            accept="image/*"
            disabled={uploadingField !== null}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadCover(
                  file,
                  getEventUploadFolder(draft.category),
                  uploadKey,
                  (url) => onChange((prev) => ({ ...prev, cover_image_url: url }))
                );
              }
              e.target.value = "";
            }}
          />
        </label>
        {draft.cover_image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={draft.cover_image_url}
            alt={draft.cover_image_alt || "Event cover preview"}
            className="h-9 w-14 rounded object-cover border border-[#CBD5CE] shrink-0"
          />
        )}
      </div>
      {showExtendedFields && (
        <>
          <input
            type="text"
            placeholder="Cover Image Alt Text (optional)"
            value={draft.cover_image_alt}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, cover_image_alt: e.target.value }))
            }
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Difficulty Override (optional)"
            value={draft.difficulty}
            onChange={(e) => onChange((prev) => ({ ...prev, difficulty: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Duration Override (optional)"
            value={draft.duration}
            onChange={(e) => onChange((prev) => ({ ...prev, duration: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Fitness Requirements Override (optional)"
            value={draft.fitness_requirements}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, fitness_requirements: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
        </>
      )}
      <input
        type="text"
        placeholder="Short description"
        value={draft.short_description}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, short_description: e.target.value }))
        }
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <textarea
        rows={3}
        placeholder="Full event details, reporting time, and instructions"
        value={draft.description}
        onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      {showExtendedFields && (
        <textarea
          rows={2}
          placeholder="Registration instructions (optional)"
          value={draft.registration_instructions}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              registration_instructions: e.target.value,
            }))
          }
          className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
        />
      )}
    </div>
  );
}

function InlineEventEditor({
  editingEvent,
  setEditingEvent,
  onSaveEdit,
  onCancelEdit,
  adventures,
  uploadKey,
  uploadingField,
  submittingAction,
  onUploadCover,
}: {
  editingEvent: EventFormDraft;
  setEditingEvent: React.Dispatch<React.SetStateAction<EventFormDraft | null>>;
  onSaveEdit: (e: React.FormEvent) => void;
  onCancelEdit: () => void;
  adventures: Adventure[];
  uploadKey: string;
  uploadingField: string | null;
  submittingAction: string | null;
  onUploadCover: (
    file: File,
    folder: string,
    fieldKey: string,
    onSuccess: (publicUrl: string) => void
  ) => void;
}) {
  return (
    <form onSubmit={onSaveEdit} className="border-t border-[#CBD5CE] pt-4 space-y-4">
      <EventFormFields
        draft={editingEvent}
        onChange={(updater) =>
          setEditingEvent((prev) => (prev ? updater(prev) : prev))
        }
        adventures={adventures}
        uploadKey={uploadKey}
        uploadingField={uploadingField}
        onUploadCover={onUploadCover}
        showExtendedFields
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={editingEvent.status}
          onChange={(e) =>
            setEditingEvent((prev) =>
              prev ? { ...prev, status: e.target.value as EventStatus } : prev
            )
          }
          className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
        >
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="fully_booked">Fully Booked</option>
          <option value="registration_closed">Registration Closed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1E2421] hover:bg-[#F4F5F2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submittingAction === "event-edit"}
            className="rounded-md bg-[#D96B27] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] disabled:opacity-50 transition-colors"
          >
            {submittingAction === "event-edit" ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}

function AdminEventCard({
  ev,
  today,
  isEditing,
  editingEvent,
  setEditingEvent,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onStatusChange,
  onDelete,
  adventures,
  busyItemId,
  submittingAction,
  uploadingField,
  onUploadCover,
}: {
  ev: EventRecord;
  today: string;
  isEditing: boolean;
  editingEvent: EventFormDraft | null;
  setEditingEvent: React.Dispatch<React.SetStateAction<EventFormDraft | null>>;
  onStartEdit: (ev: EventRecord) => void;
  onCancelEdit: () => void;
  onSaveEdit: (e: React.FormEvent) => void;
  onStatusChange: (id: string, status: EventStatus) => void;
  onDelete: (id: string) => void;
  adventures: Adventure[];
  busyItemId: string | null;
  submittingAction: string | null;
  uploadingField: string | null;
  onUploadCover: (
    file: File,
    folder: string,
    fieldKey: string,
    onSuccess: (publicUrl: string) => void
  ) => void;
}) {
  const seats = getEventSeatAvailability(ev);
  const expired = isEventExpired(ev, today);
  return (
    <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase font-semibold text-[#52615B]">
              {ev.category} • {ev.start_date}
            </span>
            {expired && (
              <span className="rounded-full bg-[#F4F5F2] border border-[#CBD5CE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#52615B]">
                Expired (Hidden Publicly)
              </span>
            )}
            {seats.label && (
              <span className="rounded-full bg-[#3E6B48]/12 border border-[#3E6B48]/30 px-2 py-0.5 text-[10px] font-semibold text-[#1B2E2B]">
                {seats.label}
              </span>
            )}
            {!seats.label && typeof ev.registered_count === "number" && ev.registered_count > 0 && (
              <span className="rounded-full bg-[#F4F5F2] border border-[#CBD5CE] px-2 py-0.5 text-[10px] font-semibold text-[#1B2E2B]">
                {ev.registered_count} booked
              </span>
            )}
          </div>
          <h3 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
            {ev.title}
          </h3>
          <p className="text-xs text-[#1E2421]/75">
            {ev.location} • {formatINR(ev.price)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busyItemId === ev.id}
            onClick={() => onStartEdit(ev)}
            aria-label={isEditing ? `Close editor for ${ev.title}` : `Edit ${ev.title}`}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
              isEditing
                ? "border-[#3E6B48] bg-[#3E6B48] text-[#FFFFFF]"
                : "border-[#CBD5CE] text-[#3E6B48] hover:border-[#3E6B48] hover:bg-[#F4F5F2]"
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
          <select
            value={ev.status}
            disabled={busyItemId === ev.id}
            onChange={(e) => onStatusChange(ev.id, e.target.value as EventStatus)}
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="fully_booked">Fully Booked</option>
            <option value="registration_closed">Registration Closed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button
            type="button"
            disabled={busyItemId === ev.id}
            onClick={() => onDelete(ev.id)}
            aria-label={`Delete ${ev.title}`}
            className="rounded-md p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isEditing && editingEvent && (
        <InlineEventEditor
          editingEvent={editingEvent}
          setEditingEvent={setEditingEvent}
          onSaveEdit={onSaveEdit}
          onCancelEdit={onCancelEdit}
          adventures={adventures}
          uploadKey={`event-edit-${ev.id}`}
          uploadingField={uploadingField}
          submittingAction={submittingAction}
          onUploadCover={onUploadCover}
        />
      )}
    </div>
  );
}

interface LeaderFormDraft {
  full_name: string;
  slug: string;
  specialisation: string;
  experience: string;
  bio: string;
  avatar_url: string;
  avatar_alt: string;
  sort_order: string;
  is_published: boolean;
}

function createEmptyLeaderDraft(): LeaderFormDraft {
  return {
    full_name: "",
    slug: "",
    specialisation: "",
    experience: "",
    bio: "",
    avatar_url: "",
    avatar_alt: "",
    sort_order: "0",
    is_published: true,
  };
}

function leaderToDraft(leader: TrekLeader): LeaderFormDraft {
  return {
    full_name: leader.full_name,
    slug: leader.slug || "",
    specialisation: leader.specialisation || "",
    experience: leader.experience || "",
    bio: leader.bio || "",
    avatar_url: leader.avatar_url || "",
    avatar_alt: leader.avatar_alt || "",
    sort_order: String(leader.sort_order ?? 0),
    is_published: leader.is_published,
  };
}

function LeaderFormFields({
  draft,
  onChange,
  uploadKey,
  uploadingField,
  onUploadAvatar,
  showExtendedFields = false,
}: {
  draft: LeaderFormDraft;
  onChange: (updater: (prev: LeaderFormDraft) => LeaderFormDraft) => void;
  uploadKey: string;
  uploadingField: string | null;
  onUploadAvatar: (
    file: File,
    folder: string,
    fieldKey: string,
    onSuccess: (publicUrl: string) => void
  ) => void;
  showExtendedFields?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <input
        type="text"
        required
        placeholder="Full Name"
        value={draft.full_name}
        onChange={(e) => onChange((prev) => ({ ...prev, full_name: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Specialisation (e.g., High-altitude & First Aid)"
        value={draft.specialisation}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, specialisation: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      {showExtendedFields && (
        <>
          <input
            type="text"
            placeholder="URL Slug (e.g., kaggadu-lead-guide)"
            value={draft.slug}
            onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm font-mono"
          />
          <input
            type="number"
            placeholder="Display Order (0, 1, 2...)"
            value={draft.sort_order}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, sort_order: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
          />
        </>
      )}
      <input
        type="text"
        placeholder="Experience (e.g., 6+ years in Western Ghats)"
        value={draft.experience}
        onChange={(e) => onChange((prev) => ({ ...prev, experience: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          placeholder="Profile Photo URL (or upload)"
          value={draft.avatar_url}
          onChange={(e) => onChange((prev) => ({ ...prev, avatar_url: e.target.value }))}
          className="flex-1 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
        />
        <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-md border border-[#3E6B48] px-3 py-2 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors shrink-0">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {uploadingField === uploadKey ? "Uploading..." : "Upload Photo"}
          <input
            type="file"
            accept="image/*"
            disabled={uploadingField !== null}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadAvatar(file, "leaders", uploadKey, (url) =>
                  onChange((prev) => ({ ...prev, avatar_url: url }))
                );
              }
              e.target.value = "";
            }}
          />
        </label>
        {draft.avatar_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={draft.avatar_url}
            alt={draft.avatar_alt || "Trek guide preview"}
            className="h-9 w-9 rounded-full object-cover border border-[#CBD5CE] shrink-0"
          />
        )}
      </div>
      {showExtendedFields && (
        <input
          type="text"
          placeholder="Photo Alt Text (optional)"
          value={draft.avatar_alt}
          onChange={(e) => onChange((prev) => ({ ...prev, avatar_alt: e.target.value }))}
          className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
        />
      )}
      <textarea
        rows={3}
        placeholder="Biography"
        value={draft.bio}
        onChange={(e) => onChange((prev) => ({ ...prev, bio: e.target.value }))}
        className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
    </div>
  );
}

function getAdventureUploadFolder(category: AdventureCategory): string {
  if (category === "trek") return "treks";
  if (category === "trip") return "trips";
  return category;
}

interface AdventureFormDraft {
  category: AdventureCategory;
  title: string;
  slug: string;
  location: string;
  duration: string;
  difficulty: string;
  distance: string;
  elevation: string;
  price: string;
  age_requirement: string;
  fitness_requirements: string;
  short_description: string;
  description: string;
  safety_guidelines: string;
  facilities: string;
  accommodation_info: string;
  travel_arrangements: string;
  supervision_info: string;
  highlightsText: string;
  inclusionsText: string;
  exclusionsText: string;
  itinerary: ItineraryDay[];
  cover_image_url: string;
  cover_image_alt: string;
  is_published: boolean;
}

function createEmptyAdventureDraft(
  category: AdventureCategory = "trek"
): AdventureFormDraft {
  return {
    category,
    title: "",
    slug: "",
    location: "",
    duration: "",
    difficulty: "",
    distance: "",
    elevation: "",
    price: "",
    age_requirement: "",
    fitness_requirements: "",
    short_description: "",
    description: "",
    safety_guidelines: "",
    facilities: "",
    accommodation_info: "",
    travel_arrangements: "",
    supervision_info: "",
    highlightsText: "",
    inclusionsText: "",
    exclusionsText: "",
    itinerary: [],
    cover_image_url: "",
    cover_image_alt: "",
    is_published: false,
  };
}

function adventureToDraft(item: Adventure): AdventureFormDraft {
  return {
    category: item.category,
    title: item.title,
    slug: item.slug || "",
    location: item.location || "",
    duration: item.duration || "",
    difficulty: item.difficulty || "",
    distance: item.distance || "",
    elevation: item.elevation || "",
    price: item.price === null || item.price === undefined ? "" : String(item.price),
    age_requirement: item.age_requirement || "",
    fitness_requirements: item.fitness_requirements || "",
    short_description: item.short_description || "",
    description: item.description || "",
    safety_guidelines: item.safety_guidelines || "",
    facilities: item.facilities || "",
    accommodation_info: item.accommodation_info || "",
    travel_arrangements: item.travel_arrangements || "",
    supervision_info: item.supervision_info || "",
    highlightsText: (item.highlights || []).join("\n"),
    inclusionsText: (item.inclusions || []).join("\n"),
    exclusionsText: (item.exclusions || []).join("\n"),
    itinerary: Array.isArray(item.itinerary) ? item.itinerary : [],
    cover_image_url: item.cover_image_url || "",
    cover_image_alt: item.cover_image_alt || "",
    is_published: item.is_published,
  };
}

function splitNonEmptyLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function adventureDraftToPayload(
  draft: AdventureFormDraft,
  includeExtended: boolean
): Record<string, unknown> {
  const cleanItinerary = draft.itinerary
    .map((step) => ({
      day: step.day.trim(),
      title: step.title.trim(),
      description: step.description.trim(),
    }))
    .filter((step) => step.day || step.title || step.description);

  const base: Record<string, unknown> = {
    category: draft.category,
    title: draft.title,
    location: draft.location,
    duration: draft.duration,
    difficulty: draft.difficulty,
    distance: draft.distance,
    elevation: draft.elevation,
    price: draft.price,
    age_requirement: draft.age_requirement,
    fitness_requirements: draft.fitness_requirements,
    short_description: draft.short_description,
    description: draft.description,
    highlights: splitNonEmptyLines(draft.highlightsText),
    inclusions: splitNonEmptyLines(draft.inclusionsText),
    exclusions: splitNonEmptyLines(draft.exclusionsText),
    itinerary: cleanItinerary,
    cover_image_url: draft.cover_image_url,
    is_published: draft.is_published,
  };
  if (!includeExtended) return base;
  return {
    ...base,
    slug: draft.slug,
    safety_guidelines: draft.safety_guidelines,
    facilities: draft.facilities,
    accommodation_info: draft.accommodation_info,
    travel_arrangements: draft.travel_arrangements,
    supervision_info: draft.supervision_info,
    cover_image_alt: draft.cover_image_alt,
  };
}

function AdventureFormFields({
  draft,
  onChange,
  uploadKey,
  uploadingField,
  onUploadCover,
  showExtendedFields = false,
}: {
  draft: AdventureFormDraft;
  onChange: (updater: (prev: AdventureFormDraft) => AdventureFormDraft) => void;
  uploadKey: string;
  uploadingField: string | null;
  onUploadCover: (
    file: File,
    folder: string,
    fieldKey: string,
    onSuccess: (publicUrl: string) => void
  ) => void;
  showExtendedFields?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <select
        value={draft.category}
        onChange={(e) =>
          onChange((prev) => ({
            ...prev,
            category: e.target.value as AdventureCategory,
          }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      >
        <option value="trek">Trek</option>
        <option value="trip">Trip</option>
        <option value="camping">Camping</option>
        <option value="kids">For Kids</option>
      </select>
      <input
        type="text"
        required
        placeholder="Title (e.g., Kudremukh Peak Trek)"
        value={draft.title}
        onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
        className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      {showExtendedFields && (
        <input
          type="text"
          placeholder="URL Slug (e.g., kudremukh-peak-ridge-trek)"
          value={draft.slug}
          onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
          className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm font-mono"
        />
      )}
      <input
        type="text"
        placeholder="Location"
        value={draft.location}
        onChange={(e) => onChange((prev) => ({ ...prev, location: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Duration (e.g., 2 Days / 1 Night)"
        value={draft.duration}
        onChange={(e) => onChange((prev) => ({ ...prev, duration: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="number"
        placeholder="Price (INR)"
        value={draft.price}
        onChange={(e) => onChange((prev) => ({ ...prev, price: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Difficulty / Age Eligibility"
        value={draft.difficulty}
        onChange={(e) => onChange((prev) => ({ ...prev, difficulty: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          placeholder="Cover Image URL (or upload)"
          value={draft.cover_image_url}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, cover_image_url: e.target.value }))
          }
          className="flex-1 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
        />
        <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-md border border-[#3E6B48] px-3 py-2 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors shrink-0">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {uploadingField === uploadKey ? "Uploading..." : "Upload Cover"}
          <input
            type="file"
            accept="image/*"
            disabled={uploadingField !== null}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadCover(
                  file,
                  getAdventureUploadFolder(draft.category),
                  uploadKey,
                  (url) => onChange((prev) => ({ ...prev, cover_image_url: url }))
                );
              }
              e.target.value = "";
            }}
          />
        </label>
        {draft.cover_image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={draft.cover_image_url}
            alt={draft.cover_image_alt || "Activity cover preview"}
            className="h-9 w-14 rounded object-cover border border-[#CBD5CE] shrink-0"
          />
        )}
      </div>
      {showExtendedFields && (
        <>
          <input
            type="text"
            placeholder="Distance (e.g., 20 km)"
            value={draft.distance}
            onChange={(e) => onChange((prev) => ({ ...prev, distance: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Elevation (e.g., 1,894 m)"
            value={draft.elevation}
            onChange={(e) => onChange((prev) => ({ ...prev, elevation: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Age Requirement (e.g., 14+ years)"
            value={draft.age_requirement}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, age_requirement: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Cover Image Alt Text (optional)"
            value={draft.cover_image_alt}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, cover_image_alt: e.target.value }))
            }
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
          />
        </>
      )}
      <input
        type="text"
        placeholder="Short editorial summary"
        value={draft.short_description}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, short_description: e.target.value }))
        }
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
      />
      <textarea
        rows={3}
        placeholder="Full description, trail notes, or overview"
        value={draft.description}
        onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Fitness Requirements (e.g., Basic cardio stamina; comfortable walking 12 km)"
        value={draft.fitness_requirements}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, fitness_requirements: e.target.value }))
        }
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
      />
      <textarea
        rows={2}
        placeholder="Highlights (one per line)"
        value={draft.highlightsText}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, highlightsText: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
      />
      <textarea
        rows={2}
        placeholder="Inclusions (one per line)"
        value={draft.inclusionsText}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, inclusionsText: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
      />
      <textarea
        rows={2}
        placeholder="Exclusions (one per line)"
        value={draft.exclusionsText}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, exclusionsText: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
      />
      <div className="sm:col-span-3 rounded-lg border border-[#CBD5CE] bg-[#F4F5F2]/40 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#1B2E2B]">
            Day-by-Day Itinerary ({draft.itinerary.length})
          </span>
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                itinerary: [
                  ...prev.itinerary,
                  {
                    day: `Day ${prev.itinerary.length + 1}`,
                    title: "",
                    description: "",
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded-md border border-[#3E6B48] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
          >
            <Plus className="h-3 w-3" aria-hidden="true" />
            Add Day
          </button>
        </div>
        {draft.itinerary.map((step, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start rounded-md bg-[#FFFFFF] border border-[#CBD5CE] p-2.5"
          >
            <input
              type="text"
              placeholder="Day (e.g., Day 1)"
              value={step.day}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  itinerary: prev.itinerary.map((row, i) =>
                    i === idx ? { ...row, day: e.target.value } : row
                  ),
                }))
              }
              className="sm:col-span-2 rounded border border-[#CBD5CE] px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Segment Title"
              value={step.title}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  itinerary: prev.itinerary.map((row, i) =>
                    i === idx ? { ...row, title: e.target.value } : row
                  ),
                }))
              }
              className="sm:col-span-4 rounded border border-[#CBD5CE] px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Description"
              value={step.description}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  itinerary: prev.itinerary.map((row, i) =>
                    i === idx ? { ...row, description: e.target.value } : row
                  ),
                }))
              }
              className="sm:col-span-5 rounded border border-[#CBD5CE] px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              aria-label={`Remove itinerary row ${idx + 1}`}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  itinerary: prev.itinerary.filter((_, i) => i !== idx),
                }))
              }
              className="sm:col-span-1 rounded p-1.5 text-red-700 hover:bg-red-50 justify-self-end"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      {showExtendedFields && (
        <>
          <input
            type="text"
            placeholder="Safety Guidelines (optional)"
            value={draft.safety_guidelines}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, safety_guidelines: e.target.value }))
            }
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Accommodation Info (optional)"
            value={draft.accommodation_info}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, accommodation_info: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Travel Arrangements (optional)"
            value={draft.travel_arrangements}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, travel_arrangements: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Facilities / Supervision Info (optional)"
            value={draft.facilities}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, facilities: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/60 px-3 py-2 text-sm"
          />
        </>
      )}
    </div>
  );
}

interface AdminDashboardClientProps {
  profile: Profile;
  initialAdventures: Adventure[];
  initialEvents: EventRecord[];
  initialLeaders: TrekLeader[];
  initialRegistrations: Registration[];
  initialVolunteerRegistrations: VolunteerRegistration[];
  initialEnquiries: Enquiry[];
  initialCollaborations: CollaborationEnquiry[];
  initialSettings: WebsiteSettings;
}

export function AdminDashboardClient({
  profile,
  initialAdventures,
  initialEvents,
  initialLeaders,
  initialRegistrations,
  initialVolunteerRegistrations,
  initialEnquiries,
  initialCollaborations,
  initialSettings,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [adventures, setAdventures] = useState(initialAdventures);
  const [events, setEvents] = useState(initialEvents);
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

  // Creation Forms State
  const [newAdv, setNewAdv] = useState<AdventureFormDraft>(() =>
    createEmptyAdventureDraft()
  );
  const [editingAdvId, setEditingAdvId] = useState<string | null>(null);
  const [editingAdv, setEditingAdv] = useState<AdventureFormDraft | null>(null);

  const [newEvent, setNewEvent] = useState<EventFormDraft>(createEmptyEventDraft);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventFormDraft | null>(null);
  const [editingHeroSlot, setEditingHeroSlot] = useState(false);

  const [newLeader, setNewLeader] = useState<LeaderFormDraft>(createEmptyLeaderDraft);
  const [editingLeaderId, setEditingLeaderId] = useState<string | null>(null);
  const [editingLeader, setEditingLeader] = useState<LeaderFormDraft | null>(null);

  // Media State
  const [mediaFolder, setMediaFolder] = useState("treks");
  const [mediaItems, setMediaItems] = useState<
    Array<{ name: string; path: string; publicUrl: string }>
  >([]);
  const [mediaLoadedFolder, setMediaLoadedFolder] = useState<string | null>(null);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const newEventFormRef = useRef<HTMLFormElement | null>(null);

  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }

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
          error: res.ok
            ? undefined
            : `Server returned status ${res.status}.`,
        } as T & { error?: string };
      }
      return { ok: res.ok, data };
    } catch {
      return {
        ok: false,
        data: { error: "Network error. Please check your connection and try again." } as T & {
          error?: string;
        },
      };
    }
  }

  async function handleSignOut() {
    if (submittingAction === "sign-out") return;
    setSubmittingAction("sign-out");
    await Promise.all([
      requestJson("/api/admin/local-logout", { method: "POST" }),
      isSupabaseConfigured() ? createClient().auth.signOut() : Promise.resolve(),
    ]);
    router.replace("/admin/login");
    router.refresh();
  }

  // Overview stats
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const stats = useMemo(
    () => ({
      totalEvents: events.length,
      upcomingEvents: events.filter(
        (e) => e.start_date >= today && e.status === "published"
      ).length,
      totalRegistrations: registrations.length,
      pendingEnquiries:
        enquiries.filter((e) => e.status === "new").length +
        collaborations.filter((c) => c.status === "new").length,
      volunteerRegistrations: volRegs.length,
      publishedActivities: adventures.filter((a) => a.is_published).length,
    }),
    [events, registrations, enquiries, collaborations, volRegs, adventures, today]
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

  function prepareAddWeekendEvent() {
    const { start_date, end_date } = getNextWeekendRange(today);
    setNewEvent({
      ...createEmptyEventDraft(),
      start_date,
      end_date,
      status: "published",
    });
    setActiveTab("events");
    showToast("ok", "Next weekend dates filled. Enter event details below to add.");
    requestAnimationFrame(() => {
      newEventFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  // Adventure CRUD
  async function createAdventure(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("adventure");
    const { ok, data } = await requestJson<{ item: Adventure }>("/api/admin/adventures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adventureDraftToPayload(newAdv, false)),
    });
    setSubmittingAction(null);
    if (!ok) return showToast("err", data.error || "Failed to create activity.");
    setAdventures([data.item, ...adventures]);
    setNewAdv(createEmptyAdventureDraft(newAdv.category));
    showToast("ok", "Activity created.");
  }

  function startEditingAdventure(item: Adventure) {
    if (editingAdvId === item.id) {
      setEditingAdvId(null);
      setEditingAdv(null);
      return;
    }
    setEditingAdvId(item.id);
    setEditingAdv(adventureToDraft(item));
  }

  async function saveAdventureEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingAdvId || !editingAdv || submittingAction) return;
    setSubmittingAction("adventure-edit");
    const { ok, data } = await requestJson<{ item: Adventure }>("/api/admin/adventures", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingAdvId,
        ...adventureDraftToPayload(editingAdv, true),
      }),
    });
    setSubmittingAction(null);
    if (!ok) return showToast("err", data.error || "Failed to update activity.");
    setAdventures(adventures.map((a) => (a.id === editingAdvId ? data.item : a)));
    setEditingAdvId(null);
    setEditingAdv(null);
    showToast("ok", "Activity updated.");
  }

  async function toggleAdventurePublish(item: Adventure) {
    if (busyItemId) return;
    setBusyItemId(item.id);
    const { ok, data } = await requestJson<{ item: Adventure }>("/api/admin/adventures", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, is_published: !item.is_published }),
    });
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Update failed.");
    setAdventures(adventures.map((a) => (a.id === item.id ? data.item : a)));
    if (editingAdvId === item.id) {
      setEditingAdv((prev) =>
        prev ? { ...prev, is_published: data.item.is_published } : prev
      );
    }
    showToast("ok", `${item.title} ${data.item.is_published ? "published" : "unpublished"}.`);
  }

  async function deleteAdventure(id: string) {
    if (busyItemId) return;
    setBusyItemId(id);
    const { ok, data } = await requestJson(`/api/admin/adventures?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Failed to delete activity.");
    setAdventures(adventures.filter((a) => a.id !== id));
    if (editingAdvId === id) {
      setEditingAdvId(null);
      setEditingAdv(null);
    }
    showToast("ok", "Activity deleted.");
  }

  // Event CRUD
  async function createEvent(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("event");
    const { ok, data } = await requestJson<{ item: EventRecord }>("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newEvent),
    });
    setSubmittingAction(null);
    if (!ok) return showToast("err", data.error || "Failed to create event.");
    setEvents(
      [...events, data.item].sort((a, b) => a.start_date.localeCompare(b.start_date))
    );
    setNewEvent(createEmptyEventDraft());
    showToast("ok", "Event created.");
  }

  function startEditingEvent(ev: EventRecord, fromHeroSlot = false) {
    if (editingEventId === ev.id && editingHeroSlot === fromHeroSlot) {
      setEditingEventId(null);
      setEditingEvent(null);
      setEditingHeroSlot(false);
      return;
    }
    setEditingEventId(ev.id);
    setEditingEvent(eventRecordToDraft(ev));
    setEditingHeroSlot(fromHeroSlot);
  }

  async function saveEventEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEventId || !editingEvent || submittingAction) return;
    setSubmittingAction("event-edit");
    const existingCount =
      events.find((ev) => ev.id === editingEventId)?.registered_count;
    const { ok, data } = await requestJson<{
      item: EventRecord;
      omittedColumns?: string[];
    }>("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingEventId, ...editingEvent }),
    });
    setSubmittingAction(null);
    if (!ok) return showToast("err", data.error || "Failed to update event.");
    const updatedItem: EventRecord = {
      ...data.item,
      registered_count: existingCount,
    };
    setEvents(
      events
        .map((ev) => (ev.id === editingEventId ? updatedItem : ev))
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
    );
    setEditingEventId(null);
    setEditingEvent(null);
    setEditingHeroSlot(false);
    showToast("ok", "Event updated.");
  }

  async function updateEventStatus(id: string, status: EventStatus) {
    if (busyItemId) return;
    setBusyItemId(id);
    const existingCount = events.find((ev) => ev.id === id)?.registered_count;
    const { ok, data } = await requestJson<{ item: EventRecord }>("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Status update failed.");
    setEvents(
      events.map((ev) =>
        ev.id === id ? { ...data.item, registered_count: existingCount } : ev
      )
    );
    if (editingEventId === id) {
      setEditingEvent((prev) => (prev ? { ...prev, status } : prev));
    }
    showToast("ok", "Event status updated.");
  }

  async function deleteEvent(id: string) {
    if (busyItemId) return;
    setBusyItemId(id);
    const { ok, data } = await requestJson(`/api/admin/events?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setBusyItemId(null);
    if (!ok) {
      return showToast(
        "err",
        data.error || "Cannot delete event (may have linked registrations)."
      );
    }
    setEvents(events.filter((ev) => ev.id !== id));
    if (editingEventId === id) {
      setEditingEventId(null);
      setEditingEvent(null);
    }
    showToast("ok", "Event deleted.");
  }

  // Leader CRUD
  async function createLeader(e: React.FormEvent) {
    e.preventDefault();
    if (submittingAction) return;
    setSubmittingAction("leader");
    const { ok, data } = await requestJson<{ item: TrekLeader }>("/api/admin/trek-leaders", {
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
    });
    setSubmittingAction(null);
    if (!ok) return showToast("err", data.error || "Failed to create leader.");
    setLeaders([...leaders, data.item]);
    setNewLeader(createEmptyLeaderDraft());
    showToast("ok", "Leader profile added.");
  }

  function startEditingLeader(leader: TrekLeader) {
    if (editingLeaderId === leader.id) {
      setEditingLeaderId(null);
      setEditingLeader(null);
      return;
    }
    setEditingLeaderId(leader.id);
    setEditingLeader(leaderToDraft(leader));
  }

  async function saveLeaderEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLeaderId || !editingLeader || submittingAction) return;
    setSubmittingAction("leader-edit");
    const { ok, data } = await requestJson<{ item: TrekLeader }>("/api/admin/trek-leaders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editingLeaderId, ...editingLeader }),
    });
    setSubmittingAction(null);
    if (!ok) return showToast("err", data.error || "Failed to update leader.");
    setLeaders(
      leaders
        .map((l) => (l.id === editingLeaderId ? data.item : l))
        .sort((a, b) => a.sort_order - b.sort_order)
    );
    setEditingLeaderId(null);
    setEditingLeader(null);
    showToast("ok", "Leader profile updated.");
  }

  async function toggleLeaderPublish(leader: TrekLeader) {
    if (busyItemId) return;
    setBusyItemId(leader.id);
    const { ok, data } = await requestJson<{ item: TrekLeader }>("/api/admin/trek-leaders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: leader.id, is_published: !leader.is_published }),
    });
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Update failed.");
    setLeaders(leaders.map((l) => (l.id === leader.id ? data.item : l)));
    if (editingLeaderId === leader.id) {
      setEditingLeader((prev) =>
        prev ? { ...prev, is_published: data.item.is_published } : prev
      );
    }
    showToast("ok", "Leader visibility updated.");
  }

  async function deleteLeader(id: string) {
    if (busyItemId) return;
    setBusyItemId(id);
    const { ok, data } = await requestJson(`/api/admin/trek-leaders?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Failed to delete leader.");
    setLeaders(leaders.filter((l) => l.id !== id));
    if (editingLeaderId === id) {
      setEditingLeaderId(null);
      setEditingLeader(null);
    }
    showToast("ok", "Leader deleted.");
  }

  async function uploadLeaderPhoto(file: File, leaderId?: string) {
    if (uploadingField) return;
    setUploadingField(leaderId || "leader-new");
    const optimized = await optimizeImageForUpload(file);
    const fd = new FormData();
    fd.append("file", optimized.file);
    fd.append("folder", "leaders");
    const { ok, data } = await requestJson<{ publicUrl: string }>("/api/admin/media", {
      method: "POST",
      body: fd,
    });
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
  }

  // Registrations & Enquiries updates
  async function updateRegistration(
    id: string,
    updates: { status?: RegistrationStatus; internal_notes?: string },
    type: "standard" | "volunteer" = "standard"
  ) {
    if (busyItemId) return;
    setBusyItemId(id);
    const { ok, data } = await requestJson<{ item: Registration | VolunteerRegistration }>(
      "/api/admin/registrations",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, type, ...updates }),
      }
    );
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Failed to update registration.");
    if (type === "volunteer") {
      setVolRegs(
        volRegs.map((r) =>
          r.id === id
            ? {
                ...r,
                status: data.item.status,
                internal_notes: data.item.internal_notes,
              }
            : r
        )
      );
    } else {
      setRegistrations(
        registrations.map((r) =>
          r.id === id
            ? {
                ...r,
                status: data.item.status,
                internal_notes: data.item.internal_notes,
              }
            : r
        )
      );
    }
    showToast("ok", "Registration updated.");
  }

  async function updateEnquiry(
    id: string,
    kind: "general" | "collaboration",
    updates: { status?: string; internal_notes?: string }
  ) {
    if (busyItemId) return;
    setBusyItemId(id);
    const { ok, data } = await requestJson<{ item: Enquiry | CollaborationEnquiry }>(
      "/api/admin/enquiries",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, kind, ...updates }),
      }
    );
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Failed to update enquiry.");
    if (kind === "collaboration") {
      setCollaborations(
        collaborations.map((c) => (c.id === id ? (data.item as CollaborationEnquiry) : c))
      );
    } else {
      setEnquiries(enquiries.map((e) => (e.id === id ? (data.item as Enquiry) : e)));
    }
    showToast("ok", "Enquiry updated.");
  }

  // Media Manager
  async function loadMedia(folder: string) {
    setMediaFolder(folder);
    setMediaLoading(true);
    const { ok, data } = await requestJson<{
      items: Array<{ name: string; path: string; publicUrl: string }>;
    }>(`/api/admin/media?folder=${encodeURIComponent(folder)}`);
    setMediaLoading(false);
    if (ok) {
      setMediaItems(data.items || []);
      setMediaLoadedFolder(folder);
    } else {
      showToast("err", data.error || "Failed to load media.");
    }
  }

  async function uploadMedia(e: React.ChangeEvent<HTMLInputElement>) {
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
    if (!ok) return showToast("err", data.error || "Upload failed.");
    setMediaItems([
      { name: optimized.file.name, path: data.path, publicUrl: data.publicUrl },
      ...mediaItems,
    ]);
    showToast(
      "ok",
      optimized.wasCompressed
        ? `Optimized & uploaded as WebP (${Math.round(optimized.finalBytes / 1024)} KB).`
        : "Image uploaded."
    );
  }

  async function uploadImageToField(
    file: File,
    folder: string,
    fieldKey: string,
    onSuccess: (publicUrl: string) => void
  ) {
    if (uploadingField) return;
    setUploadingField(fieldKey);
    const optimized = await optimizeImageForUpload(file);
    const fd = new FormData();
    fd.append("file", optimized.file);
    fd.append("folder", folder);
    const { ok, data } = await requestJson<{ publicUrl: string }>("/api/admin/media", {
      method: "POST",
      body: fd,
    });
    setUploadingField(null);
    if (!ok) return showToast("err", data.error || "Image upload failed.");
    onSuccess(data.publicUrl);
    showToast(
      "ok",
      optimized.wasCompressed
        ? `Optimized & uploaded as WebP (${Math.round(optimized.finalBytes / 1024)} KB).`
        : "Image uploaded."
    );
  }

  async function deleteMedia(path: string) {
    if (busyItemId) return;
    setBusyItemId(path);
    const { ok, data } = await requestJson(
      `/api/admin/media?path=${encodeURIComponent(path)}`,
      { method: "DELETE" }
    );
    setBusyItemId(null);
    if (!ok) return showToast("err", data.error || "Delete failed.");
    setMediaItems(mediaItems.filter((m) => m.path !== path));
    showToast("ok", "Media deleted.");
  }

  // Website Settings
  async function saveSettings(e: React.FormEvent) {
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
    if (!ok) return showToast("err", data.error || "Failed to save settings.");
    setSettings(data.settings);
    showToast("ok", "Website settings saved.");
  }

  // CSV & Excel Downloads
  function downloadCsv(filename: string, csvText: string) {
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadExcelWorkbook() {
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
  }

  const filteredRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return registrations.filter((r) => {
      const matchesEvent = regEventFilter === "all" || r.event_id === regEventFilter;
      const matchesQ =
        !q ||
        r.full_name.toLowerCase().includes(q) ||
        r.reference_code.toLowerCase().includes(q) ||
        r.mobile.includes(q);
      return matchesEvent && matchesQ;
    });
  }, [registrations, regSearch, regEventFilter]);

  const TABS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "adventures", label: "Treks, Trips & Kids", icon: Compass },
    { id: "events", label: "Event Calendar", icon: Calendar },
    { id: "volunteers", label: "Volunteers", icon: HeartHandshake },
    { id: "leaders", label: "Trek Leaders", icon: Users },
    { id: "registrations", label: "Registrations", icon: ClipboardList },
    { id: "enquiries", label: "Enquiries", icon: MessageSquare },
    { id: "media", label: "Media Library", icon: ImageIcon },
    { id: "settings", label: "Website Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F2] text-[#1E2421]">
      {/* Top Admin Bar */}
      <header className="bg-[#1B2E2B] text-[#FFFFFF] border-b border-[#3E6B48] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-editorial text-lg font-semibold">
            Kaggadu Admin
          </span>
          <span className="hidden sm:inline-block rounded-full bg-[#3E6B48] px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-[#CBD5CE]">
            {profile.role}
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[#F4F5F2]/85 hover:text-[#FFFFFF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Site
          </Link>
          <button
            type="button"
            disabled={submittingAction === "sign-out"}
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#3E6B48] px-3 py-1.5 font-semibold hover:bg-[#3E6B48]/80 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {submittingAction === "sign-out" ? "Signing Out..." : "Sign Out"}
          </button>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-3 text-sm font-medium shadow-md flex items-center gap-2 ${
            toast.type === "ok"
              ? "bg-[#1B2E2B] text-[#FFFFFF]"
              : "bg-red-700 text-white"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  if (t.id === "media" && mediaLoadedFolder !== mediaFolder) {
                    loadMedia(mediaFolder);
                  }
                }}
                className={`w-full flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#3E6B48] text-[#FFFFFF]"
                    : "text-[#1E2421] hover:bg-[#CBD5CE]/70"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Panel */}
        <section className="lg:col-span-9 space-y-6">
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                  Dashboard Overview
                </h1>
                <button
                  type="button"
                  disabled={submittingAction === "excel-export"}
                  onClick={downloadExcelWorkbook}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1B2E2B] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] disabled:opacity-60 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {submittingAction === "excel-export"
                    ? "Exporting..."
                    : "Download Contacts Excel (.xlsx)"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(
                  [
                    { label: "Total Events", value: stats.totalEvents, tab: "events" },
                    { label: "Upcoming Published Events", value: stats.upcomingEvents, tab: "events" },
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
                    className="text-left rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 hover:border-[#3E6B48] transition-colors"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#52615B]">
                      {card.label}
                    </p>
                    <p className="font-editorial text-3xl font-semibold text-[#1B2E2B] mt-2">
                      {card.value}
                    </p>
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                      Homepage Hero: Upcoming Weekend Events (3 Slots)
                    </h2>
                    <p className="text-xs text-[#1E2421]/75 mt-0.5">
                      These upcoming weekend departures appear right below the Hero title on the home page.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prepareAddWeekendEvent}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#D96B27] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Weekend Event
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("events")}
                      className="rounded-md border border-[#CBD5CE] px-3.5 py-2 text-xs font-semibold text-[#3E6B48] hover:border-[#3E6B48]"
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
                          className="rounded-lg border border-dashed border-[#CBD5CE] bg-[#F4F5F2]/60 p-4 flex flex-col justify-between gap-2"
                        >
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52615B]">
                            Weekend Slot {slotIdx + 1} (Empty)
                          </p>
                          <button
                            type="button"
                            onClick={prepareAddWeekendEvent}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3E6B48] hover:underline self-start"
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
                        className="rounded-lg border border-[#CBD5CE] bg-[#F4F5F2]/50 overflow-hidden flex flex-col"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                          alt={ev.cover_image_alt || ev.title}
                          className="h-24 w-full object-cover border-b border-[#CBD5CE]"
                        />
                        <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52615B]">
                                Slot {slotIdx + 1} • {EVENT_CATEGORY_LABELS[ev.category]}
                              </span>
                              <span className="text-[11px] text-[#3E6B48] font-medium">
                                {formatEventDate(ev.start_date, ev.end_date)}
                              </span>
                            </div>
                            <p className="font-editorial text-base font-semibold text-[#1B2E2B]">
                              {ev.title}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-xs text-[#1E2421]/75">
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
                              className="inline-flex items-center gap-1 rounded border border-[#CBD5CE] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#3E6B48] hover:border-[#3E6B48]"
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

          {/* ADVENTURES */}
          {activeTab === "adventures" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                  Treks, Trips, Camping & Kids Programs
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
                <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B] flex items-center gap-2">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add New Activity
                </h2>
                <AdventureFormFields
                  draft={newAdv}
                  onChange={setNewAdv}
                  uploadKey="adventure"
                  uploadingField={uploadingField}
                  onUploadCover={uploadImageToField}
                />
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newAdv.is_published}
                      onChange={(e) => setNewAdv({ ...newAdv, is_published: e.target.checked })}
                    />
                    Publish immediately
                  </label>
                  <button
                    type="submit"
                    disabled={submittingAction === "adventure"}
                    className="rounded-md bg-[#D96B27] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] disabled:opacity-50 transition-colors"
                  >
                    {submittingAction === "adventure" ? "Creating..." : "Create Activity"}
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {adventures
                  .filter(
                    (a) => advCategoryFilter === "all" || a.category === advCategoryFilter
                  )
                  .map((item) => {
                    const isEditing = editingAdvId === item.id && editingAdv !== null;
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <span className="text-[11px] uppercase font-semibold text-[#52615B]">
                              {item.category} • {item.location || "No location"}
                            </span>
                            <h3 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
                              {item.title}
                            </h3>
                            <p className="text-xs text-[#1E2421]/75">
                              {formatINR(item.price)} • {item.duration || "Duration N/A"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyItemId === item.id}
                              onClick={() => startEditingAdventure(item)}
                              aria-label={isEditing ? `Close editor for ${item.title}` : `Edit ${item.title}`}
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                isEditing
                                  ? "border-[#3E6B48] bg-[#3E6B48] text-[#FFFFFF]"
                                  : "border-[#CBD5CE] text-[#3E6B48] hover:border-[#3E6B48] hover:bg-[#F4F5F2]"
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
                              disabled={busyItemId === item.id}
                              onClick={() => toggleAdventurePublish(item)}
                              className={`rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                                item.is_published
                                  ? "bg-[#3E6B48] text-[#FFFFFF]"
                                  : "border border-[#CBD5CE] text-[#1E2421]"
                              }`}
                            >
                              {busyItemId === item.id
                                ? "Updating..."
                                : item.is_published
                                ? "Published"
                                : "Draft (Publish)"}
                            </button>
                            <button
                              type="button"
                              disabled={busyItemId === item.id}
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
                                  className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1E2421] hover:bg-[#F4F5F2]"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={submittingAction === "adventure-edit"}
                                  className="rounded-md bg-[#D96B27] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] disabled:opacity-50 transition-colors"
                                >
                                  {submittingAction === "adventure-edit" ? "Saving..." : "Save Changes"}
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
                <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                  Event Calendar Management
                </h1>
                <button
                  type="button"
                  onClick={prepareAddWeekendEvent}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#D96B27] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#BF591B] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Weekend Event
                </button>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] border border-[#3E6B48]/25 p-6 space-y-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#52615B]">
                    Live on Home Page Below Hero Title
                  </p>
                  <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                    Upcoming Weekend Events (3 Hero Slots)
                  </h2>
                  <p className="text-xs text-[#1E2421]/75">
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
                          className="rounded-lg border border-dashed border-[#CBD5CE] bg-[#F4F5F2]/60 p-4 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52615B]">
                              Weekend Slot {slotIdx + 1}
                            </span>
                            <p className="text-sm font-medium text-[#1E2421]/80">
                              No weekend event assigned yet
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={prepareAddWeekendEvent}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3E6B48] hover:underline self-start"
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
                        className="rounded-lg border border-[#CBD5CE] bg-[#F4F5F2]/50 overflow-hidden flex flex-col justify-between"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getEventCoverImageUrl(ev.category, ev.cover_image_url)}
                          alt={ev.cover_image_alt || ev.title}
                          className="h-24 w-full object-cover border-b border-[#CBD5CE]"
                        />
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#52615B]">
                                Slot {slotIdx + 1} • {EVENT_CATEGORY_LABELS[ev.category]}
                              </span>
                              <span className="rounded bg-[#3E6B48]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#3E6B48]">
                                {ev.status.replace(/_/g, " ")}
                              </span>
                            </div>
                            <h3 className="font-editorial text-base font-semibold text-[#1B2E2B]">
                              {ev.title}
                            </h3>
                            <p className="text-xs text-[#1E2421]/75">
                              {formatEventDate(ev.start_date, ev.end_date)} • {ev.location}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#CBD5CE]">
                            <span className="text-xs font-semibold text-[#1B2E2B]">
                              {formatINR(ev.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => startEditingEvent(ev, true)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                                isHeroEditing
                                  ? "border-[#3E6B48] bg-[#3E6B48] text-[#FFFFFF]"
                                  : "border-[#CBD5CE] bg-[#FFFFFF] text-[#3E6B48] hover:border-[#3E6B48]"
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
                    onCancelEdit={() => {
                      setEditingEventId(null);
                      setEditingEvent(null);
                      setEditingHeroSlot(false);
                    }}
                    adventures={adventures}
                    uploadKey={`hero-event-edit-${featuredEditingEvent.id}`}
                    uploadingField={uploadingField}
                    submittingAction={submittingAction}
                    onUploadCover={uploadImageToField}
                  />
                )}
              </div>

              <form
                ref={newEventFormRef}
                onSubmit={createEvent}
                className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                  Schedule New Event
                </h2>
                <EventFormFields
                  draft={newEvent}
                  onChange={setNewEvent}
                  adventures={adventures}
                  uploadKey="event"
                  uploadingField={uploadingField}
                  onUploadCover={uploadImageToField}
                />
                <div className="flex items-center justify-between">
                  <select
                    value={newEvent.status}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, status: e.target.value as EventStatus })
                    }
                    className="rounded-md border border-[#CBD5CE] bg-[#F4F5F2]/50 px-3 py-2 text-sm"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="fully_booked">Fully Booked</option>
                    <option value="registration_closed">Registration Closed</option>
                  </select>
                  <button
                    type="submit"
                    disabled={submittingAction === "event"}
                    className="rounded-md bg-[#D96B27] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] disabled:opacity-50 transition-colors"
                  >
                    {submittingAction === "event" ? "Creating..." : "Create Event"}
                  </button>
                </div>
              </form>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                    All Scheduled Events ({events.length})
                  </h2>
                  <div className="flex items-center gap-2" role="group" aria-label="Filter scheduled events">
                    {(
                      [
                        { id: "all", label: `All (${events.length})` },
                        {
                          id: "upcoming",
                          label: `Upcoming (${events.filter((e) => !isEventExpired(e, today)).length})`,
                        },
                        {
                          id: "expired",
                          label: `Expired (${events.filter((e) => isEventExpired(e, today)).length})`,
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setEventListFilter(opt.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          eventListFilter === opt.id
                            ? "bg-[#1B2E2B] text-[#FFFFFF]"
                            : "bg-[#FFFFFF] text-[#1E2421] border border-[#CBD5CE] hover:border-[#3E6B48]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {events
                    .filter((ev) => {
                      const expired = isEventExpired(ev, today);
                      if (eventListFilter === "upcoming") return !expired;
                      if (eventListFilter === "expired") return expired;
                      return true;
                    })
                    .map((ev) => (
                      <AdminEventCard
                        key={ev.id}
                        ev={ev}
                        today={today}
                        isEditing={!editingHeroSlot && editingEventId === ev.id && editingEvent !== null}
                        editingEvent={editingEvent}
                        setEditingEvent={setEditingEvent}
                        onStartEdit={(targetEv) => startEditingEvent(targetEv, false)}
                        onCancelEdit={() => {
                          setEditingEventId(null);
                          setEditingEvent(null);
                          setEditingHeroSlot(false);
                        }}
                        onSaveEdit={saveEventEdit}
                        onStatusChange={updateEventStatus}
                        onDelete={deleteEvent}
                        adventures={adventures}
                        busyItemId={busyItemId}
                        submittingAction={submittingAction}
                        uploadingField={uploadingField}
                        onUploadCover={uploadImageToField}
                      />
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* VOLUNTEERS */}
          {activeTab === "volunteers" && (
            <div className="space-y-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial text-2xl font-semibold text-[#1B2E2B]">
                    Volunteer Drives
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNewEvent({ ...createEmptyEventDraft(), category: "volunteer" });
                      setActiveTab("events");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#3E6B48] px-3 py-1.5 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Schedule Volunteer Drive
                  </button>
                </div>
                {events.filter((ev) => ev.category === "volunteer").length === 0 ? (
                  <p className="text-sm text-[#1E2421]/75">No volunteer drives scheduled yet.</p>
                ) : (
                  <div className="space-y-3">
                    {events
                      .filter((ev) => ev.category === "volunteer")
                      .map((ev) => (
                        <AdminEventCard
                          key={ev.id}
                          ev={ev}
                          today={today}
                          isEditing={editingEventId === ev.id && editingEvent !== null}
                          editingEvent={editingEvent}
                          setEditingEvent={setEditingEvent}
                          onStartEdit={(targetEv) => startEditingEvent(targetEv, false)}
                          onCancelEdit={() => {
                            setEditingEventId(null);
                            setEditingEvent(null);
                            setEditingHeroSlot(false);
                          }}
                          onSaveEdit={saveEventEdit}
                          onStatusChange={updateEventStatus}
                          onDelete={deleteEvent}
                          adventures={adventures}
                          busyItemId={busyItemId}
                          submittingAction={submittingAction}
                          uploadingField={uploadingField}
                          onUploadCover={uploadImageToField}
                        />
                      ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                  Volunteer Registrations
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submittingAction === "excel-export"}
                    onClick={downloadExcelWorkbook}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1B2E2B] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] disabled:opacity-60 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "kaggadu-volunteers.csv",
                        toCsv(
                          ["Reference", "Event", "Name", "Mobile", "Email", "Count", "Status"],
                          volRegs.map((r) => [
                            r.reference_code,
                            r.event?.title || "",
                            r.full_name,
                            r.mobile,
                            r.email,
                            r.participants_count,
                            r.status,
                          ])
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#3E6B48] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export CSV
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                {volRegs.length === 0 ? (
                  <p className="text-sm text-[#1E2421]/75">No volunteer registrations yet.</p>
                ) : (
                  volRegs.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#52615B]">{r.reference_code}</p>
                        <p className="font-semibold text-[#1B2E2B]">{r.full_name}</p>
                        <p className="text-xs text-[#1E2421]/75">
                          {r.mobile} • {r.email} • {r.event?.title}
                        </p>
                        {r.message && (
                          <p className="text-xs text-[#1E2421]/85 mt-1">Note: {r.message}</p>
                        )}
                      </div>
                      <select
                        value={r.status}
                        disabled={busyItemId === r.id}
                        onChange={(e) =>
                          updateRegistration(
                            r.id,
                            { status: e.target.value as RegistrationStatus },
                            "volunteer"
                          )
                        }
                        className="rounded-md border border-[#CBD5CE] px-2.5 py-1.5 text-xs disabled:opacity-50"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
              </div>
            </div>
          )}

          {/* TREK LEADERS */}
          {activeTab === "leaders" && (
            <div className="space-y-8">
              <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                Trek Leader Profiles
              </h1>
              <form
                onSubmit={createLeader}
                className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4"
              >
                <h2 className="font-editorial text-xl font-semibold text-[#1B2E2B]">
                  Add Verified Trek Leader
                </h2>
                <LeaderFormFields
                  draft={newLeader}
                  onChange={setNewLeader}
                  uploadKey="leader-new"
                  uploadingField={uploadingField}
                  onUploadAvatar={uploadImageToField}
                />
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newLeader.is_published}
                      onChange={(e) =>
                        setNewLeader({ ...newLeader, is_published: e.target.checked })
                      }
                    />
                    Publish profile
                  </label>
                  <button
                    type="submit"
                    disabled={submittingAction === "leader"}
                    className="rounded-md bg-[#3E6B48] px-5 py-2 text-sm font-semibold text-[#FFFFFF] disabled:opacity-50"
                  >
                    {submittingAction === "leader" ? "Adding..." : "Add Leader"}
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {leaders.map((leader) => {
                  const isEditing =
                    editingLeaderId === leader.id && editingLeader !== null;
                  return (
                    <div
                      key={leader.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          {leader.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={leader.avatar_url}
                              alt={leader.avatar_alt || leader.full_name}
                              className="h-12 w-12 rounded-full object-cover border border-[#CBD5CE] shrink-0"
                            />
                          ) : (
                            <div className="h-12 w-12 rounded-full bg-[#CBD5CE]/40 text-[#3E6B48] flex items-center justify-center text-xs font-semibold shrink-0">
                              {leader.full_name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <h3 className="font-editorial text-lg font-semibold text-[#1B2E2B]">
                              {leader.full_name}
                            </h3>
                            <p className="text-xs text-[#52615B]">
                              {leader.specialisation} • {leader.experience}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={busyItemId === leader.id}
                            onClick={() => startEditingLeader(leader)}
                            aria-label={
                              isEditing
                                ? `Close editor for ${leader.full_name}`
                                : `Edit ${leader.full_name}`
                            }
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              isEditing
                                ? "border-[#3E6B48] bg-[#3E6B48] text-[#FFFFFF]"
                                : "border-[#CBD5CE] text-[#3E6B48] hover:border-[#3E6B48] hover:bg-[#F4F5F2]"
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
                          <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CE] px-3 py-1.5 text-xs font-semibold text-[#3E6B48] hover:border-[#3E6B48] transition-colors">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            {uploadingField === leader.id
                              ? "Uploading..."
                              : leader.avatar_url
                              ? "Change Photo"
                              : "Add Photo"}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingField !== null}
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) uploadLeaderPhoto(file, leader.id);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={busyItemId === leader.id}
                            onClick={() => toggleLeaderPublish(leader)}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                              leader.is_published
                                ? "bg-[#3E6B48] text-[#FFFFFF]"
                                : "border border-[#CBD5CE]"
                            }`}
                          >
                            {busyItemId === leader.id
                              ? "Updating..."
                              : leader.is_published
                              ? "Published"
                              : "Draft"}
                          </button>
                          <button
                            type="button"
                            disabled={busyItemId === leader.id}
                            onClick={() => deleteLeader(leader.id)}
                            aria-label={`Delete ${leader.full_name}`}
                            className="rounded-md p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {isEditing && editingLeader && (
                        <form
                          onSubmit={saveLeaderEdit}
                          className="border-t border-[#CBD5CE] pt-4 space-y-4"
                        >
                          <LeaderFormFields
                            draft={editingLeader}
                            onChange={(updater) =>
                              setEditingLeader((prev) => (prev ? updater(prev) : prev))
                            }
                            uploadKey={`leader-edit-${leader.id}`}
                            uploadingField={uploadingField}
                            onUploadAvatar={uploadImageToField}
                            showExtendedFields
                          />
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <label className="inline-flex items-center gap-2 text-sm">
                              <input
                                type="checkbox"
                                checked={editingLeader.is_published}
                                onChange={(e) =>
                                  setEditingLeader((prev) =>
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
                                  setEditingLeaderId(null);
                                  setEditingLeader(null);
                                }}
                                className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1E2421] hover:bg-[#F4F5F2]"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={submittingAction === "leader-edit"}
                                className="rounded-md bg-[#D96B27] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] disabled:opacity-50 transition-colors"
                              >
                                {submittingAction === "leader-edit" ? "Saving..." : "Save Changes"}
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

          {/* REGISTRATIONS */}
          {activeTab === "registrations" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                  Registrations
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submittingAction === "excel-export"}
                    onClick={downloadExcelWorkbook}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1B2E2B] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] disabled:opacity-60 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "kaggadu-registrations.csv",
                        toCsv(
                          [
                            "Reference",
                            "Event",
                            "Name",
                            "Mobile",
                            "Email",
                            "Participants",
                            "Emergency Contact",
                            "Status",
                            "Created At",
                          ],
                          filteredRegistrations.map((r) => [
                            r.reference_code,
                            r.event?.title || "",
                            r.full_name,
                            r.mobile,
                            r.email,
                            r.participants_count,
                            r.emergency_contact || "",
                            r.status,
                            r.created_at,
                          ])
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#3E6B48] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <input
                  type="search"
                  placeholder="Search by name, mobile, or reference..."
                  value={regSearch}
                  onChange={(e) => setRegSearch(e.target.value)}
                  className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-sm min-w-[240px]"
                />
                <select
                  value={regEventFilter}
                  onChange={(e) => setRegEventFilter(e.target.value)}
                  className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
                >
                  <option value="all">All Events</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {filteredRegistrations.length === 0 ? (
                  <p className="text-sm text-[#1E2421]/75">No matching registrations found.</p>
                ) : (
                  filteredRegistrations.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-mono text-[#52615B]">
                          {r.reference_code} • {r.event?.title || "Event"}
                        </p>
                        <p className="font-semibold text-[#1B2E2B]">
                          {r.full_name} ({r.participants_count} pax)
                        </p>
                        <p className="text-xs text-[#1E2421]/75">
                          {r.mobile} • {r.email}
                          {r.emergency_contact ? ` • Emergency: ${r.emergency_contact}` : ""}
                        </p>
                        {r.message && (
                          <p className="text-xs text-[#1E2421]/85">Note: {r.message}</p>
                        )}
                      </div>
                      <select
                        value={r.status}
                        disabled={busyItemId === r.id}
                        onChange={(e) =>
                          updateRegistration(
                            r.id,
                            { status: e.target.value as RegistrationStatus }
                          )
                        }
                        className="rounded-md border border-[#CBD5CE] px-2.5 py-1.5 text-xs disabled:opacity-50"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ENQUIRIES */}
          {activeTab === "enquiries" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                  General & Collaboration Enquiries
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={submittingAction === "excel-export"}
                    onClick={downloadExcelWorkbook}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1B2E2B] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#3E6B48] disabled:opacity-60 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {submittingAction === "excel-export"
                      ? "Exporting..."
                      : "Export Excel (.xlsx)"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "kaggadu-enquiries.csv",
                        toCsv(
                          ["Type", "Name", "Organisation", "Mobile", "Email", "Subject/Type", "Status", "Message"],
                          [
                            ...enquiries.map((e) => [
                              "General",
                              e.full_name,
                              "",
                              e.mobile,
                              e.email,
                              e.subject || "",
                              e.status,
                              e.message,
                            ]),
                            ...collaborations.map((c) => [
                              "Collaboration",
                              c.name,
                              c.organisation,
                              c.mobile,
                              c.email,
                              c.collaboration_type,
                              c.status,
                              c.message,
                            ]),
                          ]
                        )
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#3E6B48] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export CSV
                  </button>
                </div>
              </div>

              <input
                type="search"
                placeholder="Search enquiries..."
                value={enqSearch}
                onChange={(e) => setEnqSearch(e.target.value)}
                className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-sm w-full sm:max-w-xs"
              />

              <div className="space-y-4">
                {enquiries
                  .filter(
                    (e) =>
                      !enqSearch ||
                      e.full_name.toLowerCase().includes(enqSearch.toLowerCase()) ||
                      (e.subject || "").toLowerCase().includes(enqSearch.toLowerCase())
                  )
                  .map((enq) => (
                    <div
                      key={enq.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] uppercase font-semibold text-[#52615B]">
                            General Enquiry
                          </span>
                          <h3 className="font-semibold text-[#1B2E2B]">
                            {enq.full_name} — {enq.subject}
                          </h3>
                          <p className="text-xs text-[#1E2421]/75">
                            {enq.mobile} • {enq.email}
                          </p>
                        </div>
                        <select
                          value={enq.status}
                          disabled={busyItemId === enq.id}
                          onChange={(e) =>
                            updateEnquiry(enq.id, "general", { status: e.target.value })
                          }
                          className="rounded-md border border-[#CBD5CE] px-2.5 py-1.5 text-xs disabled:opacity-50"
                        >
                          <option value="new">New</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                      <p className="text-sm text-[#1E2421]/85">{enq.message}</p>
                    </div>
                  ))}

                {collaborations
                  .filter(
                    (c) =>
                      !enqSearch ||
                      c.name.toLowerCase().includes(enqSearch.toLowerCase()) ||
                      c.organisation.toLowerCase().includes(enqSearch.toLowerCase())
                  )
                  .map((col) => (
                    <div
                      key={col.id}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] uppercase font-semibold text-[#3E6B48]">
                            Collaboration • {col.collaboration_type}
                          </span>
                          <h3 className="font-semibold text-[#1B2E2B]">
                            {col.organisation} ({col.name})
                          </h3>
                          <p className="text-xs text-[#1E2421]/75">
                            {col.mobile} • {col.email}
                          </p>
                        </div>
                        <select
                          value={col.status}
                          disabled={busyItemId === col.id}
                          onChange={(e) =>
                            updateEnquiry(col.id, "collaboration", {
                              status: e.target.value,
                            })
                          }
                          className="rounded-md border border-[#CBD5CE] px-2.5 py-1.5 text-xs disabled:opacity-50"
                        >
                          <option value="new">New</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                      <p className="text-sm text-[#1E2421]/85">{col.message}</p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* MEDIA LIBRARY */}
          {activeTab === "media" && (
            <div className="space-y-6">
              <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                Media Library
              </h1>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {["logo", "treks", "trips", "camping", "kids", "volunteers", "leaders", "general"].map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => loadMedia(f)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                          mediaFolder === f
                            ? "bg-[#3E6B48] text-[#FFFFFF]"
                            : "border border-[#CBD5CE] text-[#1E2421]"
                        }`}
                      >
                        {f}
                      </button>
                    )
                  )}
                </div>
                <label className="inline-flex items-center gap-2 rounded-md bg-[#3E6B48] px-4 py-2 text-xs font-semibold text-[#FFFFFF] cursor-pointer hover:bg-[#1B2E2B]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingField === "media" ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingField !== null}
                    onChange={uploadMedia}
                    className="sr-only"
                  />
                </label>
              </div>

              {mediaLoading ? (
                <p className="text-sm text-[#1E2421]/75">Loading media...</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {mediaItems.map((m) => (
                    <div
                      key={m.path}
                      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.publicUrl}
                        alt={m.name}
                        className="h-36 w-full object-cover"
                      />
                      <div className="p-3 space-y-2">
                        <p className="text-xs truncate font-medium">{m.name}</p>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(m.publicUrl);
                                showToast("ok", "Image URL copied.");
                              } catch {
                                showToast("err", "Unable to copy URL in this browser.");
                              }
                            }}
                            className="text-xs font-semibold text-[#3E6B48] hover:underline"
                          >
                            Copy URL
                          </button>
                          <button
                            type="button"
                            disabled={busyItemId === m.path}
                            onClick={() => deleteMedia(m.path)}
                            className="text-red-700 hover:underline text-xs disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WEBSITE SETTINGS */}
          {activeTab === "settings" && (
            <form
              onSubmit={saveSettings}
              className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-5"
            >
              <h1 className="font-editorial text-3xl font-semibold text-[#1B2E2B]">
                Website Settings
              </h1>
              {profile.role !== "admin" && (
                <p className="text-xs text-red-700">
                  Only Administrator accounts can save Website Settings.
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Site Name
                  </label>
                  <input
                    type="text"
                    value={settings.site_name}
                    onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    WhatsApp Number or URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://wa.me/... or 917760013106"
                    value={settings.whatsapp_number}
                    onChange={(e) =>
                      setSettings({ ...settings, whatsapp_number: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Contact Email / Website
                  </label>
                  <input
                    type="text"
                    value={settings.contact_email}
                    onChange={(e) =>
                      setSettings({ ...settings, contact_email: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Primary Contact Phone
                  </label>
                  <input
                    type="text"
                    value={settings.contact_phone}
                    onChange={(e) =>
                      setSettings({ ...settings, contact_phone: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Secondary Contact Phone
                  </label>
                  <input
                    type="text"
                    value={settings.secondary_phone}
                    onChange={(e) =>
                      setSettings({ ...settings, secondary_phone: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    value={settings.instagram_url}
                    onChange={(e) =>
                      setSettings({ ...settings, instagram_url: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Google Review URL
                  </label>
                  <input
                    type="url"
                    value={settings.google_review_url}
                    onChange={(e) =>
                      setSettings({ ...settings, google_review_url: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Logo URL
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={settings.logo_url || ""}
                      onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                      className="flex-1 rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-[#3E6B48] px-2.5 py-2 text-xs font-semibold text-[#3E6B48] hover:bg-[#3E6B48] hover:text-[#FFFFFF] shrink-0">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadingField === "logo" ? "Uploading..." : "Upload Logo"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingField !== null}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            uploadImageToField(file, "logo", "logo", (url) =>
                              setSettings((prev) => ({ ...prev, logo_url: url }))
                            );
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={settings.tagline}
                    onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Office Location
                  </label>
                  <input
                    type="text"
                    value={settings.office_location}
                    onChange={(e) =>
                      setSettings({ ...settings, office_location: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Hero Title
                  </label>
                  <input
                    type="text"
                    value={settings.hero_title}
                    onChange={(e) => setSettings({ ...settings, hero_title: e.target.value })}
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Hero Subtitle
                  </label>
                  <textarea
                    rows={2}
                    value={settings.hero_subtitle}
                    onChange={(e) =>
                      setSettings({ ...settings, hero_subtitle: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Footer Note
                  </label>
                  <input
                    type="text"
                    value={settings.footer_note}
                    onChange={(e) =>
                      setSettings({ ...settings, footer_note: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    Google Analytics ID (e.g., G-XXXXXXXXXX)
                  </label>
                  <input
                    type="text"
                    value={settings.google_analytics_id || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        google_analytics_id: e.target.value || null,
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    SEO Default Title
                  </label>
                  <input
                    type="text"
                    value={settings.seo_default_title}
                    onChange={(e) =>
                      setSettings({ ...settings, seo_default_title: e.target.value })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#52615B] mb-1">
                    SEO Default Description
                  </label>
                  <textarea
                    rows={2}
                    value={settings.seo_default_description}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        seo_default_description: e.target.value,
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={profile.role !== "admin" || submittingAction === "settings"}
                className="rounded-md bg-[#D96B27] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#BF591B] disabled:opacity-50 transition-colors"
              >
                {submittingAction === "settings" ? "Saving..." : "Save Website Settings"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
