import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  FileEdit,
  Globe,
  Image as ImageIcon,
  Pencil,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateArticleSeo } from '../../store/cmsSlice';
import { BRAND } from '../../config/brand';
import { resolveAssetUrl } from '../../config/assets';
import { IDB_MEDIA_PREFIX, useResolvedMediaUrl } from '../../services/mediaIndexedDb';
import type { NewsArticle } from '../../types/news';
import { isSafeUrl } from '../../utils/htmlSanitizer';
import { buildAbsoluteRouteUrl } from '../../utils/seo';
import { DataTable, type DataTableColumn } from './DataTable';
import { FormDialog } from './FormDialog';
import { MediaPickerModal } from './MediaPickerModal';
import type { FeedbackNotice } from './ToastMessage';
import type { ActionDropdownItem } from '../common/ActionDropdown';

const TITLE_MIN = 30;
const TITLE_MAX = 60;
const DESC_MIN = 120;
const DESC_MAX = 160;

type LengthStatus = 'empty' | 'short' | 'optimal' | 'long';
type OgImageSource = 'custom' | 'featured' | 'site-default' | 'brand-fallback';
type SeoHealthLevel = 'optimized' | 'review' | 'needs-work';

interface ArticleSeoDraft {
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  ogImageAlt: string;
}

interface ArticleSeoManagerProps {
  onNotice: (notice: FeedbackNotice) => void;
}

function getDefaultTitle(article: NewsArticle): string {
  return `${article.title} | ${BRAND.nepaliName}`;
}

function getEffectiveTitle(article: NewsArticle): string {
  return article.seoTitle.trim() || getDefaultTitle(article);
}

function getEffectiveDescription(article: NewsArticle): string {
  return article.seoDescription.trim() || article.summary.trim();
}

function getEffectiveOgImage(
  ogImage: string | undefined,
  featuredImage: string | undefined,
  siteDefaultOg: string | undefined
): { src: string; source: OgImageSource } {
  if (ogImage?.trim()) {
    return { src: ogImage.trim(), source: 'custom' };
  }
  if (featuredImage?.trim()) {
    return { src: featuredImage.trim(), source: 'featured' };
  }
  if (siteDefaultOg?.trim()) {
    return { src: siteDefaultOg.trim(), source: 'site-default' };
  }
  return { src: BRAND.logos.primary, source: 'brand-fallback' };
}

function getLengthStatus(len: number, min: number, max: number): LengthStatus {
  if (len === 0) return 'empty';
  if (len < min) return 'short';
  if (len > max) return 'long';
  return 'optimal';
}

function evaluateSeoHealth(
  article: NewsArticle,
  siteDefaultOg: string
): {
  level: SeoHealthLevel;
  titleStatus: LengthStatus;
  descStatus: LengthStatus;
  hasImage: boolean;
  issues: number;
} {
  const titleLen = getEffectiveTitle(article).length;
  const descLen = getEffectiveDescription(article).length;
  const titleStatus = getLengthStatus(titleLen, TITLE_MIN, TITLE_MAX);
  const descStatus = getLengthStatus(descLen, DESC_MIN, DESC_MAX);
  const effectiveImg = getEffectiveOgImage(
    article.ogImage,
    article.featuredImage,
    siteDefaultOg
  );
  const hasImage =
    effectiveImg.source === 'custom' || effectiveImg.source === 'featured';

  let issues = 0;
  if (titleStatus !== 'optimal') issues += 1;
  if (descStatus !== 'optimal') issues += 1;
  if (!hasImage) issues += 1;

  const level: SeoHealthLevel =
    issues === 0 ? 'optimized' : issues === 1 ? 'review' : 'needs-work';

  return { level, titleStatus, descStatus, hasImage, issues };
}

function isCustomTitle(article: NewsArticle): boolean {
  const current = article.seoTitle.trim();
  return Boolean(current && current !== getDefaultTitle(article));
}

function isCustomDescription(article: NewsArticle): boolean {
  const current = article.seoDescription.trim();
  return Boolean(current && current !== article.summary.trim());
}

function hasCustomSeoOverrides(article: NewsArticle): boolean {
  return (
    Boolean(article.ogImage?.trim()) ||
    Boolean(article.ogImageAlt?.trim()) ||
    isCustomTitle(article) ||
    isCustomDescription(article)
  );
}

function truncateText(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
}

function isValidImageInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith(IDB_MEDIA_PREFIX)) return true;
  if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('data:image/')) {
    return true;
  }
  return isSafeUrl(trimmed, false);
}

function OgThumb({
  src,
  alt,
  className = 'h-11 w-[74px]',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const resolved = useResolvedMediaUrl(src);
  if (!resolved) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border border-[#E5E5E5] bg-[#F5F6F7] text-[#888888] ${className}`}
      >
        <ImageIcon className="h-4 w-4" aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={resolved}
      alt={alt}
      className={`shrink-0 border border-[#E5E5E5] bg-[#F5F6F7] object-cover ${className}`}
    />
  );
}

function LengthMeter({
  length,
  min,
  max,
}: {
  length: number;
  min: number;
  max: number;
}) {
  const status = getLengthStatus(length, min, max);
  const pct = Math.min(100, Math.round((length / max) * 100));

  const barColor =
    status === 'optimal'
      ? 'bg-[#15803D]'
      : status === 'long'
        ? 'bg-[#C62828]'
        : 'bg-[#D97706]';

  const statusMeta =
    status === 'optimal'
      ? { label: 'Optimal length', cls: 'text-[#15803D]' }
      : status === 'long'
        ? { label: `Too long (${length - max} over)`, cls: 'text-[#C62828]' }
        : status === 'short'
          ? { label: `Short (aim for ${min}–${max})`, cls: 'text-[#B45309]' }
          : { label: 'Missing', cls: 'text-[#C62828]' };

  return (
    <div className="mt-1.5 space-y-1">
      <div className="h-1 w-full bg-[#EFEFEF] overflow-hidden">
        <div
          className={`h-full transition-all duration-150 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] font-[family-name:var(--font-english)]">
        <span className={`font-semibold ${statusMeta.cls}`}>{statusMeta.label}</span>
        <span className="tabular-nums text-[#777777]">
          {length} / {max} chars
        </span>
      </div>
    </div>
  );
}

const SOURCE_LABELS: Record<OgImageSource, { label: string; tone: string }> = {
  custom: {
    label: 'Custom OG',
    tone: 'border-[#C62828]/40 bg-[#FEF2F2] text-[#C62828]',
  },
  featured: {
    label: 'Featured Photo',
    tone: 'border-[#E5E5E5] bg-[#F5F6F7] text-[#444444]',
  },
  'site-default': {
    label: 'Site Default',
    tone: 'border-[#F59E0B]/40 bg-[#FFFBEB] text-[#B45309]',
  },
  'brand-fallback': {
    label: 'Brand Logo',
    tone: 'border-[#E5E5E5] bg-[#FAFAFA] text-[#777777]',
  },
};

export function ArticleSeoManager({ onNotice }: ArticleSeoManagerProps) {
  const dispatch = useAppDispatch();
  const articles = useAppSelector((state) => state.cms.articles);
  const categories = useAppSelector((state) => state.cms.categories);
  const settings = useAppSelector((state) => state.cms.settings);
  const compactTables = useAppSelector(
    (state) => state.cms.profile.appearance.compactTables
  );

  const siteDefaultOg = settings.seo.socialSharingImage;

  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ArticleSeoDraft>({
    seoTitle: '',
    seoDescription: '',
    ogImage: '',
    ogImageAlt: '',
  });
  const [formError, setFormError] = useState('');
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const editingArticle = useMemo(
    () =>
      editingArticleId
        ? articles.find((a) => a.id === editingArticleId) ?? null
        : null,
    [articles, editingArticleId]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.slug, c.nepaliName));
    return map;
  }, [categories]);

  const metrics = useMemo(() => {
    let customTitles = 0;
    let customOgImages = 0;
    let needsAttention = 0;
    let publishedCount = 0;

    articles.forEach((article) => {
      if (article.isPublished) publishedCount += 1;
      if (isCustomTitle(article)) customTitles += 1;
      if (article.ogImage?.trim()) customOgImages += 1;
      const health = evaluateSeoHealth(article, siteDefaultOg);
      if (health.level !== 'optimized') needsAttention += 1;
    });

    return {
      total: articles.length,
      publishedCount,
      customTitles,
      customOgImages,
      needsAttention,
    };
  }, [articles, siteDefaultOg]);

  const openEditor = (article: NewsArticle) => {
    setEditingArticleId(article.id);
    setDraft({
      seoTitle: article.seoTitle || '',
      seoDescription: article.seoDescription || '',
      ogImage: article.ogImage || '',
      ogImageAlt: article.ogImageAlt || '',
    });
    setFormError('');
  };

  const closeEditor = () => {
    setEditingArticleId(null);
    setFormError('');
    setMediaPickerOpen(false);
  };

  const handleResetArticleToDefaults = (article: NewsArticle) => {
    dispatch(
      updateArticleSeo({
        id: article.id,
        seoTitle: getDefaultTitle(article),
        seoDescription: article.summary.trim(),
        ogImage: '',
        ogImageAlt: '',
      })
    );
    onNotice({
      type: 'info',
      message: `Reset SEO metadata for "${article.title}" back to article defaults.`,
    });
  };

  const handleSaveArticleSeo = (event?: FormEvent) => {
    event?.preventDefault();
    if (!editingArticle) return;

    const cleanOgImage = draft.ogImage.trim();
    if (cleanOgImage && !isValidImageInput(cleanOgImage)) {
      setFormError(
        'Open Graph image must be a valid http(s):// URL, relative asset path, or Media Library image.'
      );
      return;
    }

    const nextSeoTitle = draft.seoTitle.trim() || getDefaultTitle(editingArticle);
    const nextSeoDescription =
      draft.seoDescription.trim() || editingArticle.summary.trim();

    dispatch(
      updateArticleSeo({
        id: editingArticle.id,
        seoTitle: nextSeoTitle,
        seoDescription: nextSeoDescription,
        ogImage: cleanOgImage,
        ogImageAlt: draft.ogImageAlt.trim(),
      })
    );

    onNotice({
      type: 'success',
      message: `SEO metadata updated for "${editingArticle.title}".`,
    });
    closeEditor();
  };

  const previewTitle = editingArticle
    ? draft.seoTitle.trim() || getDefaultTitle(editingArticle)
    : '';
  const previewDescription = editingArticle
    ? draft.seoDescription.trim() || editingArticle.summary.trim()
    : '';
  const previewOg = editingArticle
    ? getEffectiveOgImage(
        draft.ogImage,
        editingArticle.featuredImage,
        siteDefaultOg
      )
    : { src: BRAND.logos.primary, source: 'brand-fallback' as OgImageSource };
  const resolvedPreviewOgUrl = useResolvedMediaUrl(previewOg.src);
  const previewCanonicalUrl = editingArticle
    ? buildAbsoluteRouteUrl(`/news/${editingArticle.slug}`)
    : '';
  const previewHost =
    typeof window !== 'undefined' ? window.location.host : 'pradeshikkhabar.com';
  const faviconUrl = resolveAssetUrl(BRAND.logos.favicon);

  const columns: DataTableColumn<NewsArticle>[] = useMemo(
    () => [
      {
        id: 'article',
        header: 'Article',
        widthClass: 'w-[28%]',
        sortValue: (row) => row.title,
        cell: (row) => {
          const catName = categoryMap.get(row.category) ?? row.category;
          const isLive = row.isPublished;
          return (
            <div className="min-w-0 max-w-[280px] space-y-1">
              <button
                type="button"
                onClick={() => openEditor(row)}
                className="text-left font-bold text-[#202124] hover:text-[#C62828] leading-snug line-clamp-2 cursor-pointer transition-colors"
              >
                {row.title}
              </button>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#777777]">
                <span className="font-semibold text-[#555555]">{catName}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-[family-name:var(--font-english)] font-semibold ${
                    isLive ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  {isLive ? 'Published' : row.status === 'unpublished' ? 'Unpublished' : 'Draft'}
                </span>
              </div>
              <p className="truncate font-mono text-[10px] text-[#888888]">
                /news/{row.slug}
              </p>
            </div>
          );
        },
      },
      {
        id: 'titleTag',
        header: 'Title Tag',
        widthClass: 'w-[24%]',
        sortValue: (row) => getEffectiveTitle(row).length,
        cell: (row) => {
          const effective = getEffectiveTitle(row);
          const status = getLengthStatus(effective.length, TITLE_MIN, TITLE_MAX);
          const custom = isCustomTitle(row);
          return (
            <div className="min-w-0 max-w-[240px] space-y-1">
              <p className="text-xs font-semibold text-[#202124] line-clamp-2 leading-snug">
                {effective}
              </p>
              <div className="flex flex-wrap items-center gap-2 font-[family-name:var(--font-english)] text-[10px] tabular-nums">
                <span
                  className={`font-semibold ${
                    status === 'optimal'
                      ? 'text-[#15803D]'
                      : status === 'long'
                        ? 'text-[#C62828]'
                        : 'text-[#B45309]'
                  }`}
                >
                  {effective.length} chars
                </span>
                <span className="text-[#888888]">
                  {custom ? 'Custom' : 'Auto'}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        id: 'metaDescription',
        header: 'Meta Description',
        widthClass: 'w-[26%]',
        sortValue: (row) => getEffectiveDescription(row).length,
        cell: (row) => {
          const effective = getEffectiveDescription(row);
          const status = getLengthStatus(effective.length, DESC_MIN, DESC_MAX);
          const custom = isCustomDescription(row);
          return (
            <div className="min-w-0 max-w-[260px] space-y-1">
              <p className="text-xs text-[#555555] line-clamp-2 leading-relaxed">
                {effective || '—'}
              </p>
              <div className="flex flex-wrap items-center gap-2 font-[family-name:var(--font-english)] text-[10px] tabular-nums">
                <span
                  className={`font-semibold ${
                    status === 'optimal'
                      ? 'text-[#15803D]'
                      : status === 'long'
                        ? 'text-[#C62828]'
                        : 'text-[#B45309]'
                  }`}
                >
                  {effective.length} chars
                </span>
                <span className="text-[#888888]">
                  {custom ? 'Custom' : 'From summary'}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        id: 'ogImage',
        header: 'OG Social Image',
        sortValue: (row) => (row.ogImage?.trim() ? 2 : row.featuredImage?.trim() ? 1 : 0),
        cell: (row) => {
          const effective = getEffectiveOgImage(
            row.ogImage,
            row.featuredImage,
            siteDefaultOg
          );
          const meta = SOURCE_LABELS[effective.source];
          return (
            <div className="flex items-center gap-2.5">
              <OgThumb
                src={effective.src}
                alt={row.ogImageAlt || row.title}
                className="h-10 w-[72px]"
              />
              <span
                className={`inline-block border px-1.5 py-0.5 font-[family-name:var(--font-english)] text-[10px] font-semibold whitespace-nowrap ${meta.tone}`}
              >
                {meta.label}
              </span>
            </div>
          );
        },
      },
      {
        id: 'health',
        header: 'SEO Check',
        align: 'center',
        sortValue: (row) => evaluateSeoHealth(row, siteDefaultOg).issues,
        cell: (row) => {
          const health = evaluateSeoHealth(row, siteDefaultOg);
          if (health.level === 'optimized') {
            return (
              <span className="inline-flex items-center gap-1 font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ready</span>
              </span>
            );
          }
          if (health.level === 'review') {
            return (
              <span className="inline-flex items-center gap-1 font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#B45309]">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Review</span>
              </span>
            );
          }
          return (
            <span className="inline-flex items-center gap-1 font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#C62828]">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Optimize</span>
            </span>
          );
        },
      },
    ],
    [categoryMap, siteDefaultOg]
  );

  const buildRowActions = (article: NewsArticle): ActionDropdownItem[] => [
    {
      id: 'edit-seo',
      label: 'Edit SEO Metadata',
      description: 'Customize title tag, meta description & OG image',
      icon: Pencil,
      color: 'primary',
      onClick: () => openEditor(article),
    },
    {
      id: 'reset-seo',
      label: 'Reset to Article Defaults',
      icon: RotateCcw,
      color: 'warning',
      disabled: !hasCustomSeoOverrides(article),
      onClick: () => handleResetArticleToDefaults(article),
    },
    {
      id: 'open-editor',
      label: 'Open Full Article Editor',
      icon: FileEdit,
      dividerBefore: true,
      to: `/admin/news/edit/${article.id}`,
    },
    {
      id: 'view-live',
      label: 'View Live Article',
      icon: ExternalLink,
      color: 'info',
      hidden: !article.isPublished,
      to: `/news/${article.slug}`,
    },
  ];

  const categoryFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'All Categories' },
      ...categories.map((cat) => ({
        value: cat.slug,
        label: `${cat.nepaliName} (${cat.englishName})`,
        keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
      })),
    ],
    [categories]
  );

  return (
    <section id="article-seo" className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-widest text-[#C62828]">
            Per-Article Search &amp; Social Optimization
          </p>
          <h2 className="mt-0.5 text-lg font-bold text-[#202124]">
            Article SEO Metadata Manager
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#555555]">
            Customize title tags, meta descriptions, and Open Graph sharing images for individual articles with live search and social card previews.
          </p>
        </div>
      </div>

      {/* Audit Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Indexed Articles
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-english)] text-2xl font-extrabold text-[#202124] tabular-nums">
            {metrics.publishedCount}
            <span className="text-sm font-normal text-[#777777]">
              {' '}
              / {metrics.total}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#777777]">Published of total stories</p>
        </div>

        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Custom Title Tags
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-english)] text-2xl font-extrabold text-[#202124] tabular-nums">
            {metrics.customTitles}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777777]">Overriding headline default</p>
        </div>

        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Custom OG Images
          </p>
          <p className="mt-1.5 font-[family-name:var(--font-english)] text-2xl font-extrabold text-[#202124] tabular-nums">
            {metrics.customOgImages}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777777]">Dedicated social share cards</p>
        </div>

        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#777777]">
            Length / Image Review
          </p>
          <p
            className={`mt-1.5 font-[family-name:var(--font-english)] text-2xl font-extrabold tabular-nums ${
              metrics.needsAttention > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
            }`}
          >
            {metrics.needsAttention}
          </p>
          <p className="mt-0.5 text-[11px] text-[#777777]">
            {metrics.needsAttention > 0
              ? 'Outside 30–60 / 120–160 char target'
              : 'All articles meet SEO guidelines'}
          </p>
        </div>
      </div>

      {/* Article SEO DataTable */}
      <DataTable
        data={articles}
        columns={columns}
        getRowId={(row) => row.id}
        title="Article Metadata Directory"
        subtitle="Click any article headline or use the Actions menu to customize its title tag, meta description, and Open Graph image."
        searchable
        searchPlaceholder="Search by headline, slug, SEO title, or meta description..."
        searchAccessor={(row) =>
          [
            row.title,
            row.englishTitle ?? '',
            row.slug,
            row.seoTitle,
            row.seoDescription,
            row.summary,
            row.category,
          ].join(' ')
        }
        tabs={[
          { id: 'all', label: 'All Articles' },
          {
            id: 'review',
            label: 'Needs Optimization',
            predicate: (row) =>
              evaluateSeoHealth(row, siteDefaultOg).level !== 'optimized',
          },
          {
            id: 'custom-og',
            label: 'Custom OG Image',
            predicate: (row) => Boolean(row.ogImage?.trim()),
          },
          {
            id: 'published',
            label: 'Published',
            predicate: (row) => row.isPublished,
          },
          {
            id: 'drafts',
            label: 'Drafts & Unpublished',
            predicate: (row) => !row.isPublished,
          },
        ]}
        filters={[
          {
            id: 'category',
            label: 'Category',
            options: categoryFilterOptions,
            predicate: (row, selected) => row.category === selected,
          },
        ]}
        rowActions={buildRowActions}
        rowActionsLabel={(row) => `SEO actions for ${row.title}`}
        compact={compactTables}
        defaultPageSize={10}
        minTableWidthClass="min-w-[880px]"
        emptyTitle="No matching articles"
        emptyDescription="Try clearing your search term or switching category and SEO status filters."
        renderMobileCard={(row, actions) => {
          const effectiveTitle = getEffectiveTitle(row);
          const effectiveDesc = getEffectiveDescription(row);
          const effectiveOg = getEffectiveOgImage(
            row.ogImage,
            row.featuredImage,
            siteDefaultOg
          );
          const sourceMeta = SOURCE_LABELS[effectiveOg.source];
          return (
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <OgThumb
                    src={effectiveOg.src}
                    alt={row.ogImageAlt || row.title}
                    className="h-12 w-[78px] mt-0.5"
                  />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openEditor(row)}
                      className="text-left text-sm font-bold text-[#202124] hover:text-[#C62828] line-clamp-2 cursor-pointer"
                    >
                      {row.title}
                    </button>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-[#888888]">
                      /news/{row.slug}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">{actions}</div>
              </div>

              <div className="space-y-1.5 border-t border-[#F0F0F0] pt-2.5 text-xs">
                <div>
                  <span className="font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-wider text-[#777777]">
                    Title Tag ({effectiveTitle.length} chars):
                  </span>
                  <p className="text-[#202124] font-medium line-clamp-1">
                    {effectiveTitle}
                  </p>
                </div>
                <div>
                  <span className="font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-wider text-[#777777]">
                    Meta Description ({effectiveDesc.length} chars):
                  </span>
                  <p className="text-[#555555] line-clamp-2">{effectiveDesc}</p>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span
                    className={`inline-block border px-1.5 py-0.5 font-[family-name:var(--font-english)] text-[10px] font-semibold ${sourceMeta.tone}`}
                  >
                    {sourceMeta.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditor(row)}
                    className="font-[family-name:var(--font-english)] text-xs font-semibold text-[#C62828] hover:underline cursor-pointer"
                  >
                    Edit SEO
                  </button>
                </div>
              </div>
            </div>
          );
        }}
      />

      {/* Edit Article SEO Metadata Dialog */}
      <FormDialog
        open={Boolean(editingArticle)}
        onClose={closeEditor}
        closeOnEscape={!mediaPickerOpen}
        size="2xl"
        title="Customize Article SEO & Social Metadata"
        subtitle={
          editingArticle
            ? `Configure search snippet and Open Graph card for /news/${editingArticle.slug}`
            : undefined
        }
        footer={
          editingArticle ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    seoTitle: getDefaultTitle(editingArticle),
                    seoDescription: editingArticle.summary.trim(),
                    ogImage: '',
                    ogImageAlt: '',
                  })
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#CCCCCC] bg-white px-3.5 font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555] hover:border-[#202124] hover:text-[#202124] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restore Article Defaults</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="min-h-[38px] border border-[#CCCCCC] bg-white px-4 font-[family-name:var(--font-english)] text-xs font-semibold text-[#202124] hover:border-[#202124] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="article-seo-form"
                  className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#C62828] px-5 font-[family-name:var(--font-english)] text-xs font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Save SEO Metadata</span>
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        {editingArticle && (
          <form
            id="article-seo-form"
            onSubmit={handleSaveArticleSeo}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left 7 Cols: Editable SEO Fields */}
            <div className="lg:col-span-7 space-y-5">
              {/* Article Context Banner */}
              <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-3.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#777777]">
                  <span className="font-semibold text-[#C62828]">
                    {categoryMap.get(editingArticle.category) ??
                      editingArticle.category}
                  </span>
                  <span className="font-mono truncate">
                    /news/{editingArticle.slug}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-[#202124] leading-snug">
                  {editingArticle.title}
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="border border-[#C62828]/40 bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#C62828]"
                >
                  {formError}
                </div>
              )}

              {/* Title Tag */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="seo-manager-title"
                    className="block font-[family-name:var(--font-english)] text-xs font-bold uppercase tracking-wider text-[#555555]"
                  >
                    Title Tag (&lt;title&gt; &amp; og:title)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        seoTitle: getDefaultTitle(editingArticle),
                      }))
                    }
                    className="inline-flex items-center gap-1 font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#C62828] hover:underline cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Use Headline + Brand</span>
                  </button>
                </div>
                <input
                  id="seo-manager-title"
                  type="text"
                  value={draft.seoTitle}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, seoTitle: e.target.value }));
                    setFormError('');
                  }}
                  placeholder={getDefaultTitle(editingArticle)}
                  className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
                <LengthMeter
                  length={previewTitle.length}
                  min={TITLE_MIN}
                  max={TITLE_MAX}
                />
              </div>

              {/* Meta Description */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="seo-manager-description"
                    className="block font-[family-name:var(--font-english)] text-xs font-bold uppercase tracking-wider text-[#555555]"
                  >
                    Meta Description (&lt;meta name=&quot;description&quot;&gt;)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        seoDescription: editingArticle.summary.trim(),
                      }))
                    }
                    className="inline-flex items-center gap-1 font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#C62828] hover:underline cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Copy from Summary</span>
                  </button>
                </div>
                <textarea
                  id="seo-manager-description"
                  rows={3}
                  value={draft.seoDescription}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      seoDescription: e.target.value,
                    }));
                    setFormError('');
                  }}
                  placeholder={editingArticle.summary}
                  className="w-full border border-[#CCCCCC] p-3 text-sm text-[#202124] leading-relaxed focus:border-[#202124] focus:outline-none"
                />
                <LengthMeter
                  length={previewDescription.length}
                  min={DESC_MIN}
                  max={DESC_MAX}
                />
              </div>

              {/* Open Graph Social Sharing Image */}
              <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-[family-name:var(--font-english)] text-xs font-bold uppercase tracking-wider text-[#202124]">
                      Open Graph Social Sharing Image (og:image)
                    </p>
                    <p className="text-[11px] text-[#666666] mt-0.5">
                      Recommended 1200×630 (1.91:1). Leave blank to inherit the article&apos;s featured image.
                    </p>
                  </div>
                  <span
                    className={`border px-2 py-0.5 font-[family-name:var(--font-english)] text-[10px] font-semibold ${
                      SOURCE_LABELS[previewOg.source].tone
                    }`}
                  >
                    Active: {SOURCE_LABELS[previewOg.source].label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMediaPickerOpen(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 bg-[#202124] px-3.5 font-[family-name:var(--font-english)] text-xs font-semibold text-white hover:bg-[#C62828] cursor-pointer transition-colors"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Choose / Upload Image</span>
                  </button>
                  {draft.ogImage.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, ogImage: '' }));
                        setFormError('');
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 border border-[#CCCCCC] bg-white px-3 font-[family-name:var(--font-english)] text-xs font-semibold text-[#555555] hover:border-[#202124] hover:text-[#202124] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Use Featured Image</span>
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="seo-manager-og-url"
                    className="block font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#555555] mb-1"
                  >
                    Custom OG Image URL or Media Reference
                  </label>
                  <input
                    id="seo-manager-og-url"
                    type="text"
                    value={draft.ogImage}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, ogImage: e.target.value }));
                      setFormError('');
                    }}
                    placeholder="https://example.com/og-cover.jpg (leave empty for featured image)"
                    className="w-full min-h-[38px] border border-[#CCCCCC] bg-white px-3 font-[family-name:var(--font-english)] text-xs text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                  {draft.ogImage.trim().startsWith(IDB_MEDIA_PREFIX) && (
                    <p className="mt-1.5 text-[11px] text-[#B45309] leading-relaxed">
                      Local media uploads preview here immediately. For external Facebook/X crawlers on a live domain, use a publicly hosted HTTPS URL or a bundled editorial image.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="seo-manager-og-alt"
                    className="block font-[family-name:var(--font-english)] text-[11px] font-semibold text-[#555555] mb-1"
                  >
                    OG Image Alt Text (og:image:alt)
                  </label>
                  <input
                    id="seo-manager-og-alt"
                    type="text"
                    value={draft.ogImageAlt}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ogImageAlt: e.target.value,
                      }))
                    }
                    placeholder={
                      editingArticle.imageCaption || editingArticle.title
                    }
                    className="w-full min-h-[38px] border border-[#CCCCCC] bg-white px-3 text-xs text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Live Search & Social Card Previews */}
            <div className="lg:col-span-5 space-y-4">
              {/* Google Search Result Preview */}
              <div className="border border-[#E5E5E5] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-2">
                  <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                    <Globe className="h-3.5 w-3.5 text-[#C62828]" aria-hidden="true" />
                    <span>Google Search Preview</span>
                  </span>
                  <span className="font-[family-name:var(--font-english)] text-[10px] text-[#888888]">
                    Desktop SERP
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#E5E5E5] bg-[#F8F9FA] overflow-hidden">
                      <img
                        src={faviconUrl}
                        alt=""
                        className="h-4 w-4 object-contain"
                      />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-xs font-medium text-[#202124]">
                        {BRAND.nepaliName}
                      </p>
                      <p className="truncate font-[family-name:var(--font-english)] text-[11px] text-[#4D5156]">
                        {previewCanonicalUrl || `${previewHost}/news/${editingArticle.slug}`}
                      </p>
                    </div>
                  </div>
                  <p className="pt-0.5 text-[16px] font-medium text-[#1A0DAB] leading-snug break-words">
                    {truncateText(previewTitle, 64)}
                  </p>
                  <p className="text-xs text-[#4D5156] leading-relaxed break-words">
                    {truncateText(previewDescription, 160)}
                  </p>
                </div>
              </div>

              {/* Open Graph Social Share Preview */}
              <div className="border border-[#E5E5E5] bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-2">
                  <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                    <Share2 className="h-3.5 w-3.5 text-[#C62828]" aria-hidden="true" />
                    <span>Social Share Card (OG / X)</span>
                  </span>
                  <span className="font-[family-name:var(--font-english)] text-[10px] text-[#888888]">
                    1200 × 630
                  </span>
                </div>

                <div className="overflow-hidden border border-[#DADDE1] bg-[#F2F3F5]">
                  <div className="aspect-[1200/630] w-full bg-[#E5E7EB] overflow-hidden">
                    {resolvedPreviewOgUrl ? (
                      <img
                        src={resolvedPreviewOgUrl}
                        alt={
                          draft.ogImageAlt ||
                          editingArticle.imageCaption ||
                          editingArticle.title
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#777777]">
                        No social image selected
                      </div>
                    )}
                  </div>
                  <div className="border-t border-[#DADDE1] bg-[#F5F6F7] px-3 py-2.5 space-y-1">
                    <p className="truncate font-[family-name:var(--font-english)] text-[10px] font-semibold uppercase tracking-wider text-[#65676B]">
                      {previewHost}
                    </p>
                    <p className="text-xs sm:text-[13px] font-bold text-[#1C1E21] line-clamp-2 leading-snug">
                      {previewTitle}
                    </p>
                    <p className="text-[11px] text-[#606770] line-clamp-2 leading-snug">
                      {previewDescription}
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact On-Page SEO Checklist */}
              <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 space-y-2">
                <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Metadata Checklist
                </p>
                <ul className="space-y-1.5 text-xs">
                  {[
                    {
                      ok:
                        previewTitle.length >= TITLE_MIN &&
                        previewTitle.length <= TITLE_MAX,
                      text: `Title tag within ${TITLE_MIN}–${TITLE_MAX} characters`,
                    },
                    {
                      ok:
                        previewDescription.length >= DESC_MIN &&
                        previewDescription.length <= DESC_MAX,
                      text: `Meta description within ${DESC_MIN}–${DESC_MAX} characters`,
                    },
                    {
                      ok:
                        previewOg.source === 'custom' ||
                        previewOg.source === 'featured',
                      text: 'Article-specific Open Graph image assigned',
                    },
                    {
                      ok: Boolean(
                        draft.ogImageAlt.trim() ||
                          editingArticle.imageCaption.trim()
                      ),
                      text: 'Descriptive OG image alt text available',
                    },
                  ].map((item) => (
                    <li
                      key={item.text}
                      className="flex items-start gap-2 text-[#444444]"
                    >
                      {item.ok ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#15803D]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertCircle
                          className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#D97706]"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </form>
        )}
      </FormDialog>

      {/* Media Picker for Article OG Image */}
      <MediaPickerModal
        open={mediaPickerOpen}
        currentValue={draft.ogImage}
        onSelect={(ref, alt) => {
          setDraft((prev) => ({
            ...prev,
            ogImage: ref,
            ogImageAlt: prev.ogImageAlt || alt || '',
          }));
          setFormError('');
        }}
        onClose={() => setMediaPickerOpen(false)}
      />
    </section>
  );
}
