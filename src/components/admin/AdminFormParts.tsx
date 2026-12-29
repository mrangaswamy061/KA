"use client";

import { memo, useState, type RefObject } from "react";
import {
  Plus,
  Trash2,
  Upload,
  Pencil,
  X,
  ExternalLink,
  Calendar,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/InstagramCta";
import { formatINR, getIstTodayDateString } from "@/lib/utils/format";
import {
  getEventSeatAvailability,
  getNextWeekendRange,
  isEventExpired,
} from "@/lib/events/weekend";
import type {
  Adventure,
  AdventureCategory,
  EventCategory,
  EventRecord,
  EventStatus,
} from "@/types/database";
import {
  applyAdventureToEventDraft,
  getAdventureUploadFolder,
  getEventUploadFolder,
  type AdventureFormDraft,
  type EventFormDraft,
  type LeaderFormDraft,
  type UploadCoverHandler,
} from "./admin-types";

export function InstagramHighlightsField({
  value,
  editable,
  contextLabel = "trek details",
  onChange,
}: {
  value: string;
  editable: boolean;
  contextLabel?: string;
  onChange: (nextValue: string) => void;
}) {
  return (
    <div className="sm:col-span-3 rounded-lg border border-[#b8431d]/20 bg-[#FAF9F6] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f291e]">
          <InstagramIcon className="h-3.5 w-3.5 text-[#b8431d]" />
          <span>Instagram Highlights Link</span>
          <span className="rounded-full bg-[#0f291e] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
            Admin Only
          </span>
        </label>
        {value.trim() && /^https?:\/\//i.test(value.trim()) && (
          <a
            href={value.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b8431d] hover:underline"
          >
            Test Link
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
      {editable ? (
        <>
          <input
            type="url"
            placeholder="https://www.instagram.com/s/... or Story Highlights / Reel URL"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
          />
          <p className="text-[11px] text-[#526058]">
            Optional. Added only by Administrators — displayed publicly alongside {contextLabel}.
          </p>
        </>
      ) : (
        <p className="text-xs text-[#526058]">
          {value.trim()
            ? `Configured by Administrator: ${value.trim()}`
            : "Only Administrators can add or update Instagram Highlights links."}
        </p>
      )}
    </div>
  );
}

export function EventFormFields({
  draft,
  onChange,
  adventures,
  uploadKey,
  uploadingField,
  onUploadCover,
  showExtendedFields = false,
  canEditInstagramHighlights = false,
  titleInputRef,
}: {
  draft: EventFormDraft;
  onChange: (updater: (prev: EventFormDraft) => EventFormDraft) => void;
  adventures: Adventure[];
  uploadKey: string;
  uploadingField: string | null;
  onUploadCover: UploadCoverHandler;
  showExtendedFields?: boolean;
  canEditInstagramHighlights?: boolean;
  titleInputRef?: RefObject<HTMLInputElement | null>;
}) {
  const linkedAdventure = draft.adventure_id
    ? adventures.find((a) => a.id === draft.adventure_id) || null
    : null;
  const todayIso = getIstTodayDateString();
  const thisWeekend = getNextWeekendRange(todayIso, 0);
  const nextWeekend = getNextWeekendRange(todayIso, 1);
  const inTwoWeeks = getNextWeekendRange(todayIso, 2);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="sm:col-span-3 flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-[#0f291e]/15 bg-[#FAF9F6]/70 p-3">
        <select
          value={draft.adventure_id}
          onChange={(e) => {
            const selectedId = e.target.value;
            const adv = adventures.find((a) => a.id === selectedId);
            onChange((prev) =>
              adv
                ? applyAdventureToEventDraft(prev, adv, false)
                : { ...prev, adventure_id: "" }
            );
          }}
          className="flex-1 rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
        >
          <option value="">Link existing Trek / Activity to auto-fill (optional)</option>
          {adventures.map((adv) => (
            <option key={adv.id} value={adv.id}>
              {adv.title} ({adv.category})
            </option>
          ))}
        </select>
        {linkedAdventure && (
          <button
            type="button"
            onClick={() =>
              onChange((prev) =>
                applyAdventureToEventDraft(prev, linkedAdventure, true)
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#0f291e] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refill from Activity
          </button>
        )}
      </div>

      <select
        value={draft.category}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, category: e.target.value as EventCategory }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      >
        <option value="trek">Trek</option>
        <option value="trip">Trip</option>
        <option value="camping">Camping</option>
        <option value="kids">Kids Program</option>
        <option value="volunteer">Volunteer</option>
        <option value="special">Special Event</option>
      </select>
      <input
        ref={titleInputRef}
        type="text"
        required
        placeholder="Event Title"
        value={draft.title}
        onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
        className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      {showExtendedFields && (
        <input
          type="text"
          placeholder="URL Slug (e.g., kudremukh-winter-batch)"
          value={draft.slug}
          onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
          className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm font-mono"
        />
      )}
      <div className="sm:col-span-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#526058]">
          Quick dates:
        </span>
        {(
          [
            { label: "This Weekend", range: thisWeekend },
            { label: "Next Weekend", range: nextWeekend },
            { label: "In 2 Weeks", range: inTwoWeeks },
          ] as const
        ).map((preset) => {
          const active =
            draft.start_date === preset.range.start_date &&
            draft.end_date === preset.range.end_date;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  start_date: preset.range.start_date,
                  end_date: preset.range.end_date,
                }))
              }
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? "bg-[#0f291e] text-[#FFFFFF]"
                  : "border border-[#CBD5CE] bg-[#FAF9F6] text-[#0f291e] hover:border-[#0f291e]"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
        {(draft.start_date || draft.end_date) && (
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({ ...prev, start_date: "", end_date: "" }))
            }
            className="text-[11px] font-medium text-[#526058] hover:text-[#0f291e] underline"
          >
            Clear
          </button>
        )}
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Start Date *
        </label>
        <input
          type="date"
          required
          value={draft.start_date}
          onChange={(e) => onChange((prev) => ({ ...prev, start_date: e.target.value }))}
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          End Date (optional)
        </label>
        <input
          type="date"
          value={draft.end_date}
          onChange={(e) => onChange((prev) => ({ ...prev, end_date: e.target.value }))}
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Location
        </label>
        <input
          type="text"
          placeholder="e.g., Kudremukha, Chikmagalur"
          value={draft.location}
          onChange={(e) => onChange((prev) => ({ ...prev, location: e.target.value }))}
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <input
        type="number"
        placeholder="Price (INR)"
        value={draft.price}
        onChange={(e) => onChange((prev) => ({ ...prev, price: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <input
        type="number"
        placeholder="Max Participants"
        value={draft.max_participants}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, max_participants: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Google Maps Link (optional)"
        value={draft.map_url}
        onChange={(e) => onChange((prev) => ({ ...prev, map_url: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Start Time (e.g., 6:00 AM)"
        value={draft.start_time}
        onChange={(e) => onChange((prev) => ({ ...prev, start_time: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="End Time (e.g., 6:00 PM)"
        value={draft.end_time}
        onChange={(e) => onChange((prev) => ({ ...prev, end_time: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Registration Deadline (optional)
        </label>
        <input
          type="date"
          value={draft.registration_deadline}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, registration_deadline: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-1.5 text-sm"
        />
      </div>
      <div className="sm:col-span-3 flex items-center gap-2">
        <input
          type="text"
          placeholder="Cover Image URL (or upload)"
          value={draft.cover_image_url}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, cover_image_url: e.target.value }))
          }
          className="flex-1 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-[#0f291e] px-2.5 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] shrink-0">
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
            loading="lazy"
            decoding="async"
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
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Difficulty Override (optional)"
            value={draft.difficulty}
            onChange={(e) => onChange((prev) => ({ ...prev, difficulty: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Duration Override (optional)"
            value={draft.duration}
            onChange={(e) => onChange((prev) => ({ ...prev, duration: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Fitness Requirements Override (optional)"
            value={draft.fitness_requirements}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, fitness_requirements: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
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
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <textarea
        rows={3}
        placeholder="Full event details, reporting time, and instructions"
        value={draft.description}
        onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
        className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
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
          className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      )}
      <InstagramHighlightsField
        value={draft.instagram_highlights_url}
        editable={canEditInstagramHighlights}
        contextLabel="event & linked trek details (overrides Adventure link if set)"
        onChange={(nextUrl) =>
          onChange((prev) => ({ ...prev, instagram_highlights_url: nextUrl }))
        }
      />
    </div>
  );
}

export function InlineEventEditor({
  editingEvent,
  setEditingEvent,
  onSaveEdit,
  onCancelEdit,
  adventures,
  uploadKey,
  uploadingField,
  submittingAction,
  onUploadCover,
  canEditInstagramHighlights,
}: {
  editingEvent: EventFormDraft;
  setEditingEvent: React.Dispatch<React.SetStateAction<EventFormDraft | null>>;
  onSaveEdit: (e: React.FormEvent) => void;
  onCancelEdit: () => void;
  adventures: Adventure[];
  uploadKey: string;
  uploadingField: string | null;
  submittingAction: string | null;
  onUploadCover: UploadCoverHandler;
  canEditInstagramHighlights: boolean;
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
        canEditInstagramHighlights={canEditInstagramHighlights}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={editingEvent.status}
          onChange={(e) =>
            setEditingEvent((prev) =>
              prev ? { ...prev, status: e.target.value as EventStatus } : prev
            )
          }
          className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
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
            className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1A241F] hover:bg-[#FAF9F6]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submittingAction === "event-edit"}
            className="rounded-md bg-[#b8431d] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
          >
            {submittingAction === "event-edit" ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}

export const AdminEventCard = memo(function AdminEventCard({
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
  isBusy,
  submittingAction,
  uploadingField,
  onUploadCover,
  canEditInstagramHighlights,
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
  isBusy: boolean;
  submittingAction: string | null;
  uploadingField: string | null;
  onUploadCover: UploadCoverHandler;
  canEditInstagramHighlights: boolean;
}) {
  const seats = getEventSeatAvailability(ev);
  const expired = isEventExpired(ev, today);
  return (
    <div className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase font-semibold text-[#526058]">
              {ev.category} • {ev.start_date}
            </span>
            {expired && (
              <span className="rounded-full bg-[#FAF9F6] border border-[#CBD5CE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#526058]">
                Expired (Hidden Publicly)
              </span>
            )}
            {seats.label && (
              <span className="rounded-full bg-[#0f291e]/12 border border-[#0f291e]/30 px-2 py-0.5 text-[10px] font-semibold text-[#0f291e]">
                {seats.label}
              </span>
            )}
            {!seats.label && typeof ev.registered_count === "number" && ev.registered_count > 0 && (
              <span className="rounded-full bg-[#FAF9F6] border border-[#CBD5CE] px-2 py-0.5 text-[10px] font-semibold text-[#0f291e]">
                {ev.registered_count} booked
              </span>
            )}
            {ev.instagram_highlights_url && (
              <a
                href={ev.instagram_highlights_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-[#b8431d]/10 border border-[#b8431d]/25 px-2 py-0.5 text-[10px] font-semibold text-[#b8431d] hover:underline"
              >
                <InstagramIcon className="h-2.5 w-2.5" />
                IG Highlights
              </a>
            )}
          </div>
          <h3 className="font-editorial text-lg font-semibold text-[#0f291e]">
            {ev.title}
          </h3>
          <p className="text-xs text-[#1A241F]/75">
            {ev.location} • {formatINR(ev.price)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStartEdit(ev)}
            aria-label={isEditing ? `Close editor for ${ev.title}` : `Edit ${ev.title}`}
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
          <select
            value={ev.status}
            disabled={isBusy}
            onChange={(e) => onStatusChange(ev.id, e.target.value as EventStatus)}
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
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
            disabled={isBusy}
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
          canEditInstagramHighlights={canEditInstagramHighlights}
        />
      )}
    </div>
  );
});

export function LeaderFormFields({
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
  onUploadAvatar: UploadCoverHandler;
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
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <input
        type="text"
        placeholder="Specialisation (e.g., High-altitude & First Aid)"
        value={draft.specialisation}
        onChange={(e) =>
          onChange((prev) => ({ ...prev, specialisation: e.target.value }))
        }
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      {showExtendedFields && (
        <>
          <input
            type="text"
            placeholder="URL Slug (e.g., kaggadu-lead-guide)"
            value={draft.slug}
            onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm font-mono"
          />
          <input
            type="number"
            placeholder="Display Order (0, 1, 2...)"
            value={draft.sort_order}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, sort_order: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
          />
        </>
      )}
      <input
        type="text"
        placeholder="Experience (e.g., 6+ years in Western Ghats)"
        value={draft.experience}
        onChange={(e) => onChange((prev) => ({ ...prev, experience: e.target.value }))}
        className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          placeholder="Profile Photo URL (or upload)"
          value={draft.avatar_url}
          onChange={(e) => onChange((prev) => ({ ...prev, avatar_url: e.target.value }))}
          className="flex-1 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-md border border-[#0f291e] px-3 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors shrink-0">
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
            loading="lazy"
            decoding="async"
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
          className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      )}
      <textarea
        rows={3}
        placeholder="Biography"
        value={draft.bio}
        onChange={(e) => onChange((prev) => ({ ...prev, bio: e.target.value }))}
        className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
      />
    </div>
  );
}

export function AdventureFormFields({
  draft,
  onChange,
  uploadKey,
  uploadingField,
  onUploadCover,
  showExtendedFields = false,
  showScheduleSection = false,
  today,
  titleInputRef,
  canEditInstagramHighlights = false,
}: {
  draft: AdventureFormDraft;
  onChange: (updater: (prev: AdventureFormDraft) => AdventureFormDraft) => void;
  uploadKey: string;
  uploadingField: string | null;
  onUploadCover: UploadCoverHandler;
  showExtendedFields?: boolean;
  showScheduleSection?: boolean;
  today?: string;
  titleInputRef?: React.RefObject<HTMLInputElement | null>;
  canEditInstagramHighlights?: boolean;
}) {
  const [showMoreDetails, setShowMoreDetails] = useState(showExtendedFields);
  const [showScheduleAdvanced, setShowScheduleAdvanced] = useState(false);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <select
          value={draft.category}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              category: e.target.value as AdventureCategory,
            }))
          }
          className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        >
          <option value="trek">Trek</option>
          <option value="trip">Trip</option>
          <option value="camping">Camping</option>
          <option value="kids">For Kids</option>
        </select>
        <input
          ref={titleInputRef}
          type="text"
          required
          placeholder="Title (e.g., Kudremukh Peak Trek)"
          value={draft.title}
          onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
          className="sm:col-span-2 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        {showExtendedFields && (
          <input
            type="text"
            placeholder="URL Slug (e.g., kudremukh-peak-ridge-trek)"
            value={draft.slug}
            onChange={(e) => onChange((prev) => ({ ...prev, slug: e.target.value }))}
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm font-mono"
          />
        )}
        <input
          type="text"
          placeholder="Location"
          value={draft.location}
          onChange={(e) => onChange((prev) => ({ ...prev, location: e.target.value }))}
          className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Duration (e.g., 2 Days / 1 Night)"
          value={draft.duration}
          onChange={(e) => onChange((prev) => ({ ...prev, duration: e.target.value }))}
          className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        <input
          type="number"
          placeholder="Price (INR)"
          value={draft.price}
          onChange={(e) => onChange((prev) => ({ ...prev, price: e.target.value }))}
          className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Difficulty / Age Eligibility"
          value={draft.difficulty}
          onChange={(e) => onChange((prev) => ({ ...prev, difficulty: e.target.value }))}
          className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
        <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-2">
          <input
            type="text"
            placeholder="Cover Image URL (or upload)"
            value={draft.cover_image_url}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, cover_image_url: e.target.value }))
            }
            className="flex-1 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
          />
          <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-md border border-[#0f291e] px-3 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors shrink-0">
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
              loading="lazy"
              decoding="async"
              className="h-9 w-14 rounded object-cover border border-[#CBD5CE] shrink-0"
            />
          )}
        </div>
        <input
          type="text"
          placeholder="Short editorial summary"
          value={draft.short_description}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, short_description: e.target.value }))
          }
          className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>

      {/* Inline optional departure date — creates both Trek listing and Calendar Event in 1 click */}
      {showScheduleSection && (
        <div className="rounded-lg border border-[#0f291e]/20 bg-[#FAF9F6] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#b8431d]" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#0f291e]">
                  Departure Date (Optional — publishes directly to Event Calendar &amp; Homepage)
                </p>
                <p className="text-[11px] text-[#526058]">
                  Fill a start date to create both the trek page and bookable event batch in 1 step.
                </p>
              </div>
            </div>
            {today && (
              <button
                type="button"
                onClick={() => {
                  const range = getNextWeekendRange(today);
                  onChange((prev) => ({
                    ...prev,
                    start_date: range.start_date,
                    end_date: range.end_date,
                  }));
                }}
                className="rounded-md border border-[#0f291e] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#0f291e] hover:bg-[#0f291e] hover:text-[#FFFFFF] transition-colors shrink-0"
              >
                Use Next Weekend
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
                Start Date
              </label>
              <input
                type="date"
                value={draft.start_date}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, start_date: e.target.value }))
                }
                className="w-full rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
                End Date (optional)
              </label>
              <input
                type="date"
                value={draft.end_date}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, end_date: e.target.value }))
                }
                className="w-full rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
                Max Seats (optional)
              </label>
              <input
                type="number"
                placeholder="e.g., 20"
                value={draft.max_participants}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, max_participants: e.target.value }))
                }
                className="w-full rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          {draft.start_date && (
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => setShowScheduleAdvanced((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f291e] hover:underline"
              >
                {showScheduleAdvanced ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {showScheduleAdvanced
                  ? "Hide timing, deadline & map link"
                  : "Add timing, registration deadline & map link"}
              </button>
              {showScheduleAdvanced && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Start Time (e.g., 6:00 AM)"
                    value={draft.start_time}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, start_time: e.target.value }))
                    }
                    className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="End Time (e.g., 6:00 PM)"
                    value={draft.end_time}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, end_time: e.target.value }))
                    }
                    className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
                  />
                  <input
                    type="date"
                    title="Registration Deadline"
                    value={draft.registration_deadline}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        registration_deadline: e.target.value,
                      }))
                    }
                    className="rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Google Maps Link (optional)"
                    value={draft.map_url}
                    onChange={(e) =>
                      onChange((prev) => ({ ...prev, map_url: e.target.value }))
                    }
                    className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible optional details so Add Trek stays fast and clutter-free */}
      {!showExtendedFields && (
        <button
          type="button"
          onClick={() => setShowMoreDetails((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f291e] hover:underline"
        >
          {showMoreDetails ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {showMoreDetails
            ? "Hide extra details"
            : "Add more details (description, itinerary, inclusions, IG Highlights)"}
        </button>
      )}

      {showMoreDetails && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {showExtendedFields && (
            <>
              <input
                type="text"
                placeholder="Distance (e.g., 20 km)"
                value={draft.distance}
                onChange={(e) => onChange((prev) => ({ ...prev, distance: e.target.value }))}
                className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Elevation (e.g., 1,894 m)"
                value={draft.elevation}
                onChange={(e) => onChange((prev) => ({ ...prev, elevation: e.target.value }))}
                className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Age Requirement (e.g., 14+ years)"
                value={draft.age_requirement}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, age_requirement: e.target.value }))
                }
                className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Cover Image Alt Text (optional)"
                value={draft.cover_image_alt}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, cover_image_alt: e.target.value }))
                }
                className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
              />
            </>
          )}
          <textarea
            rows={3}
            placeholder="Full description, trail notes, or overview"
            value={draft.description}
            onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Fitness Requirements (e.g., Basic cardio stamina; comfortable walking 12 km)"
            value={draft.fitness_requirements}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, fitness_requirements: e.target.value }))
            }
            className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <InstagramHighlightsField
            value={draft.instagram_highlights_url}
            editable={canEditInstagramHighlights}
            contextLabel="this trek / activity details"
            onChange={(nextUrl) =>
              onChange((prev) => ({ ...prev, instagram_highlights_url: nextUrl }))
            }
          />
          <textarea
            rows={2}
            placeholder="Highlights (one per line)"
            value={draft.highlightsText}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, highlightsText: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Inclusions (one per line)"
            value={draft.inclusionsText}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, inclusionsText: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Exclusions (one per line)"
            value={draft.exclusionsText}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, exclusionsText: e.target.value }))
            }
            className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
          />
          <div className="sm:col-span-3 rounded-lg border border-[#CBD5CE] bg-[#FAF9F6]/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0f291e]">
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
                className="inline-flex items-center gap-1 rounded-md border border-[#0f291e] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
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
                <textarea
                  rows={3}
                  placeholder="Itinerary points (one point per line)"
                  value={step.description}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      itinerary: prev.itinerary.map((row, i) =>
                        i === idx ? { ...row, description: e.target.value } : row
                      ),
                    }))
                  }
                  className="sm:col-span-5 rounded border border-[#CBD5CE] px-2.5 py-1.5 text-xs leading-relaxed"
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
                className="sm:col-span-3 rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Accommodation Info (optional)"
                value={draft.accommodation_info}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, accommodation_info: e.target.value }))
                }
                className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Travel Arrangements (optional)"
                value={draft.travel_arrangements}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, travel_arrangements: e.target.value }))
                }
                className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Facilities / Supervision Info (optional)"
                value={draft.facilities}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, facilities: e.target.value }))
                }
                className="rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/60 px-3 py-2 text-sm"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
