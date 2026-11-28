import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  PenSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  createCategory,
  deleteCategory,
  toggleCategoryActive,
  updateCategory,
} from "../../store/cmsSlice";
import type { CategoryRecord } from "../../types/cms";
import { generateSlug } from "../../utils/htmlSanitizer";
import { useDocumentSeo } from "../../utils/seo";
import { ActionDropdown } from "../../components/common/ActionDropdown";
import { SearchSelect } from "../../components/common/SearchSelect";
import { DataTable } from "../../components/admin/DataTable";
import { FormDialog } from "../../components/admin/FormDialog";
import {
  ToastMessage,
  type FeedbackNotice,
} from "../../components/admin/ToastMessage";

interface CategoryFormState {
  nepaliName: string;
  englishName: string;
  slug: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  isActive: boolean;
}

const EMPTY_FORM: CategoryFormState = {
  nepaliName: "",
  englishName: "",
  slug: "",
  description: "",
  seoTitle: "",
  seoDescription: "",
  isActive: true,
};

export function AdminCategoriesPage() {
  const dispatch = useAppDispatch();
  const { categories, articles, profile } = useAppSelector(
    (state) => state.cms,
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategoryRecord | null>(null);
  const [reassignSlug, setReassignSlug] = useState("");

  useDocumentSeo({
    title: "Category Management | Admin – Pradeshik Khabar",
    description: "Manage dynamic public portal categories.",
    noIndex: true,
  });

  const articleCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const article of articles) {
      counts.set(article.category, (counts.get(article.category) ?? 0) + 1);
    }
    return counts;
  }, [articles]);

  const openCreateDialog = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  };

  const startEdit = (cat: CategoryRecord) => {
    setEditing(cat);
    setForm({
      nepaliName: cat.nepaliName,
      englishName: cat.englishName,
      slug: cat.slug,
      description: cat.description,
      seoTitle: cat.seoTitle,
      seoDescription: cat.seoDescription,
      isActive: cat.isActive,
    });
    setFormError("");
    setFormOpen(true);
  };

  const closeFormDialog = () => {
    setFormOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nepaliName = form.nepaliName.trim();
    const englishName = form.englishName.trim();
    const normalizedSlug = generateSlug(
      form.slug.trim() || englishName,
      "category",
    );

    if (!nepaliName || !englishName) {
      setFormError("Both Nepali name and English name are required.");
      return;
    }

    const duplicate = categories.find(
      (c) =>
        c.slug.toLowerCase() === normalizedSlug.toLowerCase() &&
        c.id !== editing?.id,
    );
    if (duplicate) {
      setFormError(
        `Slug "${normalizedSlug}" is already in use by "${duplicate.nepaliName}". Please choose a unique slug.`,
      );
      return;
    }

    const now = new Date().toISOString();
    if (editing) {
      dispatch(
        updateCategory({
          previousSlug: editing.slug,
          category: {
            ...editing,
            nepaliName,
            englishName,
            slug: normalizedSlug,
            description: form.description.trim(),
            seoTitle:
              form.seoTitle.trim() ||
              `${nepaliName} समाचार | प्रदेशिक खबर – Pradeshik Khabar`,
            seoDescription:
              form.seoDescription.trim() || form.description.trim(),
            isActive: form.isActive,
            updatedAt: now,
          },
        }),
      );
      setNotice({
        type: "success",
        message: `Updated category "${nepaliName}" (/category/${normalizedSlug}). Public navigation updated.`,
      });
    } else {
      dispatch(
        createCategory({
          id: `cat-${Date.now().toString(36)}`,
          nepaliName,
          englishName,
          slug: normalizedSlug,
          description: form.description.trim(),
          seoTitle:
            form.seoTitle.trim() ||
            `${nepaliName} समाचार | प्रदेशिक खबर – Pradeshik Khabar`,
          seoDescription: form.seoDescription.trim() || form.description.trim(),
          isActive: form.isActive,
          createdAt: now,
          updatedAt: now,
        }),
      );
      setNotice({
        type: "success",
        message: `Added category "${nepaliName}" at /category/${normalizedSlug}.`,
      });
    }

    closeFormDialog();
  };

  const openDeleteModal = (cat: CategoryRecord) => {
    setDeleteTarget(cat);
    const other = categories.find((c) => c.id !== cat.id);
    setReassignSlug(other?.slug ?? "");
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const assignedCount = articleCounts.get(deleteTarget.slug) ?? 0;

    if (categories.length <= 1) {
      setNotice({
        type: "error",
        message: "At least one category must remain in the portal.",
      });
      setDeleteTarget(null);
      return;
    }

    if (assignedCount > 0 && !reassignSlug) {
      setNotice({
        type: "error",
        message:
          "Select a destination category to reassign existing articles before deleting.",
      });
      return;
    }

    dispatch(
      deleteCategory({
        id: deleteTarget.id,
        reassignToSlug: assignedCount > 0 ? reassignSlug : undefined,
      }),
    );
    setNotice({
      type: "success",
      message:
        assignedCount > 0
          ? `Reassigned ${assignedCount} article(s) and deleted category "${deleteTarget.nepaliName}".`
          : `Deleted category "${deleteTarget.nepaliName}".`,
    });
    if (editing?.id === deleteTarget.id) {
      closeFormDialog();
    }
    setDeleteTarget(null);
  };

  const deleteTargetAssignedCount = deleteTarget
    ? (articleCounts.get(deleteTarget.slug) ?? 0)
    : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202124]">
            Category Management
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Organize dynamic portal categories served at /category/:type and
            public navigation.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateDialog}
          className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
        </button>
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Full-Width Categories DataTable */}
      <DataTable
        data={categories}
        getRowId={(cat) => cat.id}
        title="Portal Categories"
        subtitle="Click any status to toggle public navigation visibility, or edit metadata in a dialog."
        headerAction={
          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Category</span>
          </button>
        }
        searchable
        searchPlaceholder="Search categories by name, slug, or description..."
        searchAccessor={(cat) =>
          `${cat.nepaliName} ${cat.englishName} ${cat.slug} ${cat.description}`
        }
        tabs={[
          { id: "all", label: "All" },
          { id: "active", label: "Active", predicate: (c) => c.isActive },
          { id: "inactive", label: "Inactive", predicate: (c) => !c.isActive },
        ]}
        compact={profile.appearance.compactTables}
        minTableWidthClass="min-w-[680px]"
        defaultPageSize={10}
        pageSizeOptions={[5, 10, 20]}
        emptyTitle="No matching categories found"
        emptyDescription='Try clearing your search or click "Add Category" to create a new section.'
        emptyAction={
          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Category</span>
          </button>
        }
        columns={[
          {
            id: "name",
            header: "Category",
            sortValue: (cat) => cat.englishName,
            cell: (cat) => (
              <div>
                <p className="font-bold text-[#202124]">{cat.nepaliName}</p>
                <p className="font-[family-name:var(--font-english)] text-xs text-[#777777]">
                  {cat.englishName}
                </p>
              </div>
            ),
          },
          {
            id: "slug",
            header: "Slug",
            sortValue: (cat) => cat.slug,
            cellClassName:
              "font-[family-name:var(--font-english)] text-xs text-[#555555] whitespace-nowrap",
            cell: (cat) => `/category/${cat.slug}`,
          },
          {
            id: "description",
            header: "Description",
            cellClassName: "max-w-xs",
            cell: (cat) =>
              cat.description ? (
                <p className="text-xs text-[#555555] line-clamp-2">
                  {cat.description}
                </p>
              ) : (
                <span className="text-xs text-[#999999]">—</span>
              ),
          },
          {
            id: "articles",
            header: "Articles",
            align: "right",
            sortValue: (cat) => articleCounts.get(cat.slug) ?? 0,
            cellClassName:
              "font-[family-name:var(--font-english)] text-xs font-bold text-[#202124] tabular-nums whitespace-nowrap",
            cell: (cat) => articleCounts.get(cat.slug) ?? 0,
          },
          {
            id: "status",
            header: "Status",
            sortValue: (cat) => (cat.isActive ? "active" : "inactive"),
            cellClassName: "whitespace-nowrap",
            cell: (cat) => (
              <button
                type="button"
                onClick={() => dispatch(toggleCategoryActive(cat.id))}
                className={`font-[family-name:var(--font-english)] text-xs font-semibold underline-offset-2 hover:underline cursor-pointer ${
                  cat.isActive ? "text-[#16A34A]" : "text-[#777777]"
                }`}
              >
                {cat.isActive ? "Active" : "Inactive"}
              </button>
            ),
          },
        ]}
        renderActions={(cat) => (
          <ActionDropdown
            ariaLabel={`Actions for ${cat.nepaliName}`}
            minWidth={210}
            items={[
              {
                id: "edit",
                label: "Edit Category",
                icon: PenSquare,
                color: "default",
                onClick: () => startEdit(cat),
              },
              {
                id: "view-category",
                label: "View Public Section",
                icon: ExternalLink,
                color: "info",
                to: `/category/${cat.slug}`,
              },
              {
                id: "toggle-active",
                label: cat.isActive ? "Deactivate in Nav" : "Activate in Nav",
                icon: cat.isActive ? EyeOff : Eye,
                color: cat.isActive ? "warning" : "success",
                dividerBefore: true,
                onClick: () => dispatch(toggleCategoryActive(cat.id)),
              },
              {
                id: "delete",
                label: "Delete Category",
                icon: Trash2,
                color: "danger",
                dividerBefore: true,
                onClick: () => openDeleteModal(cat),
              },
            ]}
          />
        )}
      />

      {/* Create / Edit Category Dialog */}
      <FormDialog
        open={formOpen}
        title={editing ? "Edit Category" : "Add New Category"}
        subtitle={
          editing
            ? `Updating "/category/${editing.slug}" syncs public navigation and linked articles.`
            : "Create a new section that immediately becomes available at /category/:slug."
        }
        size="lg"
        onClose={closeFormDialog}
        footer={
          <>
            <button
              type="button"
              onClick={closeFormDialog}
              className="min-h-[40px] border border-[#CCCCCC] bg-white px-4 text-sm font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="category-editor-form"
              className="inline-flex min-h-[40px] items-center gap-2 bg-[#C62828] px-5 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{editing ? "Save Category Changes" : "Add Category"}</span>
            </button>
          </>
        }
      >
        <form
          id="category-editor-form"
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {formError && (
            <div
              role="alert"
              className="border border-[#C62828] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#C62828]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cat-nepali"
                className="block text-xs font-semibold text-[#555555]"
              >
                Nepali Name <span className="text-[#C62828]">*</span>
              </label>
              <input
                id="cat-nepali"
                type="text"
                value={form.nepaliName}
                onChange={(e) => {
                  setForm((p) => ({ ...p, nepaliName: e.target.value }));
                  if (formError) setFormError("");
                }}
                placeholder="जस्तै: प्रविधि"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cat-english"
                className="block text-xs font-semibold text-[#555555]"
              >
                English Name <span className="text-[#C62828]">*</span>
              </label>
              <input
                id="cat-english"
                type="text"
                value={form.englishName}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({
                    ...p,
                    englishName: val,
                    slug: editing ? p.slug : generateSlug(val, "category"),
                  }));
                  if (formError) setFormError("");
                }}
                placeholder="e.g. Technology"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cat-slug"
              className="block text-xs font-semibold text-[#555555]"
            >
              URL Slug (/category/:type){" "}
              <span className="text-[#C62828]">*</span>
            </label>
            <input
              id="cat-slug"
              type="text"
              value={form.slug}
              onChange={(e) => {
                setForm((p) => ({ ...p, slug: e.target.value }));
                if (formError) setFormError("");
              }}
              placeholder="technology"
              className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cat-desc"
              className="block text-xs font-semibold text-[#555555]"
            >
              Category Description
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="वर्गको संक्षिप्त परिचय..."
              className="mt-1 w-full border border-[#CCCCCC] p-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E5E5E5] pt-4">
            <div>
              <label
                htmlFor="cat-seo-title"
                className="block text-xs font-semibold text-[#555555]"
              >
                SEO Title (Optional)
              </label>
              <input
                id="cat-seo-title"
                type="text"
                value={form.seoTitle}
                onChange={(e) =>
                  setForm((p) => ({ ...p, seoTitle: e.target.value }))
                }
                placeholder="Auto-generated if left blank"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cat-seo-desc"
                className="block text-xs font-semibold text-[#555555]"
              >
                SEO Meta Description (Optional)
              </label>
              <input
                id="cat-seo-desc"
                type="text"
                value={form.seoDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, seoDescription: e.target.value }))
                }
                placeholder="Defaults to category description"
                className="mt-1 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between border-t border-[#E5E5E5] pt-3.5 text-sm font-medium text-[#202124] cursor-pointer">
            <span>Active in Public Navigation</span>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) =>
                setForm((p) => ({ ...p, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-[#C62828]"
            />
          </label>
        </form>
      </FormDialog>

      {/* Category Delete / Reassignment Dialog */}
      <FormDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.nepaliName ?? ""}"?`}
        size="md"
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="min-h-[38px] border border-[#CCCCCC] bg-white px-4 text-sm font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="min-h-[38px] bg-[#C62828] px-4 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
            >
              {deleteTargetAssignedCount > 0
                ? "Reassign & Delete"
                : "Delete Category"}
            </button>
          </>
        }
      >
        {deleteTarget &&
          (deleteTargetAssignedCount > 0 ? (
            <div className="space-y-3 text-sm text-[#444444]">
              <p>
                This category currently has{" "}
                <strong className="text-[#C62828] tabular-nums">
                  {deleteTargetAssignedCount}
                </strong>{" "}
                assigned article(s). You must reassign those articles to another
                category before deleting it.
              </p>
              <div>
                <label
                  htmlFor="reassign-category"
                  className="block text-xs font-semibold text-[#202124]"
                >
                  Reassign articles to:
                </label>
                <SearchSelect
                  id="reassign-category"
                  ariaLabel="Reassign articles to category"
                  value={reassignSlug}
                  onChange={(val) => setReassignSlug(val)}
                  options={categories
                    .filter((c) => c.id !== deleteTarget.id)
                    .map((c) => ({
                      value: c.slug,
                      label: `${c.nepaliName} (${c.englishName})`,
                      keywords: `${c.nepaliName} ${c.englishName} ${c.slug}`,
                    }))}
                  searchPlaceholder="Search target category..."
                  className="mt-1.5 w-full"
                />
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#555555]">
              No articles are currently assigned to this category. Confirm to
              permanently delete it.
            </p>
          ))}
      </FormDialog>
    </div>
  );
}
