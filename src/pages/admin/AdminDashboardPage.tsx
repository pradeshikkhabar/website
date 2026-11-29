import { useMemo } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  FileText,
  Film,
  FolderTree,
  Image as ImageIcon,
  PenSquare,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { setArticleStatus } from "../../store/cmsSlice";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { useDocumentSeo } from "../../utils/seo";
import {
  formatEnglishShortDate,
  formatNepaliShortDate,
} from "../../utils/nepaliDate";
import { ActionDropdown } from "../../components/common/ActionDropdown";
import { EditorialImage } from "../../components/common/EditorialImage";
import { DataTable } from "../../components/admin/DataTable";

export function AdminDashboardPage() {
  const dispatch = useAppDispatch();
  const { articles, categories, videos, authors, profile } = useAppSelector(
    (state) => state.cms,
  );

  useDocumentSeo({
    title: "Admin Dashboard | Pradeshik Khabar",
    description: "Editorial management dashboard for Pradeshik Khabar.",
    noIndex: true,
  });

  const stats = useMemo(() => {
    const published = articles.filter((a) => a.isPublished).length;
    const drafts = articles.filter((a) => !a.isPublished).length;
    const totalViews = articles.reduce((sum, a) => sum + (a.views || 0), 0);
    return {
      totalArticles: articles.length,
      published,
      drafts,
      totalCategories: categories.length,
      totalVideos: videos.length,
      totalAuthors: authors.length,
      totalViews,
    };
  }, [articles, categories, videos, authors]);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.nepaliName])),
    [categories],
  );

  const recentArticles = useMemo(
    () =>
      [...articles]
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.publishedAt).getTime() -
            new Date(a.updatedAt || a.publishedAt).getTime(),
        )
        .slice(0, 6),
    [articles],
  );

  const popularArticles = useMemo(
    () =>
      [...articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5),
    [articles],
  );

  const formatDate = (iso: string) =>
    profile.appearance.showNepaliDates
      ? formatNepaliShortDate(iso)
      : formatEnglishShortDate(iso);

  const primaryKpis = [
    {
      label: "Total Articles",
      sublabel: "All stored news stories",
      value: stats.totalArticles,
      icon: FileText,
      to: "/admin/news",
    },
    {
      label: "Published Live",
      sublabel: "Visible on public portal",
      value: stats.published,
      icon: FileText,
      accent: "text-[#16A34A]",
      to: "/admin/news?status=published",
    },
    {
      label: "Draft / Unpublished",
      sublabel: "Hidden from public readers",
      value: stats.drafts,
      icon: FileEdit,
      accent: "text-[#D97706]",
      to: "/admin/news?status=draft",
    },
    {
      label: "Total Views",
      sublabel: "Cumulative article reads",
      value: stats.totalViews.toLocaleString("en-US"),
      icon: Eye,
      accent: "text-[#F4750E]",
      to: "/admin/news",
    },
  ];

  const secondaryInventory = [
    {
      label: "Active & Inactive Categories",
      value: stats.totalCategories,
      icon: FolderTree,
      to: "/admin/categories",
    },
    {
      label: "Video Reports",
      value: stats.totalVideos,
      icon: Film,
      to: "/admin/videos",
    },
    {
      label: "Authors & Editorial Desks",
      value: stats.totalAuthors,
      icon: Users,
      to: "/admin/authors",
    },
  ];

  const quickActions = [
    {
      title: "Write New Article",
      subtitle: "Create and publish Nepali or English news",
      icon: PenSquare,
      to: "/admin/news/create",
      primary: true,
    },
    {
      title: "Manage News",
      subtitle: "Search, filter, publish or edit articles",
      icon: FileText,
      to: "/admin/news",
    },
    {
      title: "Upload Media",
      subtitle: "Upload and manage images in Media Library",
      icon: ImageIcon,
      to: "/admin/media",
    },
    {
      title: "Manage Categories",
      subtitle: "Configure dynamic portal categories",
      icon: FolderTree,
      to: "/admin/categories",
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Metrics Grid — 4 Primary Cards + 3 Inventory Counters */}
      <section aria-label="Dashboard statistics" className="space-y-3.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {primaryKpis.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                to={card.to}
                className="group flex flex-col justify-between border border-[#E5E5E5] bg-white p-5 transition-colors hover:border-[#061B38]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555]">
                    {card.label}
                  </span>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${card.accent ?? "text-[#777777]"}`}
                    aria-hidden="true"
                  />
                </div>
                <p
                  className={`mt-3 font-[family-name:var(--font-english)] text-3xl font-bold tabular-nums ${
                    card.accent ?? "text-[#061B38]"
                  }`}
                >
                  {card.value}
                </p>
                <p className="mt-1 text-[11px] text-[#777777]">
                  {card.sublabel}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {secondaryInventory.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className="group flex items-center justify-between gap-3 border border-[#E5E5E5] bg-white px-5 py-3.5 transition-colors hover:border-[#061B38]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className="h-4 w-4 text-[#777777] group-hover:text-[#F4750E] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555] truncate">
                    {item.label}
                  </span>
                </div>
                <span className="font-[family-name:var(--font-english)] text-lg font-bold text-[#061B38] tabular-nums shrink-0">
                  {item.value}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                to={action.to}
                className={`group flex items-center justify-between gap-3 border p-4 transition-colors ${
                  action.primary
                    ? "border-[#F4750E] bg-[#F4750E] text-white hover:bg-[#D45F00]"
                    : "border-[#E5E5E5] bg-white text-[#061B38] hover:border-[#061B38]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-[family-name:var(--font-english)] text-sm font-bold truncate">
                      {action.title}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs truncate ${
                      action.primary ? "text-white/85" : "text-[#777777]"
                    }`}
                  >
                    {action.subtitle}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent News & Popular News */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent News DataTable */}
        <section className="lg:col-span-8">
          <DataTable
            data={recentArticles}
            getRowId={(article) => article.id}
            title="Recent News"
            subtitle="Recently created and updated articles"
            headerAction={
              <Link
                to="/admin/news"
                className="font-[family-name:var(--font-english)] text-xs font-semibold text-[#F4750E] hover:underline whitespace-nowrap"
              >
                View All →
              </Link>
            }
            searchable={false}
            showPagination={false}
            compact={profile.appearance.compactTables}
            minTableWidthClass="min-w-[600px]"
            emptyTitle="No news articles stored yet"
            emptyDescription='Click "Write New Article" to begin publishing.'
            columns={[
              {
                id: "headline",
                header: "Article",
                sortValue: (a) => a.title,
                cell: (article) => (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-14 shrink-0">
                      <EditorialImage
                        src={article.featuredImage}
                        alt={article.title}
                        aspectClass="aspect-[16/10]"
                      />
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/admin/news/edit/${article.id}`}
                        className="block truncate max-w-[260px] text-sm font-semibold text-[#061B38] hover:text-[#F4750E]"
                      >
                        {article.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#777777] truncate">
                        {article.author}
                      </p>
                    </div>
                  </div>
                ),
              },
              {
                id: "category",
                header: "Category",
                sortValue: (a) => categoryNameMap.get(a.category) ?? a.category,
                cellClassName:
                  "whitespace-nowrap text-xs font-semibold text-[#F4750E]",
                cell: (article) =>
                  categoryNameMap.get(article.category) ?? article.category,
              },
              {
                id: "updated",
                header: "Updated",
                sortValue: (a) =>
                  new Date(a.updatedAt || a.publishedAt).getTime(),
                cellClassName:
                  "whitespace-nowrap text-xs text-[#555555] tabular-nums",
                cell: (article) =>
                  formatDate(article.updatedAt || article.publishedAt),
              },
              {
                id: "views",
                header: "Views",
                sortValue: (a) => a.views || 0,
                cellClassName:
                  "whitespace-nowrap font-[family-name:var(--font-english)] text-xs font-semibold text-[#061B38] tabular-nums",
                cell: (article) => (
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                    <span>{(article.views || 0).toLocaleString("en-US")}</span>
                  </span>
                ),
              },
              {
                id: "status",
                header: "Status",
                sortValue: (a) =>
                  a.isPublished
                    ? "published"
                    : a.status === "unpublished"
                      ? "unpublished"
                      : "draft",
                cellClassName: "whitespace-nowrap",
                cell: (article) => (
                  <span
                    className={`font-[family-name:var(--font-english)] text-xs font-semibold ${
                      article.isPublished ? "text-[#16A34A]" : "text-[#D97706]"
                    }`}
                  >
                    {article.isPublished
                      ? "Published"
                      : article.status === "unpublished"
                        ? "Unpublished"
                        : "Draft"}
                  </span>
                ),
              },
            ]}
            renderActions={(article) => (
              <ActionDropdown
                ariaLabel={`Actions for ${article.title}`}
                minWidth={196}
                items={[
                  {
                    id: "edit",
                    label: "Edit Article",
                    icon: PenSquare,
                    color: "default",
                    to: `/admin/news/edit/${article.id}`,
                  },
                  {
                    id: "view-live",
                    label: "View on Website",
                    icon: ExternalLink,
                    color: "info",
                    to: `/news/${article.slug}`,
                    hidden: !article.isPublished,
                  },
                  {
                    id: "publish",
                    label: "Publish Live",
                    icon: CheckCircle2,
                    color: "success",
                    dividerBefore: true,
                    hidden: article.isPublished,
                    onClick: () =>
                      dispatch(
                        setArticleStatus({
                          id: article.id,
                          status: "published",
                        }),
                      ),
                  },
                  {
                    id: "unpublish",
                    label: "Unpublish",
                    icon: EyeOff,
                    color: "warning",
                    dividerBefore: true,
                    hidden: !article.isPublished,
                    onClick: () =>
                      dispatch(
                        setArticleStatus({
                          id: article.id,
                          status: "unpublished",
                        }),
                      ),
                  },
                ]}
              />
            )}
          />
        </section>

        {/* Popular News */}
        <section className="lg:col-span-4 border border-[#E5E5E5] bg-white">
          <div className="border-b border-[#E5E5E5] px-5 py-4">
            <h2 className="font-[family-name:var(--font-english)] text-base font-bold text-[#061B38]">
              Popular News
            </h2>
            <p className="text-xs text-[#777777]">
              Top articles sorted by views
            </p>
          </div>

          {popularArticles.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#777777]">
              No article view data available yet.
            </div>
          ) : (
            <ol className="divide-y divide-[#E5E5E5]">
              {popularArticles.map((article, idx) => (
                <li
                  key={article.id}
                  className="flex items-start justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-[family-name:var(--font-english)] text-base font-bold text-[#F4750E] tabular-nums w-5 shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <Link
                        to={`/admin/news/edit/${article.id}`}
                        className="line-clamp-2 text-sm font-semibold text-[#061B38] hover:text-[#F4750E] leading-snug"
                      >
                        {article.title}
                      </Link>
                      <p className="mt-1 text-xs text-[#777777]">
                        {categoryNameMap.get(article.category) ??
                          article.category}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-[family-name:var(--font-english)] text-xs font-semibold text-[#061B38] tabular-nums">
                    {(article.views || 0).toLocaleString("en-US")}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
