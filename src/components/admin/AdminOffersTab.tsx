"use client";

import { memo, type RefObject } from "react";
import { Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { formatOfferValidUntil, isOfferExpired } from "@/lib/offers/helpers";
import { formatINR } from "@/lib/utils/format";
import type { OfferRecord } from "@/types/database";
import type { OfferFormDraft, UploadCoverHandler } from "./admin-types";

function OfferFormFields({
  draft,
  onChange,
  uploadKey,
  uploadingField,
  onUploadCover,
  titleInputRef,
}: {
  draft: OfferFormDraft;
  onChange: (updater: (prev: OfferFormDraft) => OfferFormDraft) => void;
  uploadKey: string;
  uploadingField: string | null;
  onUploadCover: UploadCoverHandler;
  titleInputRef?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Offer Title *
        </label>
        <input
          ref={titleInputRef}
          type="text"
          required
          placeholder="e.g., Early Bird Monsoon Trek Offer"
          value={draft.title}
          onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Badge / Tag (optional)
        </label>
        <input
          type="text"
          placeholder="e.g., EARLY BIRD"
          value={draft.badge}
          onChange={(e) => onChange((prev) => ({ ...prev, badge: e.target.value }))}
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Discount Label (optional)
        </label>
        <input
          type="text"
          placeholder="e.g., 15% OFF or ₹500 OFF"
          value={draft.discount_text}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, discount_text: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Coupon Code (optional)
        </label>
        <input
          type="text"
          placeholder="e.g., KAGGADU15"
          value={draft.coupon_code}
          onChange={(e) =>
            onChange((prev) => ({
              ...prev,
              coupon_code: e.target.value.toUpperCase(),
            }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm font-mono uppercase"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Valid Until (optional)
        </label>
        <input
          type="date"
          value={draft.valid_until}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, valid_until: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Original Price ₹ (optional)
        </label>
        <input
          type="number"
          min="0"
          step="1"
          placeholder="e.g., 3999"
          value={draft.original_price}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, original_price: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Offer Price ₹ (optional)
        </label>
        <input
          type="number"
          min="0"
          step="1"
          placeholder="e.g., 3299"
          value={draft.offer_price}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, offer_price: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Sort Order
        </label>
        <input
          type="number"
          placeholder="0"
          value={draft.sort_order}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, sort_order: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div className="sm:col-span-3">
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Description
        </label>
        <textarea
          rows={2}
          placeholder="Explain who qualifies, eligible treks or batches, and any booking terms."
          value={draft.description}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, description: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Button Label
        </label>
        <input
          type="text"
          placeholder="Claim Offer"
          value={draft.cta_label}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, cta_label: e.target.value }))
          }
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div className="sm:col-span-2">
        <label className="block text-[11px] font-medium text-[#526058] mb-0.5">
          Link URL (relative path like /events or https://...)
        </label>
        <input
          type="text"
          placeholder="/events or /treks/kudremukha-peak-trek"
          value={draft.cta_url}
          onChange={(e) => onChange((prev) => ({ ...prev, cta_url: e.target.value }))}
          className="w-full rounded-md border border-[#CBD5CE] bg-[#FAF9F6]/50 px-3 py-2 text-sm"
        />
      </div>
      <div className="sm:col-span-3 flex items-center gap-2">
        <input
          type="text"
          placeholder="Optional banner image URL (or upload)"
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
                onUploadCover(file, "general", uploadKey, (url) =>
                  onChange((prev) => ({ ...prev, cover_image_url: url }))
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
            alt="Offer cover preview"
            loading="lazy"
            decoding="async"
            className="h-9 w-14 rounded object-cover border border-[#CBD5CE] shrink-0"
          />
        )}
      </div>
    </div>
  );
}

export const AdminOffersTab = memo(function AdminOffersTab({
  offers,
  today,
  newOffer,
  setNewOffer,
  editingOfferId,
  editingOffer,
  setEditingOffer,
  onCreateOffer,
  onStartEditOffer,
  onCancelEditOffer,
  onSaveOfferEdit,
  onToggleOfferPublish,
  onDeleteOffer,
  onUploadCover,
  busyIds,
  submittingAction,
  uploadingField,
  titleInputRef,
}: {
  offers: OfferRecord[];
  today: string;
  newOffer: OfferFormDraft;
  setNewOffer: React.Dispatch<React.SetStateAction<OfferFormDraft>>;
  editingOfferId: string | null;
  editingOffer: OfferFormDraft | null;
  setEditingOffer: React.Dispatch<React.SetStateAction<OfferFormDraft | null>>;
  onCreateOffer: (e: React.FormEvent) => void;
  onStartEditOffer: (offer: OfferRecord) => void;
  onCancelEditOffer: () => void;
  onSaveOfferEdit: (e: React.FormEvent) => void;
  onToggleOfferPublish: (offer: OfferRecord) => void;
  onDeleteOffer: (id: string) => void;
  onUploadCover: UploadCoverHandler;
  busyIds: Record<string, boolean>;
  submittingAction: string | null;
  uploadingField: string | null;
  titleInputRef?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-editorial text-3xl font-semibold text-[#0f291e]">
          Offer Zone Management
        </h1>
        <p className="text-xs text-[#526058]">
          Published, non-expired offers automatically appear in the Offer Zone on the homepage and Events page. When no offers are live, the section stays cleanly hidden.
        </p>
      </div>

      <form
        onSubmit={onCreateOffer}
        className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="font-editorial text-xl font-semibold text-[#0f291e] flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#b8431d]" aria-hidden="true" />
            Add New Offer
          </h2>
          <p className="text-xs text-[#526058]">
            Create early-bird pricing, group discounts, seasonal promo codes, or limited-time trekking deals.
          </p>
        </div>

        <OfferFormFields
          draft={newOffer}
          onChange={setNewOffer}
          uploadKey="offer-new"
          uploadingField={uploadingField}
          onUploadCover={onUploadCover}
          titleInputRef={titleInputRef}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#CBD5CE]/70">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0f291e]">
            <input
              type="checkbox"
              checked={newOffer.is_published}
              onChange={(e) =>
                setNewOffer((prev) => ({ ...prev, is_published: e.target.checked }))
              }
            />
            Publish immediately
          </label>
          <button
            type="submit"
            disabled={submittingAction === "offer"}
            className="rounded-md bg-[#b8431d] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
          >
            {submittingAction === "offer"
              ? "Saving..."
              : newOffer.is_published
              ? "Create & Publish Offer"
              : "Save Draft Offer"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="font-editorial text-xl font-semibold text-[#0f291e]">
          All Offers ({offers.length})
        </h2>

        {offers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5CE] bg-[#FFFFFF] p-6 text-sm text-[#526058]">
            No offers created yet. Add your first deal above to launch the Offer Zone on your website.
          </div>
        ) : (
          offers.map((offer) => {
            const isEditing = editingOfferId === offer.id && editingOffer !== null;
            const isBusy = Boolean(busyIds[offer.id]);
            const expired = isOfferExpired(offer, today);
            const validLabel = formatOfferValidUntil(offer.valid_until);

            return (
              <div
                key={offer.id}
                className="rounded-xl bg-[#FFFFFF] border border-[#CBD5CE] p-4 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {offer.badge && (
                        <span className="rounded-full bg-[#b8431d]/10 border border-[#b8431d]/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#b8431d]">
                          {offer.badge}
                        </span>
                      )}
                      {offer.discount_text && (
                        <span className="rounded-full bg-[#0f291e]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0f291e]">
                          {offer.discount_text}
                        </span>
                      )}
                      {offer.coupon_code && (
                        <span className="rounded bg-[#FAF9F6] border border-[#CBD5CE] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#0f291e]">
                          Code: {offer.coupon_code}
                        </span>
                      )}
                      {expired && (
                        <span className="rounded-full bg-[#FAF9F6] border border-[#CBD5CE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#526058]">
                          Expired (Hidden Publicly)
                        </span>
                      )}
                    </div>
                    <h3 className="font-editorial text-lg font-semibold text-[#0f291e]">
                      {offer.title}
                    </h3>
                    <p className="text-xs text-[#1A241F]/75">
                      {offer.offer_price !== null ? formatINR(offer.offer_price) : ""}
                      {offer.original_price !== null
                        ? ` (was ${formatINR(offer.original_price)})`
                        : ""}
                      {validLabel
                        ? `${offer.offer_price !== null || offer.original_price !== null ? " • " : ""}Valid until ${validLabel}`
                        : ""}
                      {offer.cta_url ? ` • Link: ${offer.cta_url}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onStartEditOffer(offer)}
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
                      onClick={() => onToggleOfferPublish(offer)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                        offer.is_published
                          ? "bg-[#0f291e] text-[#FFFFFF]"
                          : "border border-[#CBD5CE] text-[#1A241F]"
                      }`}
                    >
                      {offer.is_published ? "Published" : "Draft (Publish)"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDeleteOffer(offer.id)}
                      aria-label={`Delete ${offer.title}`}
                      className="rounded-md p-2 text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isEditing && editingOffer && (
                  <form
                    onSubmit={onSaveOfferEdit}
                    className="border-t border-[#CBD5CE] pt-4 space-y-4"
                  >
                    <OfferFormFields
                      draft={editingOffer}
                      onChange={(updater) =>
                        setEditingOffer((prev) => (prev ? updater(prev) : prev))
                      }
                      uploadKey={`offer-edit-${offer.id}`}
                      uploadingField={uploadingField}
                      onUploadCover={onUploadCover}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={editingOffer.is_published}
                          onChange={(e) =>
                            setEditingOffer((prev) =>
                              prev
                                ? { ...prev, is_published: e.target.checked }
                                : prev
                            )
                          }
                        />
                        Published on site
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onCancelEditOffer}
                          className="rounded-md border border-[#CBD5CE] px-4 py-2 text-sm font-medium text-[#1A241F] hover:bg-[#FAF9F6]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submittingAction === "offer-edit"}
                          className="rounded-md bg-[#b8431d] px-5 py-2 text-sm font-semibold text-[#FFFFFF] hover:bg-[#963414] disabled:opacity-50 transition-colors"
                        >
                          {submittingAction === "offer-edit"
                            ? "Saving..."
                            : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});
