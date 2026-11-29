import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  EyeOff,
  FileEdit,
  PenSquare,
  Plus,
  Trash2,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { deleteArticle, setArticleStatus } from '../../store/cmsSlice';
import type { ArticleStatus, NewsArticle } from '../../types/news';
import { useDocumentSeo } from '../../utils/seo';
import { formatEnglishShortDate, formatNepaliShortDate } from '../../utils/nepaliDate';
import { ActionDropdown } from '../../components/common/ActionDropdown';
import { EditorialImage } from '../../components/common/EditorialImage';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import {
  DataTable,
  type DataTableBulkAction,
  type DataTableColumn,
  type DataTableFilter,
  type DataTableTab,
} from '../../components/admin/DataTable';
import { ToastMessage, type FeedbackNotice } from '../../components/admin/ToastMessage';

type QuickTab = 'all' | 'published' | 'draft' | 'unpublished' | 'featured' | 'breaking';

function resolveArticleStatus(article: NewsArticle): ArticleStatus {
  return article.status ?? (article.isPublished ? 'published' : 'draft');
}

export function AdminNewsListPage() {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { articles, categories, profile } = useAppSelector((state) => state.cms);

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') ?? 'all');
  const [quickTab, setQuickTab] = useState<QuickTab>(() => {
    const param = searchParams.get('status');
    if (param === 'published' || param === 'draft' || param === 'unpublished') {
      return param;
    }
    return 'all';
  });

  const [deleteTarget, setDeleteTarget] = useState<NewsArticle | null>(null);
  const [bulkDeleteTargets, setBulkDeleteTargets] = useState<{
    rows: NewsArticle[];
    clearSelection: () => void;
  } | null>(null);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  useDocumentSeo({
    title: 'News Management | Admin – Pradeshik Khabar',
    description: 'Manage, filter, publish, unpublish, and edit Pradeshik Khabar news articles.',
    noIndex: true,
  });

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null && paramQ !== search) {
      setSearch(paramQ);
    }
  }, [searchParams]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.nepaliName])),
    [categories]
  );

  const formatDate = (iso: string) =>
    profile.appearance.showNepaliDates
      ? formatNepaliShortDate(iso)
      : formatEnglishShortDate(iso);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (!value.trim() && searchParams.get('q')) {
      const next = new URLSearchParams(searchParams);
      next.delete('q');
      setSearchParams(next, { replace: true });
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setQuickTab('all');
    if (searchParams.toString()) {
      setSearchParams(new URLSearchParams(), { replace: true });
    }
  };

  const handleStatusChange = (article: NewsArticle, nextStatus: ArticleStatus) => {
    dispatch(setArticleStatus({ id: article.id, status: nextStatus }));
    const label =
      nextStatus === 'published'
        ? 'published and visible on the public website'
        : nextStatus === 'draft'
          ? 'saved as draft'
          : 'unpublished from the public website';
    setNotice({
      type: 'success',
      message: `"${article.title.slice(0, 48)}..." is now ${label}.`,
    });
  };

  const handleConfirmDelete = () => {
    if (bulkDeleteTargets) {
      bulkDeleteTargets.rows.forEach((row) => dispatch(deleteArticle(row.id)));
      setNotice({
        type: 'success',
        message: `Deleted ${bulkDeleteTargets.rows.length} selected article(s).`,
      });
      bulkDeleteTargets.clearSelection();
      setBulkDeleteTargets(null);
      return;
    }

    if (!deleteTarget) return;
    dispatch(deleteArticle(deleteTarget.id));
    setNotice({
      type: 'success',
      message: `Deleted "${deleteTarget.title}".`,
    });
    setDeleteTarget(null);
  };

  const tabs: DataTableTab<NewsArticle>[] = useMemo(
    () => [
      { id: 'all', label: 'All' },
      {
        id: 'published',
        label: 'Published',
        predicate: (a) => resolveArticleStatus(a) === 'published',
      },
      {
        id: 'draft',
        label: 'Drafts',
        predicate: (a) => resolveArticleStatus(a) === 'draft',
      },
      {
        id: 'unpublished',
        label: 'Unpublished',
        predicate: (a) => resolveArticleStatus(a) === 'unpublished',
      },
      { id: 'featured', label: 'Featured', predicate: (a) => a.isFeatured },
      { id: 'breaking', label: 'Breaking', predicate: (a) => a.isBreaking },
    ],
    []
  );

  const filters: DataTableFilter<NewsArticle>[] = useMemo(
    () => [
      {
        id: 'category',
        label: 'Category',
        searchPlaceholder: 'Search categories (Nepali or English)...',
        value: categoryFilter,
        onChange: setCategoryFilter,
        options: [
          { value: 'all', label: 'All Categories' },
          ...categories.map((cat) => ({
            value: cat.slug,
            label: `${cat.nepaliName} (${cat.englishName})`,
            keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
          })),
        ],
        predicate: (article, selected) => article.category === selected,
      },
    ],
    [categories, categoryFilter]
  );

  const columns: DataTableColumn<NewsArticle>[] = useMemo(
    () => [
      {
        id: 'image',
        header: 'Image',
        widthClass: 'w-20',
        hideOnMobileAuto: true,
        cell: (article) => (
          <div className="w-16">
            <EditorialImage
              src={article.featuredImage}
              alt={article.title}
              aspectClass="aspect-[16/10]"
            />
          </div>
        ),
      },
      {
        id: 'title',
        header: 'Headline',
        cellClassName: 'max-w-sm',
        sortValue: (article) => article.title,
        cell: (article) => (
          <div>
            <Link
              to={`/admin/news/edit/${article.id}`}
              className="line-clamp-2 font-semibold text-[#061B38] hover:text-[#F4750E] leading-snug"
            >
              {article.title}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-[#777777]">
              {article.isFeatured && (
                <span className="font-[family-name:var(--font-english)] font-semibold text-[#F4750E]">
                  Featured
                </span>
              )}
              {article.isBreaking && (
                <span className="font-[family-name:var(--font-english)] font-semibold text-[#061B38]">
                  Breaking
                </span>
              )}
              <span className="font-[family-name:var(--font-english)] truncate max-w-[180px]">
                /{article.slug}
              </span>
            </div>
          </div>
        ),
      },
      {
        id: 'category',
        header: 'Category',
        cellClassName: 'whitespace-nowrap text-xs font-semibold text-[#061B38]',
        sortValue: (article) => categoryNameMap.get(article.category) ?? article.category,
        cell: (article) => categoryNameMap.get(article.category) ?? article.category,
      },
      {
        id: 'author',
        header: 'Author',
        cellClassName: 'whitespace-nowrap text-xs text-[#555555]',
        sortValue: (article) => article.author,
        cell: (article) => article.author,
      },
      {
        id: 'publishedAt',
        header: 'Date',
        cellClassName: 'whitespace-nowrap text-xs text-[#555555] tabular-nums',
        sortValue: (article) => new Date(article.publishedAt).getTime(),
        cell: (article) => formatDate(article.publishedAt),
      },
      {
        id: 'status',
        header: 'Status',
        cellClassName: 'whitespace-nowrap',
        sortValue: (article) => resolveArticleStatus(article),
        cell: (article) => {
          const status = resolveArticleStatus(article);
          return (
            <span
              className={`font-[family-name:var(--font-english)] text-xs font-semibold ${
                status === 'published'
                  ? 'text-[#16A34A]'
                  : status === 'draft'
                    ? 'text-[#D97706]'
                    : 'text-[#777777]'
              }`}
            >
              {status === 'published'
                ? 'Published'
                : status === 'draft'
                  ? 'Draft'
                  : 'Unpublished'}
            </span>
          );
        },
      },
      {
        id: 'views',
        header: 'Views',
        align: 'right',
        cellClassName:
          'font-[family-name:var(--font-english)] text-xs font-semibold text-[#061B38] tabular-nums whitespace-nowrap',
        sortValue: (article) => article.views || 0,
        cell: (article) => (article.views || 0).toLocaleString('en-US'),
      },
    ],
    [categoryNameMap, profile.appearance.showNepaliDates]
  );

  const bulkActions: DataTableBulkAction<NewsArticle>[] = useMemo(
    () => [
      {
        id: 'publish',
        label: 'Publish Selected',
        icon: CheckCircle2,
        color: 'success',
        tone: 'success',
        onAction: (rows, clear) => {
          rows.forEach((row) =>
            dispatch(setArticleStatus({ id: row.id, status: 'published' }))
          );
          setNotice({
            type: 'success',
            message: `Published ${rows.length} selected article(s).`,
          });
          clear();
        },
      },
      {
        id: 'unpublish',
        label: 'Unpublish Selected',
        icon: EyeOff,
        color: 'warning',
        onAction: (rows, clear) => {
          rows.forEach((row) =>
            dispatch(setArticleStatus({ id: row.id, status: 'unpublished' }))
          );
          setNotice({
            type: 'info',
            message: `Unpublished ${rows.length} selected article(s).`,
          });
          clear();
        },
      },
      {
        id: 'delete',
        label: 'Delete Selected',
        icon: Trash2,
        color: 'danger',
        tone: 'danger',
        dividerBefore: true,
        onAction: (rows, clearSelection) => {
          setBulkDeleteTargets({ rows, clearSelection });
        },
      },
    ],
    [dispatch]
  );

  return (
    <div className="space-y-5">
      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      <DataTable
        data={articles}
        columns={columns}
        getRowId={(article) => article.id}
        title="All News Articles"
        subtitle="Changes are saved and reflected on the public portal immediately."
        headerAction={
          <Link
            to="/admin/news/create"
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#D45F00] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Write New Article</span>
          </Link>
        }
        searchable
        searchPlaceholder="Search by headline, author, tag, or slug..."
        searchValue={search}
        onSearchChange={handleSearchChange}
        searchAccessor={(article) =>
          [
            article.title,
            article.englishTitle ?? '',
            article.summary,
            article.author,
            article.slug,
            ...article.tags,
          ].join(' ')
        }
        tabs={tabs}
        activeTab={quickTab}
        onTabChange={(id) => setQuickTab(id as QuickTab)}
        filters={filters}
        onResetFilters={handleResetFilters}
        defaultSort={{ columnId: 'publishedAt', direction: 'desc' }}
        selectable
        bulkActions={bulkActions}
        compact={profile.appearance.compactTables}
        minTableWidthClass="min-w-[880px]"
        defaultPageSize={10}
        emptyTitle="No matching news articles found"
        emptyDescription="Try adjusting your search or filter criteria, or create a new article."
        emptyAction={
          <Link
            to="/admin/news/create"
            className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-5 text-sm font-semibold text-white hover:bg-[#D45F00]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Write New Article</span>
          </Link>
        }
        renderActions={(article) => {
          const status = resolveArticleStatus(article);
          return (
            <ActionDropdown
              ariaLabel={`Actions for ${article.title}`}
              minWidth={210}
              items={[
                {
                  id: 'edit',
                  label: 'Edit Article',
                  icon: PenSquare,
                  color: 'default',
                  to: `/admin/news/edit/${article.id}`,
                },
                {
                  id: 'view-live',
                  label: 'View on Website',
                  icon: ExternalLink,
                  color: 'info',
                  to: `/news/${article.slug}`,
                  hidden: status !== 'published',
                },
                {
                  id: 'publish',
                  label: 'Publish Live',
                  description: 'Make visible on public portal',
                  icon: CheckCircle2,
                  color: 'success',
                  dividerBefore: true,
                  hidden: status === 'published',
                  onClick: () => handleStatusChange(article, 'published'),
                },
                {
                  id: 'draft',
                  label: 'Move to Draft',
                  icon: FileEdit,
                  color: 'warning',
                  dividerBefore: status === 'published',
                  hidden: status === 'draft',
                  onClick: () => handleStatusChange(article, 'draft'),
                },
                {
                  id: 'unpublish',
                  label: 'Unpublish',
                  icon: EyeOff,
                  color: 'muted',
                  hidden: status !== 'published',
                  onClick: () => handleStatusChange(article, 'unpublished'),
                },
                {
                  id: 'delete',
                  label: 'Delete Article',
                  icon: Trash2,
                  color: 'danger',
                  dividerBefore: true,
                  onClick: () => setDeleteTarget(article),
                },
              ]}
            />
          );
        }}
        renderMobileCard={(article, actions) => {
          const status = resolveArticleStatus(article);
          return (
            <article className="p-4 space-y-3">
              <div className="flex gap-3">
                <div className="w-20 shrink-0">
                  <EditorialImage
                    src={article.featuredImage}
                    alt={article.title}
                    aspectClass="aspect-[16/10]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                    <span className="font-semibold text-[#F4750E]">
                      {categoryNameMap.get(article.category) ?? article.category}
                    </span>
                    <span className="text-[#CCCCCC]" aria-hidden="true">·</span>
                    <span
                      className={`font-[family-name:var(--font-english)] font-semibold ${
                        status === 'published'
                          ? 'text-[#16A34A]'
                          : status === 'draft'
                            ? 'text-[#D97706]'
                            : 'text-[#777777]'
                      }`}
                    >
                      {status === 'published'
                        ? 'Published'
                        : status === 'draft'
                          ? 'Draft'
                          : 'Unpublished'}
                    </span>
                  </div>
                  <Link
                    to={`/admin/news/edit/${article.id}`}
                    className="mt-1 block line-clamp-2 text-sm font-bold text-[#061B38] hover:text-[#F4750E]"
                  >
                    {article.title}
                  </Link>
                  <p className="mt-1 text-xs text-[#777777] tabular-nums">
                    {article.author} · {formatDate(article.publishedAt)} ·{' '}
                    {(article.views || 0).toLocaleString('en-US')} views
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[#E5E5E5] pt-2.5">
                {actions}
              </div>
            </article>
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget || bulkDeleteTargets)}
        title={
          bulkDeleteTargets
            ? `Delete ${bulkDeleteTargets.rows.length} Selected Article(s)?`
            : 'Delete News Article?'
        }
        description={
          bulkDeleteTargets
            ? `Are you sure you want to permanently delete ${bulkDeleteTargets.rows.length} selected article(s)? This action cannot be undone.`
            : `Are you sure you want to permanently delete "${deleteTarget?.title ?? ''}"? This action cannot be undone.`
        }
        confirmLabel={bulkDeleteTargets ? 'Delete Selected' : 'Delete Article'}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteTarget(null);
          setBulkDeleteTargets(null);
        }}
      />
    </div>
  );
}
