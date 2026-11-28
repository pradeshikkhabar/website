import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { EDITORIAL_IMAGES } from "../../config/assets";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  createVideo,
  deleteVideo,
  toggleVideoPublish,
  updateVideo,
} from "../../store/cmsSlice";
import type { VideoRecord } from "../../types/cms";
import {
  ensureUniqueSlug,
  isSafeUrl,
  resolveExternalVideoEmbed,
} from "../../utils/htmlSanitizer";
import {
  formatEnglishShortDate,
  formatNepaliShortDate,
} from "../../utils/nepaliDate";
import {
  ActionDropdown,
  type ActionDropdownItem,
} from "../../components/common/ActionDropdown";
import { EditorialImage } from "../../components/common/EditorialImage";
import { SearchSelect } from "../../components/common/SearchSelect";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { DataTable } from "../../components/admin/DataTable";
import { FormDialog } from "../../components/admin/FormDialog";
import { MediaPickerModal } from "../../components/admin/MediaPickerModal";
import {
  ToastMessage,
  type FeedbackNotice,
} from "../../components/admin/ToastMessage";

interface VideoFormState {
  id: string | null;
  title: string;
  description: string;
  thumbnail: string;
  videoUrl: string;
  category: string;
  publishedAt: string;
  duration: string;
  isPublished: boolean;
}

const DEFAULT_THUMBNAIL = EDITORIAL_IMAGES.province;

function toDateInputValue(iso: string): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime()))
    return new Date().toISOString().slice(0, 10);
  return parsed.toISOString().slice(0, 10);
}

export function AdminVideosPage() {
  const dispatch = useAppDispatch();
  const videos = useAppSelector((state) => state.cms.videos);
  const categories = useAppSelector((state) => state.cms.categories);
  const profile = useAppSelector((state) => state.cms.profile);

  const defaultCategory = categories[0]?.slug ?? "province";

  const emptyForm = (): VideoFormState => ({
    id: null,
    title: "",
    description: "",
    thumbnail: DEFAULT_THUMBNAIL,
    videoUrl: "",
    category: defaultCategory,
    publishedAt: toDateInputValue(new Date().toISOString()),
    duration: "04:00",
    isPublished: true,
  });

  const [form, setForm] = useState<VideoFormState>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [mediaOpen, setMediaOpen] = useState(false);
  const [previewVideo, setPreviewVideo] = useState<VideoRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VideoRecord | null>(null);
  const [bulkDeleteTargets, setBulkDeleteTargets] = useState<{
    rows: VideoRecord[];
    clearSelection: () => void;
  } | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.slug, c.nepaliName));
    return map;
  }, [categories]);

  const formatDate = (iso: string) =>
    profile.appearance.showNepaliDates
      ? formatNepaliShortDate(iso)
      : formatEnglishShortDate(iso);

  const formEmbedPreview = useMemo(
    () => resolveExternalVideoEmbed(form.videoUrl),
    [form.videoUrl],
  );

  const handleOpenCreate = () => {
    setForm(emptyForm());
    setFormError("");
    setShowForm(true);
    setNotice(null);
  };

  const handleOpenEdit = (video: VideoRecord) => {
    setForm({
      id: video.id,
      title: video.title,
      description: video.description,
      thumbnail: video.thumbnail || DEFAULT_THUMBNAIL,
      videoUrl: video.videoUrl,
      category: video.category,
      publishedAt: toDateInputValue(video.publishedAt),
      duration: video.duration ?? "",
      isPublished: video.isPublished,
    });
    setFormError("");
    setShowForm(true);
    setNotice(null);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setFormError("");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    const trimmedUrl = form.videoUrl.trim();

    if (!trimmedTitle) {
      setFormError("कृपया भिडियोको शीर्षक लेख्नुहोस्।");
      return;
    }

    if (trimmedUrl && !isSafeUrl(trimmedUrl, false)) {
      setFormError("भिडियो URL मान्य http:// वा https:// ठेगाना हुनुपर्छ।");
      return;
    }

    const now = new Date().toISOString();
    const publishedIso = form.publishedAt
      ? new Date(`${form.publishedAt}T09:00:00+05:45`).toISOString()
      : now;

    if (form.id) {
      const existing = videos.find((v) => v.id === form.id);
      const updated: VideoRecord = {
        id: form.id,
        title: trimmedTitle,
        slug:
          existing?.slug ??
          ensureUniqueSlug(
            trimmedTitle,
            videos.map((v) => v.slug),
          ),
        description: form.description.trim(),
        thumbnail: form.thumbnail || DEFAULT_THUMBNAIL,
        videoUrl: trimmedUrl,
        category: form.category || defaultCategory,
        publishedAt: publishedIso,
        updatedAt: now,
        isPublished: form.isPublished,
        duration: form.duration.trim() || undefined,
      };
      dispatch(updateVideo(updated));
      setNotice({
        type: "success",
        message: `भिडियो "${trimmedTitle}" सफलतापूर्वक अद्यावधिक गरियो।`,
      });
    } else {
      const newVideo: VideoRecord = {
        id: `vid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: trimmedTitle,
        slug: ensureUniqueSlug(
          trimmedTitle,
          videos.map((v) => v.slug),
        ),
        description: form.description.trim(),
        thumbnail: form.thumbnail || DEFAULT_THUMBNAIL,
        videoUrl: trimmedUrl,
        category: form.category || defaultCategory,
        publishedAt: publishedIso,
        updatedAt: now,
        isPublished: form.isPublished,
        duration: form.duration.trim() || undefined,
      };
      dispatch(createVideo(newVideo));
      setNotice({
        type: "success",
        message: `नयाँ भिडियो "${trimmedTitle}" थपियो।`,
      });
    }

    setShowForm(false);
    setForm(emptyForm());
  };

  const handleConfirmDelete = () => {
    if (bulkDeleteTargets) {
      bulkDeleteTargets.rows.forEach((row) => dispatch(deleteVideo(row.id)));
      setNotice({
        type: "info",
        message: `${bulkDeleteTargets.rows.length} वटा चयनित भिडियो हटाइयो।`,
      });
      bulkDeleteTargets.clearSelection();
      setBulkDeleteTargets(null);
      return;
    }

    if (!deleteTarget) return;
    dispatch(deleteVideo(deleteTarget.id));
    setNotice({
      type: "info",
      message: `भिडियो "${deleteTarget.title}" हटाइयो।`,
    });
    if (previewVideo?.id === deleteTarget.id) {
      setPreviewVideo(null);
    }
    setDeleteTarget(null);
  };

  const activePreviewEmbed = previewVideo
    ? resolveExternalVideoEmbed(previewVideo.videoUrl)
    : { type: "none" as const, src: "" };

  const buildVideoActions = (video: VideoRecord): ActionDropdownItem[] => {
    const trimmedUrl = video.videoUrl.trim();
    const safeExternal =
      trimmedUrl && isSafeUrl(trimmedUrl, false) ? trimmedUrl : "";
    return [
      {
        id: "preview",
        label: "Preview Video",
        icon: Play,
        color: "primary",
        onClick: () => setPreviewVideo(video),
      },
      {
        id: "edit",
        label: "Edit Video",
        icon: Pencil,
        color: "default",
        onClick: () => handleOpenEdit(video),
      },
      {
        id: "open-source",
        label: "Open Source URL",
        icon: ExternalLink,
        color: "info",
        href: safeExternal,
        hidden: !safeExternal,
      },
      {
        id: "toggle-publish",
        label: video.isPublished ? "Move to Draft" : "Publish Video",
        icon: video.isPublished ? EyeOff : CheckCircle2,
        color: video.isPublished ? "warning" : "success",
        dividerBefore: true,
        onClick: () => dispatch(toggleVideoPublish(video.id)),
      },
      {
        id: "delete",
        label: "Delete Video",
        icon: Trash2,
        color: "danger",
        dividerBefore: true,
        onClick: () => setDeleteTarget(video),
      },
    ];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202124]">
            Video Management
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Manage video stories displayed on the public portal’s Videos
            section.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Video</span>
        </button>
      </div>

      {/* Supported video link note */}
      <div className="flex items-start gap-3 border border-[#E5E5E5] bg-[#F5F6F7] px-4 py-3 text-xs text-[#444444]">
        <Video
          className="h-4 w-4 shrink-0 text-[#C62828] mt-0.5"
          aria-hidden="true"
        />
        <p className="leading-relaxed">
          <strong className="font-semibold text-[#202124]">
            Supported Video Sources:
          </strong>{" "}
          Paste a public YouTube, Vimeo, or direct MP4/WebM URL to embed and
          publish videos on the portal.
        </p>
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Create / Edit Video Dialog */}
      <FormDialog
        open={showForm}
        title={form.id ? "Edit Video Entry" : "Add New Video Entry"}
        subtitle="Attach a YouTube, Vimeo, or direct MP4 link and choose a thumbnail for the Videos portal."
        size="2xl"
        onClose={handleCloseForm}
        closeOnEscape={!mediaOpen}
        closeOnBackdrop={!mediaOpen}
        footer={
          <>
            <button
              type="button"
              onClick={handleCloseForm}
              className="min-h-[40px] border border-[#CCCCCC] bg-white px-4 text-sm font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="video-editor-form"
              className="inline-flex min-h-[40px] items-center gap-2 bg-[#C62828] px-5 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{form.id ? "Update Video" : "Save Video"}</span>
            </button>
          </>
        }
      >
        <form
          id="video-editor-form"
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {formError && (
            <div
              role="alert"
              className="lg:col-span-12 border border-[#C62828] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#C62828]"
            >
              {formError}
            </div>
          )}

          <div className="lg:col-span-7 space-y-4">
            <div>
              <label
                htmlFor="video-title"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Video Title *
              </label>
              <input
                id="video-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => {
                  setForm((f) => ({ ...f, title: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="भिडियोको शीर्षक लेख्नुहोस्..."
                className="w-full min-h-[42px] border border-[#CCCCCC] bg-white px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="video-url"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                External Video URL (YouTube, Vimeo, or MP4)
              </label>
              <input
                id="video-url"
                type="url"
                value={form.videoUrl}
                onChange={(e) => {
                  setForm((f) => ({ ...f, videoUrl: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                className="w-full min-h-[42px] border border-[#CCCCCC] bg-white px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="video-description"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Description
              </label>
              <textarea
                id="video-description"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="भिडियो रिपोर्टको संक्षिप्त विवरण..."
                className="w-full border border-[#CCCCCC] bg-white p-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="video-category"
                  className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
                >
                  Category
                </label>
                <SearchSelect
                  id="video-category"
                  ariaLabel="Video category"
                  value={form.category}
                  onChange={(val) => setForm((f) => ({ ...f, category: val }))}
                  options={categories.map((cat) => ({
                    value: cat.slug,
                    label: `${cat.nepaliName} (${cat.englishName})`,
                    keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
                  }))}
                  searchPlaceholder="Search categories..."
                  className="w-full"
                  triggerClassName="min-h-[42px]"
                />
              </div>

              <div>
                <label
                  htmlFor="video-date"
                  className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
                >
                  Published Date
                </label>
                <input
                  id="video-date"
                  type="date"
                  value={form.publishedAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, publishedAt: e.target.value }))
                  }
                  className="w-full min-h-[42px] border border-[#CCCCCC] bg-white px-3 text-sm text-[#202124] tabular-nums focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="video-duration"
                  className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
                >
                  Duration
                </label>
                <input
                  id="video-duration"
                  type="text"
                  value={form.duration}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, duration: e.target.value }))
                  }
                  placeholder="04:30"
                  className="w-full min-h-[42px] border border-[#CCCCCC] bg-white px-3 text-sm text-[#202124] tabular-nums focus:border-[#C62828] focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 pt-1 text-sm text-[#202124] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isPublished: e.target.checked }))
                }
                className="h-4 w-4 accent-[#C62828]"
              />
              <span className="font-medium">
                Publish immediately on public Videos page
              </span>
            </label>
          </div>

          {/* Thumbnail & Live Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#555555]">
                  Thumbnail Image
                </span>
                <button
                  type="button"
                  onClick={() => setMediaOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Choose Image</span>
                </button>
              </div>
              <div className="border border-[#E5E5E5] bg-[#F5F6F7]">
                <EditorialImage
                  src={form.thumbnail || DEFAULT_THUMBNAIL}
                  alt={form.title || "Video thumbnail"}
                  aspectClass="aspect-video"
                />
              </div>
            </div>

            {formEmbedPreview.type !== "none" && (
              <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#555555] mb-2">
                  External Video Link Preview ({formEmbedPreview.type})
                </p>
                {formEmbedPreview.type === "youtube" ||
                formEmbedPreview.type === "vimeo" ? (
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      src={formEmbedPreview.src}
                      title="Video preview"
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : formEmbedPreview.type === "direct" ? (
                  <video
                    src={formEmbedPreview.src}
                    controls
                    className="aspect-video w-full bg-black"
                  />
                ) : (
                  <a
                    href={formEmbedPreview.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C62828] hover:underline break-all"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    <span>{formEmbedPreview.src}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </form>
      </FormDialog>

      {/* Shared Videos DataTable (Table & Grid View) */}
      <DataTable
        data={videos}
        getRowId={(video) => video.id}
        title="Video Reports"
        subtitle="Switch between Table and Grid views, filter by category or publish status, and preview embeds."
        searchable
        searchPlaceholder="Search videos by title, description, or URL..."
        searchAccessor={(v) => `${v.title} ${v.description} ${v.videoUrl}`}
        tabs={[
          { id: "all", label: "All" },
          {
            id: "published",
            label: "Published",
            predicate: (v) => v.isPublished,
          },
          { id: "draft", label: "Drafts", predicate: (v) => !v.isPublished },
        ]}
        headerAction={
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Video</span>
          </button>
        }
        filters={[
          {
            id: "category",
            label: "Category",
            searchPlaceholder: "Search categories (Nepali or English)...",
            options: [
              { value: "all", label: "All Categories" },
              ...categories.map((c) => ({
                value: c.slug,
                label: c.nepaliName,
                description: c.englishName,
                keywords: `${c.nepaliName} ${c.englishName} ${c.slug}`,
              })),
            ],
            predicate: (v, selected) => v.category === selected,
          },
        ]}
        defaultSort={{ columnId: "publishedAt", direction: "desc" }}
        selectable
        bulkActions={[
          {
            id: "publish",
            label: "Publish Selected",
            icon: CheckCircle2,
            color: "success",
            tone: "success",
            onAction: (rows, clear) => {
              rows.forEach((v) => {
                if (!v.isPublished) dispatch(toggleVideoPublish(v.id));
              });
              setNotice({
                type: "success",
                message: `Published ${rows.length} selected video(s).`,
              });
              clear();
            },
          },
          {
            id: "draft",
            label: "Set as Draft",
            icon: EyeOff,
            color: "warning",
            onAction: (rows, clear) => {
              rows.forEach((v) => {
                if (v.isPublished) dispatch(toggleVideoPublish(v.id));
              });
              setNotice({
                type: "info",
                message: `Moved ${rows.length} selected video(s) to draft.`,
              });
              clear();
            },
          },
          {
            id: "delete",
            label: "Delete Selected",
            icon: Trash2,
            color: "danger",
            tone: "danger",
            dividerBefore: true,
            onAction: (rows, clearSelection) => {
              setBulkDeleteTargets({ rows, clearSelection });
            },
          },
        ]}
        compact={profile.appearance.compactTables}
        minTableWidthClass="min-w-[820px]"
        defaultPageSize={10}
        pageSizeOptions={[6, 10, 20]}
        emptyIcon={
          <Video className="h-8 w-8 text-[#999999]" aria-hidden="true" />
        }
        emptyTitle="No videos found matching your filter"
        emptyDescription='Click "Add Video" above to publish a new external video story.'
        emptyAction={
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Video</span>
          </button>
        }
        columns={[
          {
            id: "thumbnail",
            header: "Thumbnail",
            widthClass: "w-24",
            hideOnMobileAuto: true,
            cell: (video) => (
              <div className="relative w-20">
                <EditorialImage
                  src={video.thumbnail || DEFAULT_THUMBNAIL}
                  alt={video.title}
                  aspectClass="aspect-video"
                />
                {video.duration && (
                  <span className="absolute bottom-0.5 right-0.5 bg-[#202124]/90 px-1 text-[10px] font-semibold text-white tabular-nums">
                    {video.duration}
                  </span>
                )}
              </div>
            ),
          },
          {
            id: "title",
            header: "Video",
            cellClassName: "max-w-sm",
            sortValue: (v) => v.title,
            cell: (video) => (
              <div>
                <p className="line-clamp-2 font-semibold text-[#202124] leading-snug">
                  {video.title}
                </p>
                <p className="mt-0.5 font-[family-name:var(--font-english)] text-[11px] text-[#777777] truncate max-w-[240px]">
                  {video.videoUrl.trim() || "No external URL set"}
                </p>
              </div>
            ),
          },
          {
            id: "category",
            header: "Category",
            sortValue: (v) => categoryNameMap.get(v.category) ?? v.category,
            cellClassName:
              "whitespace-nowrap text-xs font-semibold text-[#C62828]",
            cell: (video) =>
              categoryNameMap.get(video.category) ?? video.category,
          },
          {
            id: "publishedAt",
            header: "Date",
            sortValue: (v) => new Date(v.publishedAt).getTime(),
            cellClassName:
              "whitespace-nowrap text-xs text-[#555555] tabular-nums",
            cell: (video) => formatDate(video.publishedAt),
          },
          {
            id: "status",
            header: "Status",
            sortValue: (v) => (v.isPublished ? "published" : "draft"),
            cellClassName: "whitespace-nowrap",
            cell: (video) => (
              <button
                type="button"
                onClick={() => dispatch(toggleVideoPublish(video.id))}
                className={`font-[family-name:var(--font-english)] text-xs font-semibold hover:underline ${
                  video.isPublished ? "text-[#15803D]" : "text-[#777777]"
                }`}
              >
                {video.isPublished ? "Published" : "Draft"}
              </button>
            ),
          },
        ]}
        renderActions={(video) => (
          <ActionDropdown
            ariaLabel={`Actions for ${video.title}`}
            minWidth={204}
            items={buildVideoActions(video)}
          />
        )}
        defaultViewMode="table"
        gridClassName="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4"
        renderGridCard={(video, { selected, toggleSelect }) => {
          const catLabel =
            categoryNameMap.get(video.category) ?? video.category;
          const hasUrl = Boolean(video.videoUrl.trim());
          return (
            <article
              className={`flex h-full flex-col border bg-white ${
                selected ? "border-[#C62828]" : "border-[#E5E5E5]"
              }`}
            >
              <div className="relative">
                <EditorialImage
                  src={video.thumbnail || DEFAULT_THUMBNAIL}
                  alt={video.title}
                  aspectClass="aspect-video"
                />
                <label className="absolute left-2 top-2 inline-flex h-6 w-6 items-center justify-center bg-white/95 border border-[#E5E5E5]">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={toggleSelect}
                    aria-label={`Select ${video.title}`}
                    className="h-3.5 w-3.5 accent-[#C62828]"
                  />
                </label>
                {video.duration && (
                  <span className="absolute bottom-2 right-2 bg-[#202124]/90 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                    {video.duration}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewVideo(video)}
                  aria-label={`Preview ${video.title}`}
                  className="absolute left-2 bottom-2 inline-flex items-center gap-1 bg-[#C62828] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#A31F1F]"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>Preview</span>
                </button>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="text-[#C62828]">{catLabel}</span>
                  <button
                    type="button"
                    onClick={() => dispatch(toggleVideoPublish(video.id))}
                    className={`font-[family-name:var(--font-english)] hover:underline ${
                      video.isPublished ? "text-[#15803D]" : "text-[#777777]"
                    }`}
                  >
                    {video.isPublished ? "Published" : "Draft"}
                  </button>
                </div>

                <h3 className="mt-2 text-sm font-bold text-[#202124] leading-snug line-clamp-2">
                  {video.title}
                </h3>

                {video.description && (
                  <p className="mt-1.5 text-xs text-[#555555] line-clamp-2 leading-relaxed">
                    {video.description}
                  </p>
                )}

                <div className="mt-auto pt-3 border-t border-[#E5E5E5] flex items-center justify-between text-xs text-[#777777]">
                  <span className="tabular-nums">
                    {formatDate(video.publishedAt)}
                  </span>
                  <span>{hasUrl ? "External URL linked" : "No URL set"}</span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(video)}
                    className="inline-flex flex-1 min-h-[34px] items-center justify-center gap-1.5 border border-[#E5E5E5] text-xs font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
                  >
                    <Play
                      className="h-3 w-3 fill-current text-[#C62828]"
                      aria-hidden="true"
                    />
                    <span>Preview</span>
                  </button>
                  <ActionDropdown
                    ariaLabel={`Actions for ${video.title}`}
                    triggerLabel="Actions"
                    size="sm"
                    minWidth={204}
                    items={buildVideoActions(video)}
                  />
                </div>
              </div>
            </article>
          );
        }}
      />

      {/* Video Preview Dialog */}
      <FormDialog
        open={Boolean(previewVideo)}
        title={previewVideo?.title ?? "Video Preview"}
        size="xl"
        onClose={() => setPreviewVideo(null)}
      >
        {previewVideo && (
          <div>
            {activePreviewEmbed.type === "youtube" ||
            activePreviewEmbed.type === "vimeo" ? (
              <div className="aspect-video w-full bg-black">
                <iframe
                  src={activePreviewEmbed.src}
                  title={previewVideo.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : activePreviewEmbed.type === "direct" ? (
              <video
                src={activePreviewEmbed.src}
                controls
                className="aspect-video w-full bg-black"
              />
            ) : activePreviewEmbed.type === "external" ? (
              <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-6 text-center space-y-3">
                <p className="text-sm text-[#202124]">
                  This video uses an external link that opens directly at its
                  source:
                </p>
                <a
                  href={activePreviewEmbed.src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#C62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A31F1F]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open External Video</span>
                </a>
              </div>
            ) : (
              <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-6 text-center">
                <p className="text-sm font-medium text-[#202124]">
                  No external video URL is attached to this entry yet.
                </p>
                <p className="mt-1 text-xs text-[#777777]">
                  Edit this video and add a YouTube, Vimeo, or direct MP4 URL to
                  enable embedded playback.
                </p>
              </div>
            )}
            {previewVideo.description && (
              <p className="mt-4 text-sm text-[#555555] leading-relaxed">
                {previewVideo.description}
              </p>
            )}
          </div>
        )}
      </FormDialog>

      <MediaPickerModal
        open={mediaOpen}
        currentValue={form.thumbnail}
        onSelect={(ref) => setForm((f) => ({ ...f, thumbnail: ref }))}
        onClose={() => setMediaOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget || bulkDeleteTargets)}
        title={
          bulkDeleteTargets
            ? `Delete ${bulkDeleteTargets.rows.length} Selected Video(s)?`
            : "Delete Video Entry?"
        }
        description={
          bulkDeleteTargets
            ? `Are you sure you want to permanently remove ${bulkDeleteTargets.rows.length} selected video(s) from the video library?`
            : `Are you sure you want to permanently remove "${deleteTarget?.title ?? ""}" from the video library?`
        }
        confirmLabel={bulkDeleteTargets ? "Delete Selected" : "Delete Video"}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setBulkDeleteTargets(null);
        }}
      />
    </div>
  );
}
