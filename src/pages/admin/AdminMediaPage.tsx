import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Check,
  Copy,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  addMediaMeta,
  deleteMediaMeta,
  updateMediaAlt,
} from "../../store/cmsSlice";
import type { MediaMetaRecord } from "../../types/cms";
import { adminApi } from "../../services/apiClient";
import { useResolvedMediaUrl } from "../../config/assets";
import {
  formatEnglishShortDate,
  formatNepaliShortDate,
} from "../../utils/nepaliDate";
import {
  ActionDropdown,
  type ActionDropdownItem,
} from "../../components/common/ActionDropdown";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { DataTable } from "../../components/admin/DataTable";
import { FormDialog } from "../../components/admin/FormDialog";
import {
  ToastMessage,
  type FeedbackNotice,
} from "../../components/admin/ToastMessage";

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

function MediaThumbnail({ item }: { item: MediaMetaRecord }) {
  const url = useResolvedMediaUrl(item.reference);
  return (
    <div className="h-10 w-16 overflow-hidden border border-[#E5E5E5] bg-[#F5F6F7] shrink-0">
      {url ? (
        <img
          src={url}
          alt={item.altText || item.name}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#999999]">
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

function MediaLargePreview({ item }: { item: MediaMetaRecord }) {
  const url = useResolvedMediaUrl(item.reference);
  return (
    <div className="aspect-[16/10] w-full overflow-hidden border border-[#E5E5E5] bg-[#F5F6F7]">
      {url ? (
        <img
          src={url}
          alt={item.altText || item.name}
          className="h-full w-full object-contain bg-[#FAFAFA]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[#999999]">
          <ImageIcon className="h-8 w-8" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

function MediaLibraryCard({
  item,
  copiedId,
  selected,
  onToggleSelect,
  onCopy,
  onEdit,
  onRequestDelete,
}: {
  item: MediaMetaRecord;
  copiedId: string | null;
  selected: boolean;
  onToggleSelect: () => void;
  onCopy: (item: MediaMetaRecord) => void;
  onEdit: (item: MediaMetaRecord) => void;
  onRequestDelete: (item: MediaMetaRecord) => void;
}) {
  const url = useResolvedMediaUrl(item.reference);

  return (
    <article
      className={`flex h-full flex-col border bg-white ${
        selected ? "border-[#C62828]" : "border-[#E5E5E5]"
      }`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F5F6F7] border-b border-[#E5E5E5]">
        {url ? (
          <img
            src={url}
            alt={item.altText || item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#999999]">
            <ImageIcon className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
        <label className="absolute left-2 top-2 inline-flex h-6 w-6 items-center justify-center bg-white/95 border border-[#E5E5E5] cursor-pointer">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleSelect}
            aria-label={`Select ${item.name}`}
            className="h-3.5 w-3.5 accent-[#C62828]"
          />
        </label>
      </div>

      <div className="flex flex-1 flex-col p-3.5 space-y-2">
        <div>
          <p
            className="truncate text-xs font-bold text-[#202124]"
            title={item.name}
          >
            {item.name}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777777] tabular-nums">
            {formatBytes(item.size)} ·{" "}
            {item.mimeType.replace("image/", "").toUpperCase()}
          </p>
        </div>

        <p className="text-xs text-[#555555] line-clamp-2 min-h-[32px]">
          {item.altText || (
            <span className="text-[#999999] italic">No alt text</span>
          )}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-[#E5E5E5]">
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex flex-1 min-h-[32px] items-center justify-center gap-1.5 border border-[#E5E5E5] px-2.5 text-xs font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Details</span>
          </button>
          <ActionDropdown
            ariaLabel={`Actions for ${item.name}`}
            size="sm"
            minWidth={204}
            items={[
              {
                id: "edit",
                label: "Edit Details & Alt Text",
                icon: Pencil,
                color: "default",
                onClick: () => onEdit(item),
              },
              {
                id: "copy",
                label:
                  copiedId === item.id
                    ? "Reference Copied"
                    : "Copy Image Reference",
                icon: copiedId === item.id ? Check : Copy,
                color: copiedId === item.id ? "success" : "info",
                onClick: () => onCopy(item),
              },
              {
                id: "delete",
                label: "Delete Image",
                icon: Trash2,
                color: "danger",
                dividerBefore: true,
                onClick: () => onRequestDelete(item),
              },
            ]}
          />
        </div>
      </div>
    </article>
  );
}

export function AdminMediaPage() {
  const dispatch = useAppDispatch();
  const mediaMeta = useAppSelector((state) => state.cms.mediaMeta);
  const profile = useAppSelector((state) => state.cms.profile);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<MediaMetaRecord | null>(null);
  const [editAltDraft, setEditAltDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MediaMetaRecord | null>(
    null,
  );
  const [bulkDeleteTargets, setBulkDeleteTargets] = useState<{
    rows: MediaMetaRecord[];
    clearSelection: () => void;
  } | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const totalSize = useMemo(
    () => mediaMeta.reduce((sum, m) => sum + (m.size || 0), 0),
    [mediaMeta],
  );

  const formatDate = (iso: string) =>
    profile.appearance.showNepaliDates
      ? formatNepaliShortDate(iso)
      : formatEnglishShortDate(iso);

  const handleOpenEdit = (item: MediaMetaRecord) => {
    setEditTarget(item);
    setEditAltDraft(item.altText);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    dispatch(
      updateMediaAlt({ id: editTarget.id, altText: editAltDraft.trim() }),
    );
    setNotice({
      type: "success",
      message: `Updated details for "${editTarget.name}".`,
    });
    setEditTarget(null);
  };

  const handleUploadFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    setUploading(true);
    setNotice(null);
    let savedCount = 0;
    let skippedCount = 0;

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        skippedCount += 1;
        continue;
      }
      try {
        const altText = file.name.replace(/\.[^.]+$/, "");
        const { media } = await adminApi.uploadMedia(file, altText);
        dispatch(addMediaMeta(media));
        savedCount += 1;
      } catch {
        skippedCount += 1;
      }
    }

    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (savedCount > 0) {
      setNotice({
        type: "success",
        message: `${savedCount} image${savedCount > 1 ? "s" : ""} uploaded to the media library.${
          skippedCount > 0 ? ` (${skippedCount} file(s) skipped.)` : ""
        }`,
      });
    } else if (skippedCount > 0) {
      setNotice({
        type: "error",
        message: "Please choose valid image files (JPG, PNG, WebP, GIF).",
      });
    }
  };

  const handleCopyRef = async (item: MediaMetaRecord) => {
    try {
      await navigator.clipboard.writeText(item.reference);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1800);
    } catch {
      setNotice({
        type: "info",
        message: `Image reference: ${item.reference}`,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (bulkDeleteTargets) {
      for (const row of bulkDeleteTargets.rows) {
        dispatch(deleteMediaMeta(row.id));
      }
      setNotice({
        type: "info",
        message: `${bulkDeleteTargets.rows.length} selected image(s) removed from the media library.`,
      });
      bulkDeleteTargets.clearSelection();
      setBulkDeleteTargets(null);
      return;
    }

    if (!deleteTarget) return;
    dispatch(deleteMediaMeta(deleteTarget.id));
    setNotice({
      type: "info",
      message: `"${deleteTarget.name}" removed from the media library.`,
    });
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202124]">
            Media Library
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Upload and reuse images across articles, authors, videos, and site
            settings.
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleUploadFiles}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F] disabled:opacity-50 cursor-pointer"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{uploading ? "Uploading..." : "Upload Images"}</span>
          </button>
        </div>
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Shared Media DataTable (Grid & Table Views) */}
      <DataTable
        data={mediaMeta}
        getRowId={(item) => item.id}
        title="Uploaded Media"
        subtitle="Browse thumbnails in Grid view or audit file sizes and alt text in Table view."
        toolbarExtra={
          <span className="hidden sm:inline font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555] tabular-nums whitespace-nowrap">
            Total: {formatBytes(totalSize)}
          </span>
        }
        headerAction={
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleUploadFiles}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F] disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{uploading ? "Uploading..." : "Upload Images"}</span>
            </button>
          </div>
        }
        searchable
        searchPlaceholder="Search media by file name, alt text, or reference..."
        searchAccessor={(m) =>
          `${m.name} ${m.altText} ${m.reference} ${m.mimeType}`
        }
        tabs={[
          { id: "all", label: "All" },
          {
            id: "jpeg",
            label: "JPEG",
            predicate: (m) =>
              m.mimeType.includes("jpeg") || m.mimeType.includes("jpg"),
          },
          {
            id: "png",
            label: "PNG",
            predicate: (m) => m.mimeType.includes("png"),
          },
          {
            id: "webp",
            label: "WebP",
            predicate: (m) => m.mimeType.includes("webp"),
          },
          {
            id: "other",
            label: "Other",
            predicate: (m) =>
              !m.mimeType.includes("jpeg") &&
              !m.mimeType.includes("jpg") &&
              !m.mimeType.includes("png") &&
              !m.mimeType.includes("webp"),
          },
        ]}
        defaultSort={{ columnId: "createdAt", direction: "desc" }}
        selectable
        bulkActions={[
          {
            id: "delete",
            label: "Delete Selected",
            icon: Trash2,
            color: "danger",
            tone: "danger",
            onAction: (rows, clearSelection) => {
              setBulkDeleteTargets({ rows, clearSelection });
            },
          },
        ]}
        compact={profile.appearance.compactTables}
        minTableWidthClass="min-w-[780px]"
        defaultViewMode="grid"
        gridClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4"
        defaultPageSize={12}
        pageSizeOptions={[8, 12, 24, 48]}
        emptyIcon={<ImageIcon className="h-7 w-7" aria-hidden="true" />}
        emptyTitle={
          mediaMeta.length === 0
            ? "No images uploaded yet"
            : "No matching images found"
        }
        emptyDescription={
          mediaMeta.length === 0
            ? "Select JPG, PNG, or WebP files from your device to add them to the media library for use in news articles, authors, and settings."
            : "Try a different keyword or reset the active filter."
        }
        emptyAction={
          mediaMeta.length === 0 ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-2 bg-[#202124] px-4 text-xs font-semibold text-white hover:bg-[#C62828] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Select Images from Computer</span>
            </button>
          ) : undefined
        }
        columns={[
          {
            id: "name",
            header: "File",
            sortValue: (m) => m.name,
            cell: (item) => (
              <div className="flex items-center gap-3 min-w-0">
                <MediaThumbnail item={item} />
                <div className="min-w-0">
                  <p
                    className="truncate max-w-[200px] text-xs font-bold text-[#202124]"
                    title={item.name}
                  >
                    {item.name}
                  </p>
                  <p className="truncate max-w-[200px] font-mono text-[11px] text-[#777777]">
                    {item.reference}
                  </p>
                </div>
              </div>
            ),
          },
          {
            id: "altText",
            header: "Alt Text",
            sortValue: (m) => m.altText,
            cellClassName: "max-w-[220px]",
            cell: (item) =>
              item.altText ? (
                <p
                  className="truncate text-xs text-[#444444]"
                  title={item.altText}
                >
                  {item.altText}
                </p>
              ) : (
                <span className="text-xs text-[#999999]">—</span>
              ),
          },
          {
            id: "mimeType",
            header: "Type",
            sortValue: (m) => m.mimeType,
            cellClassName:
              "font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555] whitespace-nowrap",
            cell: (item) => item.mimeType.replace("image/", "").toUpperCase(),
          },
          {
            id: "size",
            header: "Size",
            align: "right",
            sortValue: (m) => m.size || 0,
            cellClassName:
              "font-[family-name:var(--font-english)] text-xs font-semibold text-[#202124] tabular-nums whitespace-nowrap",
            cell: (item) => formatBytes(item.size),
          },
          {
            id: "createdAt",
            header: "Uploaded",
            sortValue: (m) => new Date(m.createdAt).getTime(),
            cellClassName:
              "whitespace-nowrap text-xs text-[#555555] tabular-nums",
            cell: (item) => formatDate(item.createdAt),
          },
        ]}
        renderActions={(item) => {
          const actions: ActionDropdownItem[] = [
            {
              id: "edit",
              label: "Edit Details & Alt Text",
              icon: Pencil,
              color: "default",
              onClick: () => handleOpenEdit(item),
            },
            {
              id: "copy",
              label:
                copiedId === item.id
                  ? "Reference Copied"
                  : "Copy Image Reference",
              icon: copiedId === item.id ? Check : Copy,
              color: copiedId === item.id ? "success" : "info",
              onClick: () => handleCopyRef(item),
            },
            {
              id: "delete",
              label: "Delete Image",
              icon: Trash2,
              color: "danger",
              dividerBefore: true,
              onClick: () => setDeleteTarget(item),
            },
          ];
          return (
            <ActionDropdown
              ariaLabel={`Actions for ${item.name}`}
              minWidth={208}
              items={actions}
            />
          );
        }}
        renderGridCard={(item, { selected, toggleSelect }) => (
          <MediaLibraryCard
            item={item}
            copiedId={copiedId}
            selected={selected}
            onToggleSelect={toggleSelect}
            onCopy={handleCopyRef}
            onEdit={handleOpenEdit}
            onRequestDelete={setDeleteTarget}
          />
        )}
      />

      {/* Edit Media Details Dialog */}
      <FormDialog
        open={Boolean(editTarget)}
        title="Edit Media Details"
        subtitle={
          editTarget
            ? `${editTarget.name} · ${formatBytes(editTarget.size)}`
            : undefined
        }
        size="md"
        onClose={() => setEditTarget(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="min-h-[40px] border border-[#CCCCCC] bg-white px-4 text-sm font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="media-details-form"
              className="inline-flex min-h-[40px] items-center gap-2 bg-[#C62828] px-5 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Save Changes</span>
            </button>
          </>
        }
      >
        {editTarget && (
          <form
            id="media-details-form"
            onSubmit={handleSaveEdit}
            className="space-y-4"
          >
            <MediaLargePreview item={editTarget} />

            <div className="flex items-center justify-between gap-2 border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs">
              <span className="truncate font-mono text-[#555555]">
                {editTarget.reference}
              </span>
              <button
                type="button"
                onClick={() => handleCopyRef(editTarget)}
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#202124] hover:text-[#C62828] cursor-pointer"
              >
                {copiedId === editTarget.id ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[#15803D]"
                      aria-hidden="true"
                    />
                    <span className="text-[#15803D]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Ref</span>
                  </>
                )}
              </button>
            </div>

            <div>
              <label
                htmlFor="media-alt-input"
                className="block text-xs font-semibold text-[#555555]"
              >
                Alt Text / Caption Description
              </label>
              <input
                id="media-alt-input"
                type="text"
                value={editAltDraft}
                onChange={(e) => setEditAltDraft(e.target.value)}
                placeholder="Describe this image for accessibility and captions..."
                className="mt-1.5 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 border-t border-[#E5E5E5] pt-3 text-xs text-[#555555] tabular-nums">
              <div>
                <p className="text-[11px] text-[#777777]">Format</p>
                <p className="font-semibold text-[#202124]">
                  {editTarget.mimeType.replace("image/", "").toUpperCase()}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#777777]">Size</p>
                <p className="font-semibold text-[#202124]">
                  {formatBytes(editTarget.size)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#777777]">Uploaded</p>
                <p className="font-semibold text-[#202124]">
                  {formatDate(editTarget.createdAt)}
                </p>
              </div>
            </div>
          </form>
        )}
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget || bulkDeleteTargets)}
        title={
          bulkDeleteTargets
            ? `Delete ${bulkDeleteTargets.rows.length} Selected Image(s)?`
            : "Delete Image?"
        }
        description={
          bulkDeleteTargets
            ? `Remove ${bulkDeleteTargets.rows.length} selected image(s) from the media library? Any articles referencing them will fall back cleanly.`
            : `Remove "${deleteTarget?.name ?? ""}" from the media library? Any article referencing it will fall back cleanly if not replaced.`
        }
        confirmLabel={bulkDeleteTargets ? "Delete Selected" : "Delete Image"}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setBulkDeleteTargets(null);
        }}
      />
    </div>
  );
}
