import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  FileText,
  Globe,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { createAuthor, deleteAuthor, updateAuthor } from "../../store/cmsSlice";
import type { AuthorRecord } from "../../types/cms";
import { isSafeUrl } from "../../utils/htmlSanitizer";
import { useResolvedMediaUrl } from "../../config/assets";
import {
  ActionDropdown,
  type ActionDropdownItem,
} from "../../components/common/ActionDropdown";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { DataTable } from "../../components/admin/DataTable";
import { FormDialog } from "../../components/admin/FormDialog";
import { MediaPickerModal } from "../../components/admin/MediaPickerModal";
import {
  ToastMessage,
  type FeedbackNotice,
} from "../../components/admin/ToastMessage";

interface AuthorFormState {
  id: string | null;
  name: string;
  designation: string;
  biography: string;
  profileImage: string;
  facebook: string;
  twitter: string;
  instagram: string;
  website: string;
  email: string;
  phone: string;
}

const TEAM_ROLE_PRESETS = [
  "प्रधान सम्पादक",
  "सम्पादक",
  "सह-सम्पादक",
  "कानुनी सल्लाहकार",
  "बजार व्यवस्थापक",
  "विशेष संवाददाता",
  "संवाददाता",
  "समाचार डेस्क",
] as const;

const EMPTY_FORM: AuthorFormState = {
  id: null,
  name: "",
  designation: "",
  biography: "",
  profileImage: "",
  facebook: "",
  twitter: "",
  instagram: "",
  website: "",
  email: "",
  phone: "",
};

function AuthorAvatar({
  src,
  name,
  size = "md",
}: {
  src: string;
  name: string;
  size?: "md" | "lg";
}) {
  const resolved = useResolvedMediaUrl(src);
  const dims = size === "lg" ? "h-16 w-16" : "h-12 w-12";
  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        className={`${dims} shrink-0 object-cover border border-[#E5E5E5] bg-[#F5F6F7]`}
      />
    );
  }
  return (
    <div
      className={`${dims} shrink-0 flex items-center justify-center border border-[#E5E5E5] bg-[#F5F6F7] text-[#555555]`}
    >
      <User className="h-5 w-5" aria-hidden="true" />
    </div>
  );
}

export function AdminAuthorsPage() {
  const dispatch = useAppDispatch();
  const authors = useAppSelector((state) => state.cms.authors);
  const articles = useAppSelector((state) => state.cms.articles);
  const profile = useAppSelector((state) => state.cms.profile);

  const [form, setForm] = useState<AuthorFormState>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [mediaOpen, setMediaOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AuthorRecord | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const articleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const author of authors) {
      const total = articles.filter(
        (a) => a.authorId === author.id || a.author === author.name,
      ).length;
      counts.set(author.id, total);
    }
    return counts;
  }, [authors, articles]);

  const handleOpenCreate = () => {
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
    setNotice(null);
  };

  const handleOpenEdit = (author: AuthorRecord) => {
    setForm({
      id: author.id,
      name: author.name,
      designation: author.designation,
      biography: author.biography,
      profileImage: author.profileImage,
      facebook: author.socialLinks.facebook,
      twitter: author.socialLinks.twitter,
      instagram: author.socialLinks.instagram,
      website: author.socialLinks.website,
      email: author.socialLinks.email ?? "",
      phone: author.socialLinks.phone ?? "",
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
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setFormError("कृपया लेखक वा डेस्कको नाम लेख्नुहोस्।");
      return;
    }

    const socialUrls = [
      form.facebook,
      form.twitter,
      form.instagram,
      form.website,
    ];
    for (const url of socialUrls) {
      if (url.trim() && !isSafeUrl(url, false)) {
        setFormError(
          "सामाजिक सञ्जाल वा वेबसाइट लिङ्क मान्य http:// वा https:// URL हुनुपर्छ।",
        );
        return;
      }
    }

    if (form.id) {
      const existing = authors.find((a) => a.id === form.id);
      const updated: AuthorRecord = {
        id: form.id,
        name: trimmedName,
        designation: form.designation.trim() || "संवाददाता",
        biography: form.biography.trim(),
        profileImage: form.profileImage,
        socialLinks: {
          facebook: form.facebook.trim(),
          twitter: form.twitter.trim(),
          instagram: form.instagram.trim(),
          website: form.website.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      dispatch(updateAuthor(updated));
      setNotice({
        type: "success",
        message: `लेखक "${trimmedName}" अद्यावधिक गरियो (सम्बन्धित समाचारको नाम पनि स्वतः अद्यावधिक भयो)।`,
      });
    } else {
      const created: AuthorRecord = {
        id: `author-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: trimmedName,
        designation: form.designation.trim() || "संवाददाता",
        biography: form.biography.trim(),
        profileImage: form.profileImage,
        socialLinks: {
          facebook: form.facebook.trim(),
          twitter: form.twitter.trim(),
          instagram: form.instagram.trim(),
          website: form.website.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
        createdAt: new Date().toISOString(),
      };
      dispatch(createAuthor(created));
      setNotice({
        type: "success",
        message: `नयाँ लेखक "${trimmedName}" थपियो।`,
      });
    }

    setShowForm(false);
    setForm(EMPTY_FORM);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    dispatch(deleteAuthor(deleteTarget.id));
    setNotice({
      type: "info",
      message: `लेखक "${deleteTarget.name}" हटाइयो।`,
    });
    setDeleteTarget(null);
  };

  const buildAuthorActions = (author: AuthorRecord): ActionDropdownItem[] => {
    const count = articleCounts.get(author.id) ?? 0;
    return [
      {
        id: "edit",
        label: "Edit Author Profile",
        icon: Pencil,
        color: "default",
        onClick: () => handleOpenEdit(author),
      },
      {
        id: "view-articles",
        label: "View Articles",
        badge: String(count),
        icon: FileText,
        color: "info",
        to: `/admin/news?q=${encodeURIComponent(author.name)}`,
        hidden: count === 0,
      },
      {
        id: "delete",
        label: "Delete Author",
        icon: Trash2,
        color: "danger",
        dividerBefore: true,
        onClick: () => setDeleteTarget(author),
      },
    ];
  };

  return (
    <div className="space-y-6">
      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Author Editor Dialog */}
      <FormDialog
        open={showForm}
        title={form.id ? "Edit Author Profile" : "Add New Author"}
        subtitle="Manage reporter bylines, desk biographies, and optional social links."
        size="xl"
        onClose={handleCloseForm}
        closeOnEscape={!mediaOpen}
        closeOnBackdrop={!mediaOpen}
        footer={
          <>
            <button
              type="button"
              onClick={handleCloseForm}
              className="min-h-[40px] border border-[#CCCCCC] bg-white px-4 text-sm font-semibold text-[#061B38] hover:border-[#061B38] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="author-editor-form"
              className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-5 text-sm font-semibold text-white hover:bg-[#D45F00] cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{form.id ? "Update Author" : "Save Author"}</span>
            </button>
          </>
        }
      >
        <form
          id="author-editor-form"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {formError && (
            <div
              role="alert"
              className="border border-[#F4750E] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#F4750E]"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 border border-[#E5E5E5] bg-[#F5F6F7] p-4">
            <AuthorAvatar
              src={form.profileImage}
              name={form.name || "Author"}
              size="lg"
            />
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">
                Profile Photograph
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMediaOpen(true)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 bg-[#061B38] px-3 text-xs font-semibold text-white hover:bg-[#F4750E] cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Choose Photo</span>
                </button>
                {form.profileImage && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, profileImage: "" }))}
                    className="min-h-[34px] border border-[#CCCCCC] bg-white px-3 text-xs font-semibold text-[#555555] hover:border-[#061B38] hover:text-[#061B38] cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="author-name"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Author / Desk Name *
              </label>
              <input
                id="author-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({ ...f, name: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="उदा: रमेश अधिकारी वा प्रदेशिक खबर डेस्क"
                className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-designation"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Position / Designation (पद)
              </label>
              <input
                id="author-designation"
                type="text"
                value={form.designation}
                onChange={(e) =>
                  setForm((f) => ({ ...f, designation: e.target.value }))
                }
                placeholder="उदा: प्रधान सम्पादक, सम्पादक, संवाददाता"
                className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TEAM_ROLE_PRESETS.map((preset) => {
                  const selected = form.designation.trim() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, designation: preset }))
                      }
                      className={`border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        selected
                          ? "border-[#F4750E] bg-[#FFF7ED] text-[#D45F00]"
                          : "border-[#E5E5E5] bg-[#F5F6F7] text-[#555555] hover:border-[#061B38] hover:text-[#061B38]"
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="author-bio"
              className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
            >
              Biography
            </label>
            <textarea
              id="author-bio"
              rows={3}
              value={form.biography}
              onChange={(e) =>
                setForm((f) => ({ ...f, biography: e.target.value }))
              }
              placeholder="संवाददाता वा सम्पादकीय डेस्कको संक्षिप्त परिचय..."
              className="w-full border border-[#CCCCCC] p-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="author-email"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Contact Email
              </label>
              <input
                id="author-email"
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm((f) => ({ ...f, email: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="name@pradeshikkhabar.com"
                className="w-full min-h-[40px] border border-[#CCCCCC] px-3 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-phone"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Contact Phone
              </label>
              <input
                id="author-phone"
                type="text"
                value={form.phone}
                onChange={(e) => {
                  setForm((f) => ({ ...f, phone: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="+977-98..."
                className="w-full min-h-[40px] border border-[#CCCCCC] px-3 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-fb"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Facebook URL
              </label>
              <input
                id="author-fb"
                type="url"
                value={form.facebook}
                onChange={(e) => {
                  setForm((f) => ({ ...f, facebook: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="https://facebook.com/..."
                className="w-full min-h-[40px] border border-[#CCCCCC] px-3 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-tw"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                X / Twitter URL
              </label>
              <input
                id="author-tw"
                type="url"
                value={form.twitter}
                onChange={(e) => {
                  setForm((f) => ({ ...f, twitter: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="https://x.com/..."
                className="w-full min-h-[40px] border border-[#CCCCCC] px-3 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-ig"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Instagram URL
              </label>
              <input
                id="author-ig"
                type="url"
                value={form.instagram}
                onChange={(e) => {
                  setForm((f) => ({ ...f, instagram: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="https://instagram.com/..."
                className="w-full min-h-[40px] border border-[#CCCCCC] px-3 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="author-web"
                className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
              >
                Website URL
              </label>
              <input
                id="author-web"
                type="url"
                value={form.website}
                onChange={(e) => {
                  setForm((f) => ({ ...f, website: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="https://..."
                className="w-full min-h-[40px] border border-[#CCCCCC] px-3 text-xs text-[#061B38] focus:border-[#F4750E] focus:outline-none"
              />
            </div>
          </div>
        </form>
      </FormDialog>

      {/* Shared Authors DataTable (Table & Grid View) */}
      <DataTable
        data={authors}
        getRowId={(author) => author.id}
        title="Authors Directory"
        subtitle="Click column headers to sort or switch between Table and Card views."
        searchable
        searchPlaceholder="Search authors by name, designation, or biography..."
        searchAccessor={(a) => `${a.name} ${a.designation} ${a.biography}`}
        headerAction={
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#F4750E] px-4 text-sm font-semibold text-white hover:bg-[#D45F00]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Author</span>
          </button>
        }
        tabs={[
          { id: "all", label: "All" },
          {
            id: "active-writers",
            label: "With Articles",
            predicate: (a) => (articleCounts.get(a.id) ?? 0) > 0,
          },
          {
            id: "no-articles",
            label: "No Articles",
            predicate: (a) => (articleCounts.get(a.id) ?? 0) === 0,
          },
        ]}
        defaultSort={{ columnId: "articles", direction: "desc" }}
        compact={profile.appearance.compactTables}
        minTableWidthClass="min-w-[740px]"
        defaultPageSize={10}
        pageSizeOptions={[5, 10, 20]}
        emptyTitle="No authors found"
        emptyDescription='Try adjusting your search or click "Add Author" to add a reporter or desk.'
        emptyAction={
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-4 text-sm font-semibold text-white hover:bg-[#D45F00]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Author</span>
          </button>
        }
        columns={[
          {
            id: "name",
            header: "Author / Desk",
            sortValue: (a) => a.name,
            cell: (author) => (
              <div className="flex items-center gap-3 min-w-0">
                <AuthorAvatar src={author.profileImage} name={author.name} />
                <div className="min-w-0">
                  <p className="font-bold text-[#061B38] truncate">
                    {author.name}
                  </p>
                  {author.biography && (
                    <p className="mt-0.5 text-xs text-[#666666] line-clamp-1 max-w-xs">
                      {author.biography}
                    </p>
                  )}
                </div>
              </div>
            ),
          },
          {
            id: "designation",
            header: "Designation",
            sortValue: (a) => a.designation,
            cellClassName:
              "whitespace-nowrap text-xs font-semibold text-[#F4750E]",
            cell: (author) => author.designation,
          },
          {
            id: "articles",
            header: "Articles",
            align: "right",
            sortValue: (a) => articleCounts.get(a.id) ?? 0,
            cellClassName:
              "font-[family-name:var(--font-english)] text-xs font-bold text-[#061B38] tabular-nums whitespace-nowrap",
            cell: (author) => articleCounts.get(author.id) ?? 0,
          },
          {
            id: "links",
            header: "Social Links",
            cellClassName: "text-xs text-[#555555] whitespace-nowrap",
            cell: (author) => {
              const links = [
                author.socialLinks.facebook && {
                  label: "FB",
                  href: author.socialLinks.facebook,
                },
                author.socialLinks.twitter && {
                  label: "X",
                  href: author.socialLinks.twitter,
                },
                author.socialLinks.instagram && {
                  label: "IG",
                  href: author.socialLinks.instagram,
                },
                author.socialLinks.website && {
                  label: "Web",
                  href: author.socialLinks.website,
                },
              ].filter(Boolean) as { label: string; href: string }[];

              if (links.length === 0) {
                return <span className="text-[#999999]">—</span>;
              }
              return (
                <div className="inline-flex items-center gap-2 font-[family-name:var(--font-english)] font-semibold">
                  {links.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F4750E] hover:underline"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              );
            },
          },
        ]}
        renderActions={(author) => (
          <ActionDropdown
            ariaLabel={`Actions for ${author.name}`}
            minWidth={204}
            items={buildAuthorActions(author)}
          />
        )}
        defaultViewMode="table"
        gridClassName="grid grid-cols-1 md:grid-cols-2 gap-4 p-4"
        renderGridCard={(author) => {
          const count = articleCounts.get(author.id) ?? 0;
          const hasSocials = Object.values(author.socialLinks).some(Boolean);
          return (
            <article className="flex h-full flex-col justify-between border border-[#E5E5E5] bg-white p-5">
              <div className="flex items-start gap-4">
                <AuthorAvatar src={author.profileImage} name={author.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#061B38] leading-snug">
                        {author.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#F4750E] mt-0.5">
                        {author.designation}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#555555] tabular-nums shrink-0">
                      <FileText
                        className="h-3.5 w-3.5 text-[#777777]"
                        aria-hidden="true"
                      />
                      <span>{count}</span>
                    </span>
                  </div>

                  {author.biography && (
                    <p className="mt-2.5 text-xs text-[#555555] leading-relaxed">
                      {author.biography}
                    </p>
                  )}

                  {hasSocials && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#555555]">
                      {author.socialLinks.facebook && (
                        <a
                          href={author.socialLinks.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#F4750E] hover:underline"
                        >
                          Facebook
                        </a>
                      )}
                      {author.socialLinks.twitter && (
                        <a
                          href={author.socialLinks.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#F4750E] hover:underline"
                        >
                          X / Twitter
                        </a>
                      )}
                      {author.socialLinks.instagram && (
                        <a
                          href={author.socialLinks.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#F4750E] hover:underline"
                        >
                          Instagram
                        </a>
                      )}
                      {author.socialLinks.website && (
                        <a
                          href={author.socialLinks.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-[#F4750E] hover:underline"
                        >
                          <Globe className="h-3 w-3" />
                          <span>Website</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-end border-t border-[#E5E5E5] pt-3">
                <ActionDropdown
                  ariaLabel={`Actions for ${author.name}`}
                  triggerLabel="Actions"
                  size="sm"
                  minWidth={204}
                  items={buildAuthorActions(author)}
                />
              </div>
            </article>
          );
        }}
      />

      <MediaPickerModal
        open={mediaOpen}
        currentValue={form.profileImage}
        onSelect={(ref) => setForm((f) => ({ ...f, profileImage: ref }))}
        onClose={() => setMediaOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Author?"
        description={`Remove "${deleteTarget?.name ?? ""}" from the authors directory? Existing articles will retain their saved author name text.`}
        confirmLabel="Delete Author"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
