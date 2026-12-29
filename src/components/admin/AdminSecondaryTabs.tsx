"use client";

import { memo } from "react";
import {
  Plus,
  Trash2,
  Download,
  Upload,
  Pencil,
  X,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import {
  BOOKING_ADVANCE_PERCENT,
  BOOKING_BALANCE_PERCENT,
  calculateBookingPaymentSplit,
  formatBatchSerial,
  formatINR,
  toCsv,
} from "@/lib/utils/format";
import type {
  Adventure,
  CollaborationEnquiry,
  Enquiry,
  EventRecord,
  EventStatus,
  Registration,
  RegistrationStatus,
  TrekLeader,
  VolunteerRegistration,
  WebsiteSettings,
} from "@/types/database";
import { AdminEventCard, LeaderFormFields } from "./AdminFormParts";
import type {
  EventFormDraft,
  LeaderFormDraft,
  MediaItem,
  UploadCoverHandler,
} from "./admin-types";

function downloadCsv(filename: string, csvText: string) {
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const VolunteersTab = memo(function VolunteersTab({
  events,
  volRegsWithSerial,
  today,
  editingHeroSlot,
  editingEventId,
  editingEvent,
  setEditingEvent,
  onStartEditEvent,
  onCancelEditEvent,
  onSaveEditEvent,
  onEventStatusChange,
  onDeleteEvent,
  onScheduleVolunteerDrive,
  adventures,
  busyIds,
  submittingAction,
  uploadingField,
  onUploadCover,
  canEditInstagramHighlights,
  onDownloadExcel,
  onUpdateRegistration,
}: {
  events: EventRecord[];
  volRegsWithSerial: Array<VolunteerRegistration & { batch_serial_number: number }>;
  today: string;
  editingHeroSlot: boolean;
  editingEventId: string | null;
  editingEvent: EventFormDraft | null;
  setEditingEvent: React.Dispatch<React.SetStateAction<EventFormDraft | null>>;
  onStartEditEvent: (ev: EventRecord) => void;
  onCancelEditEvent: () => void;
  onSaveEditEvent: (e: React.FormEvent) => void;
  onEventStatusChange: (id: string, status: EventStatus) => void;
  onDeleteEvent: (id: string) => void;
  onScheduleVolunteerDrive: () => void;
  adventures: Adventure[];
  busyIds: Record<string, boolean>;
  submittingAction: string | null;
  uploadingField: string | null;
  onUploadCover: UploadCoverHandler;
  canEditInstagramHighlights: boolean;
  onDownloadExcel: () => void;
  onUpdateRegistration: (
    id: string,
    updates: { status?: RegistrationStatus; internal_notes?: string },
    type?: "standard" | "volunteer"
  ) => void;
}) {
  const volunteerDrives = events.filter((ev) => ev.category === "volunteer");
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-2xl font-semibold text-[#0f291e]">
            Volunteer Drives
          </h2>
          <button
            type="button"
            onClick={onScheduleVolunteerDrive}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0f291e] px-3 py-1.5 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Schedule Volunteer Drive
          </button>
        </div>
        {volunteerDrives.length === 0 ? (
          <p className="text-sm text-[#1A241F]/75">No volunteer drives scheduled yet.</p>
        ) : (
          <div className="space-y-3">
            {volunteerDrives.map((ev) => (
              <AdminEventCard
                key={ev.id}
                ev={ev}
                today={today}
                isEditing={!editingHeroSlot && editingEventId === ev.id && editingEvent !== null}
                editingEvent={editingEvent}
                setEditingEvent={setEditingEvent}
                onStartEdit={onStartEditEvent}
                onCancelEdit={onCancelEditEvent}
                onSaveEdit={onSaveEditEvent}
                onStatusChange={onEventStatusChange}
                onDelete={onDeleteEvent}
                adventures={adventures}
                isBusy={Boolean(busyIds[ev.id])}
                submittingAction={submittingAction}
                uploadingField={uploadingField}
                onUploadCover={onUploadCover}
                canEditInstagramHighlights={canEditInstagramHighlights}
              />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
            Volunteer Registrations
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={submittingAction === "excel-export"}
              onClick={onDownloadExcel}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A241F] disabled:opacity-60 transition-colors"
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
                    ["Batch S.No", "Reference", "Event", "Name", "Mobile", "Email", "Count", "Status"],
                    volRegsWithSerial.map((r) => [
                      formatBatchSerial(r.batch_serial_number) || "",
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
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>
        <div className="space-y-3">
          {volRegsWithSerial.length === 0 ? (
            <p className="text-sm text-[#1A241F]/75">No volunteer registrations yet.</p>
          ) : (
            volRegsWithSerial.map((r) => {
              const batchSerial = formatBatchSerial(r.batch_serial_number);
              return (
                <div
                  key={r.id}
                  className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {batchSerial && (
                        <span className="inline-flex items-center rounded-full bg-[#0f291e] px-2 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                          Batch {batchSerial}
                        </span>
                      )}
                      <p className="text-xs font-mono text-[#526058]">{r.reference_code}</p>
                    </div>
                    <p className="font-semibold text-[#0f291e]">{r.full_name}</p>
                    <p className="text-xs text-[#1A241F]/75">
                      {r.mobile} • {r.email} • {r.event?.title}
                    </p>
                    {r.message && (
                      <p className="text-xs text-[#1A241F]/85 mt-1">Note: {r.message}</p>
                    )}
                  </div>
                  <select
                    value={r.status}
                    disabled={Boolean(busyIds[r.id])}
                    onChange={(e) =>
                      onUpdateRegistration(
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
              );
            })
          )}
        </div>
      </div>
    </div>
  );
});

export const LeadersTab = memo(function LeadersTab({
  leaders,
  newLeader,
  setNewLeader,
  editingLeaderId,
  editingLeader,
  setEditingLeader,
  onCreateLeader,
  onStartEditLeader,
  onCancelEditLeader,
  onSaveLeaderEdit,
  onToggleLeaderPublish,
  onDeleteLeader,
  onUploadLeaderPhoto,
  onUploadCover,
  busyIds,
  submittingAction,
  uploadingField,
}: {
  leaders: TrekLeader[];
  newLeader: LeaderFormDraft;
  setNewLeader: React.Dispatch<React.SetStateAction<LeaderFormDraft>>;
  editingLeaderId: string | null;
  editingLeader: LeaderFormDraft | null;
  setEditingLeader: React.Dispatch<React.SetStateAction<LeaderFormDraft | null>>;
  onCreateLeader: (e: React.FormEvent) => void;
  onStartEditLeader: (leader: TrekLeader) => void;
  onCancelEditLeader: () => void;
  onSaveLeaderEdit: (e: React.FormEvent) => void;
  onToggleLeaderPublish: (leader: TrekLeader) => void;
  onDeleteLeader: (id: string) => void;
  onUploadLeaderPhoto: (file: File, leaderId?: string) => void;
  onUploadCover: UploadCoverHandler;
  busyIds: Record<string, boolean>;
  submittingAction: string | null;
  uploadingField: string | null;
}) {
  return (
    <div className="space-y-8">
      <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
        Trek Leader Profiles
      </h1>
      <form
        onSubmit={onCreateLeader}
        className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4"
      >
        <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
          Add Verified Trek Leader
        </h2>
        <LeaderFormFields
          draft={newLeader}
          onChange={setNewLeader}
          uploadKey="leader-new"
          uploadingField={uploadingField}
          onUploadAvatar={onUploadCover}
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
            className="rounded-md bg-[#0f291e] px-5 py-2 text-sm font-semibold text-[#FFFFFF] disabled:opacity-50"
          >
            {submittingAction === "leader" ? "Adding..." : "Add Leader"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {leaders.map((leader) => {
          const isEditing = editingLeaderId === leader.id && editingLeader !== null;
          const isBusy = Boolean(busyIds[leader.id]);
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
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-12 rounded-full object-cover border border-[#CBD5CE] shrink-0"
                    />
                  ) : (
                    <div className="h-12 w-12 rounded-full bg-[#CBD5CE]/40 text-[#0f291e] flex items-center justify-center text-xs font-semibold shrink-0">
                      {leader.full_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 className="font-editorial text-lg font-semibold text-[#0f291e]">
                      {leader.full_name}
                    </h3>
                    <p className="text-xs text-[#526058]">
                      {leader.specialisation} • {leader.experience}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onStartEditLeader(leader)}
                    aria-label={
                      isEditing
                        ? `Close editor for ${leader.full_name}`
                        : `Edit ${leader.full_name}`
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
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CE] px-3 py-1.5 text-xs font-semibold text-[#0f291e] hover:border-[#0f291e] transition-colors">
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
                        if (file) onUploadLeaderPhoto(file, leader.id);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggleLeaderPublish(leader)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                      leader.is_published
                        ? "bg-[#0f291e] text-[#FFFFFF]"
                        : "border border-[#CBD5CE]"
                    }`}
                  >
                    {leader.is_published ? "Published" : "Draft"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDeleteLeader(leader.id)}
                    aria-label={`Delete ${leader.full_name}`}
                    className="rounded-md p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEditing && editingLeader && (
                <form
                  onSubmit={onSaveLeaderEdit}
                  className="border-t border-[#CBD5CE] pt-4 space-y-4"
                >
                  <LeaderFormFields
                    draft={editingLeader}
                    onChange={(updater) =>
                      setEditingLeader((prev) => (prev ? updater(prev) : prev))
                    }
                    uploadKey={`leader-edit-${leader.id}`}
                    uploadingField={uploadingField}
                    onUploadAvatar={onUploadCover}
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
                        onClick={onCancelEditLeader}
                        className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1A241F] hover:bg-[#FAF9F6]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingAction === "leader-edit"}
                        className="rounded-md bg-[#b8431d] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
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
  );
});

export const RegistrationsTab = memo(function RegistrationsTab({
  events,
  filteredRegistrations,
  regSearch,
  setRegSearch,
  regEventFilter,
  setRegEventFilter,
  busyIds,
  submittingAction,
  onDownloadExcel,
  onUpdateRegistration,
}: {
  events: EventRecord[];
  filteredRegistrations: Array<Registration & { batch_serial_number: number }>;
  regSearch: string;
  setRegSearch: (val: string) => void;
  regEventFilter: string;
  setRegEventFilter: (val: string) => void;
  busyIds: Record<string, boolean>;
  submittingAction: string | null;
  onDownloadExcel: () => void;
  onUpdateRegistration: (
    id: string,
    updates: { status?: RegistrationStatus; internal_notes?: string },
    type?: "standard" | "volunteer"
  ) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
          Registrations
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={submittingAction === "excel-export"}
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A241F] disabled:opacity-60 transition-colors"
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
                    "Batch S.No",
                    "Reference",
                    "Event",
                    "Name",
                    "Mobile",
                    "Email",
                    "Participants",
                    "Total Amount (INR)",
                    "40% Advance (INR)",
                    "60% Pickup Balance (INR)",
                    "Emergency Contact",
                    "Status",
                    "Created At",
                  ],
                  filteredRegistrations.map((r) => {
                    const split = calculateBookingPaymentSplit(
                      r.event?.price,
                      r.participants_count
                    );
                    return [
                      formatBatchSerial(r.batch_serial_number) || "",
                      r.reference_code,
                      r.event?.title || "",
                      r.full_name,
                      r.mobile,
                      r.email,
                      r.participants_count,
                      split ? split.totalAmount : "",
                      split ? split.advanceAmount : "",
                      split ? split.balanceAmount : "",
                      r.emergency_contact || "",
                      r.status,
                      r.created_at,
                    ];
                  })
                )
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search by name, mobile, or reference..."
          value={regSearch}
          onChange={(e) => setRegSearch(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[240px] min-h-[44px] rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-base sm:text-sm"
        />
        <select
          value={regEventFilter}
          onChange={(e) => setRegEventFilter(e.target.value)}
          className="w-full sm:w-auto min-h-[44px] rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-2 text-base sm:text-sm"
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
          <p className="text-sm text-[#1A241F]/75">No matching registrations found.</p>
        ) : (
          filteredRegistrations.map((r) => {
            const split = calculateBookingPaymentSplit(r.event?.price, r.participants_count);
            const batchSerial = formatBatchSerial(r.batch_serial_number);
            return (
              <div
                key={r.id}
                className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {batchSerial && (
                      <span className="inline-flex items-center rounded-full bg-[#0f291e] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#FFFFFF]">
                        Batch {batchSerial}
                      </span>
                    )}
                    <p className="text-xs font-mono text-[#526058]">
                      {r.reference_code} • {r.event?.title || "Event"}
                    </p>
                  </div>
                  <p className="font-semibold text-[#0f291e]">
                    {r.full_name} ({r.participants_count} pax)
                  </p>
                  <p className="text-xs text-[#1A241F]/75">
                    {r.mobile} • {r.email}
                    {r.emergency_contact ? ` • Emergency: ${r.emergency_contact}` : ""}
                  </p>
                  {split && (
                    <p className="text-xs text-[#0f291e]">
                      Total: <strong>{formatINR(split.totalAmount)}</strong> •{" "}
                      <span className="text-[#b8431d] font-semibold">
                        {BOOKING_ADVANCE_PERCENT}% Advance: {formatINR(split.advanceAmount)}
                      </span>{" "}
                      • {BOOKING_BALANCE_PERCENT}% Pickup:{" "}
                      <strong>{formatINR(split.balanceAmount)}</strong>
                    </p>
                  )}
                  {r.message && <p className="text-xs text-[#1A241F]/85">Note: {r.message}</p>}
                </div>
                <select
                  value={r.status}
                  disabled={Boolean(busyIds[r.id])}
                  onChange={(e) =>
                    onUpdateRegistration(r.id, {
                      status: e.target.value as RegistrationStatus,
                    })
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
            );
          })
        )}
      </div>
    </div>
  );
});

export const EnquiriesTab = memo(function EnquiriesTab({
  enquiries,
  collaborations,
  enqSearch,
  setEnqSearch,
  busyIds,
  submittingAction,
  onDownloadExcel,
  onUpdateEnquiry,
}: {
  enquiries: Enquiry[];
  collaborations: CollaborationEnquiry[];
  enqSearch: string;
  setEnqSearch: (val: string) => void;
  busyIds: Record<string, boolean>;
  submittingAction: string | null;
  onDownloadExcel: () => void;
  onUpdateEnquiry: (
    id: string,
    kind: "general" | "collaboration",
    updates: { status?: string; internal_notes?: string }
  ) => void;
}) {
  const q = enqSearch.trim().toLowerCase();
  const visibleEnquiries = q
    ? enquiries.filter(
        (e) =>
          e.full_name.toLowerCase().includes(q) ||
          (e.subject || "").toLowerCase().includes(q)
      )
    : enquiries;
  const visibleCollabs = q
    ? collaborations.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.organisation.toLowerCase().includes(q)
      )
    : collaborations;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
          General &amp; Collaboration Enquiries
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={submittingAction === "excel-export"}
            onClick={onDownloadExcel}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#1A241F] disabled:opacity-60 transition-colors"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {submittingAction === "excel-export" ? "Exporting..." : "Export Excel (.xlsx)"}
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
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF]"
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
        className="min-h-[44px] rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3.5 py-2 text-base sm:text-sm w-full sm:max-w-xs"
      />

      <div className="space-y-4">
        {visibleEnquiries.map((enq) => (
          <div
            key={enq.id}
            className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] uppercase font-semibold text-[#526058]">
                  General Enquiry
                </span>
                <h3 className="font-semibold text-[#0f291e]">
                  {enq.full_name} — {enq.subject}
                </h3>
                <p className="text-xs text-[#1A241F]/75">
                  {enq.mobile} • {enq.email}
                </p>
              </div>
              <select
                value={enq.status}
                disabled={Boolean(busyIds[enq.id])}
                onChange={(e) =>
                  onUpdateEnquiry(enq.id, "general", { status: e.target.value })
                }
                className="rounded-md border border-[#CBD5CE] px-2.5 py-1.5 text-xs disabled:opacity-50"
              >
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <p className="text-sm text-[#1A241F]/85">{enq.message}</p>
          </div>
        ))}

        {visibleCollabs.map((col) => (
          <div
            key={col.id}
            className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] uppercase font-semibold text-[#0f291e]">
                  Collaboration • {col.collaboration_type}
                </span>
                <h3 className="font-semibold text-[#0f291e]">
                  {col.organisation} ({col.name})
                </h3>
                <p className="text-xs text-[#1A241F]/75">
                  {col.mobile} • {col.email}
                </p>
              </div>
              <select
                value={col.status}
                disabled={Boolean(busyIds[col.id])}
                onChange={(e) =>
                  onUpdateEnquiry(col.id, "collaboration", { status: e.target.value })
                }
                className="rounded-md border border-[#CBD5CE] px-2.5 py-1.5 text-xs disabled:opacity-50"
              >
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <p className="text-sm text-[#1A241F]/85">{col.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
});

const MEDIA_FOLDERS = [
  "logo",
  "treks",
  "trips",
  "camping",
  "kids",
  "volunteers",
  "leaders",
  "general",
] as const;

export const MediaTab = memo(function MediaTab({
  mediaFolder,
  mediaItems,
  mediaLoading,
  uploadingField,
  busyIds,
  onLoadMedia,
  onUploadMedia,
  onDeleteMedia,
  onCopyUrl,
}: {
  mediaFolder: string;
  mediaItems: MediaItem[];
  mediaLoading: boolean;
  uploadingField: string | null;
  busyIds: Record<string, boolean>;
  onLoadMedia: (folder: string, force?: boolean) => void;
  onUploadMedia: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDeleteMedia: (path: string) => void;
  onCopyUrl: (url: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
          Media Library
        </h1>
        <button
          type="button"
          onClick={() => onLoadMedia(mediaFolder, true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CE] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0f291e] hover:border-[#0f291e]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-5">
        <div className="flex flex-wrap items-center gap-2">
          {MEDIA_FOLDERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onLoadMedia(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                mediaFolder === f
                  ? "bg-[#0f291e] text-[#FFFFFF]"
                  : "border border-[#CBD5CE] text-[#1A241F]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 rounded-md bg-[#0f291e] px-4 py-2 text-xs font-semibold text-[#FFFFFF] cursor-pointer hover:bg-[#1A241F]">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          {uploadingField === "media" ? "Uploading..." : "Upload Image"}
          <input
            type="file"
            accept="image/*"
            disabled={uploadingField !== null}
            onChange={onUploadMedia}
            className="sr-only"
          />
        </label>
      </div>

      {mediaLoading ? (
        <p className="text-sm text-[#1A241F]/75">Loading media...</p>
      ) : mediaItems.length === 0 ? (
        <p className="text-sm text-[#1A241F]/75">No images in this folder yet.</p>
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
                loading="lazy"
                decoding="async"
                className="h-36 w-full object-cover"
              />
              <div className="p-3 space-y-2">
                <p className="text-xs truncate font-medium">{m.name}</p>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onCopyUrl(m.publicUrl)}
                    className="text-xs font-semibold text-[#0f291e] hover:underline"
                  >
                    Copy URL
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyIds[m.path])}
                    onClick={() => onDeleteMedia(m.path)}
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
  );
});

export const SettingsTab = memo(function SettingsTab({
  settings,
  setSettings,
  isAdmin,
  submittingAction,
  uploadingField,
  onSaveSettings,
  onUploadCover,
}: {
  settings: WebsiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<WebsiteSettings>>;
  isAdmin: boolean;
  submittingAction: string | null;
  uploadingField: string | null;
  onSaveSettings: (e: React.FormEvent) => void;
  onUploadCover: UploadCoverHandler;
}) {
  return (
    <form
      onSubmit={onSaveSettings}
      className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-5"
    >
      <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
        Website Settings
      </h1>
      {!isAdmin && (
        <p className="text-xs text-red-700">
          Only Administrator accounts can save Website Settings.
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            Contact Email / Website
          </label>
          <input
            type="text"
            value={settings.contact_email}
            onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
            className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            Primary Contact Phone
          </label>
          <input
            type="text"
            value={settings.contact_phone}
            onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
            className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            Instagram URL
          </label>
          <input
            type="url"
            value={settings.instagram_url}
            onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
            className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            Logo URL
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={settings.logo_url || ""}
              onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
              className="flex-1 rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
            />
            <label className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-[#0f291e] px-2.5 py-2 text-xs font-semibold text-[#0f291e] hover:bg-[#1A241F] hover:text-[#FFFFFF] shrink-0">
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
                    onUploadCover(file, "logo", "logo", (url) =>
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            Hero Subtitle
          </label>
          <textarea
            rows={2}
            value={settings.hero_subtitle}
            onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
            className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            Footer Note
          </label>
          <input
            type="text"
            value={settings.footer_note}
            onChange={(e) => setSettings({ ...settings, footer_note: e.target.value })}
            className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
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
          <label className="block text-xs font-semibold text-[#526058] mb-1">
            SEO Default Description
          </label>
          <textarea
            rows={2}
            value={settings.seo_default_description}
            onChange={(e) =>
              setSettings({ ...settings, seo_default_description: e.target.value })
            }
            className="w-full rounded-md border border-[#CBD5CE] px-3 py-2 text-sm"
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={!isAdmin || submittingAction === "settings"}
        className="rounded-md bg-[#b8431d] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
      >
        {submittingAction === "settings" ? "Saving..." : "Save Website Settings"}
      </button>

      <div className="pt-5 border-t border-[#CBD5CE] space-y-2.5">
        <h2 className="font-editorial text-lg font-semibold text-[#0f291e]">
          Google Search &amp; Indexing Status
        </h2>
        <p className="text-xs text-[#526058] leading-relaxed">
          Canonical domain is locked to{" "}
          <strong className="text-[#0f291e]">https://www.kaggadu.com</strong>{" "}
          (older <code className="font-mono">.vercel.app</code> production aliases
          permanently redirect here without <code className="font-mono">noindex</code>{" "}
          so Google transfers indexing cleanly, while preview URLs carry{" "}
          <code className="font-mono">X-Robots-Tag: noindex</code>).
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
          <a
            href="https://www.kaggadu.com/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0f291e] hover:underline"
          >
            View Sitemap.xml
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://search.google.com/search-console"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#b8431d] hover:underline"
          >
            Open Google Search Console
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </form>
  );
});
