import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Save,
  Send,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createArticle, updateArticle } from '../../store/cmsSlice';
import { getMediaBlobUrl, IDB_MEDIA_PREFIX } from '../../services/mediaIndexedDb';
import type { ArticleStatus, NewsArticle } from '../../types/news';
import {
  ensureUniqueSlug,
  htmlToPlainParagraphs,
  paragraphsToHtml,
  sanitizeEditorialHtml,
} from '../../utils/htmlSanitizer';
import { useDocumentSeo } from '../../utils/seo';
import {
  countNepaliWords,
  estimateNepaliReadingMinutes,
  formatNepaliDateTime,
} from '../../utils/nepaliDate';
import { EditorialImage } from '../../components/common/EditorialImage';
import { SearchSelect } from '../../components/common/SearchSelect';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { MediaPickerModal } from '../../components/admin/MediaPickerModal';
import { RichTextEditor } from '../../components/admin/RichTextEditor';
import { ToastMessage, type FeedbackNotice } from '../../components/admin/ToastMessage';

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 16);
  }
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

interface EditorFormState {
  title: string;
  englishTitle: string;
  slug: string;
  summary: string;
  contentHtml: string;
  category: string;
  author: string;
  authorId: string;
  featuredImage: string;
  imageCaption: string;
  tagsText: string;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
  ogImageAlt: string;
  isFeatured: boolean;
  isBreaking: boolean;
  status: ArticleStatus;
  publishedAtLocal: string;
}

export function AdminNewsEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const { articles, categories, authors } = useAppSelector((state) => state.cms);
  const existing = useMemo(
    () => (id ? articles.find((a) => a.id === id) : undefined),
    [id, articles]
  );

  const isEditMode = Boolean(id);

  const defaultCategory = categories[0]?.slug ?? 'province';
  const defaultAuthor = authors[0]?.name ?? 'प्रदेशिक खबर डेस्क';
  const defaultAuthorId = authors[0]?.id ?? '';

  const [form, setForm] = useState<EditorFormState>(() => {
    if (existing) {
      return {
        title: existing.title,
        englishTitle: existing.englishTitle ?? '',
        slug: existing.slug,
        summary: existing.summary,
        contentHtml: existing.contentHtml || paragraphsToHtml(existing.content),
        category: existing.category,
        author: existing.author,
        authorId: existing.authorId ?? '',
        featuredImage: existing.featuredImage,
        imageCaption: existing.imageCaption,
        tagsText: existing.tags.join(', '),
        seoTitle: existing.seoTitle,
        seoDescription: existing.seoDescription,
        ogImage: existing.ogImage ?? '',
        ogImageAlt: existing.ogImageAlt ?? '',
        isFeatured: existing.isFeatured,
        isBreaking: existing.isBreaking,
        status: existing.status ?? (existing.isPublished ? 'published' : 'draft'),
        publishedAtLocal: toDateTimeLocal(existing.publishedAt),
      };
    }

    return {
      title: '',
      englishTitle: '',
      slug: '',
      summary: '',
      contentHtml: '',
      category: defaultCategory,
      author: defaultAuthor,
      authorId: defaultAuthorId,
      featuredImage: '',
      imageCaption: '',
      tagsText: '',
      seoTitle: '',
      seoDescription: '',
      ogImage: '',
      ogImageAlt: '',
      isFeatured: false,
      isBreaking: false,
      status: 'draft',
      publishedAtLocal: toDateTimeLocal(new Date().toISOString()),
    };
  });

  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [mediaTarget, setMediaTarget] = useState<'featured' | 'og' | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const previewBodyRef = useRef<HTMLDivElement>(null);

  const editorMetrics = useMemo(() => {
    const paragraphs = htmlToPlainParagraphs(form.contentHtml);
    const words = countNepaliWords(paragraphs.join(' '));
    const minutes = words > 0 ? estimateNepaliReadingMinutes(paragraphs) : 0;
    return { words, minutes };
  }, [form.contentHtml]);

  const previewHtml = useMemo(
    () => (previewOpen ? sanitizeEditorialHtml(form.contentHtml) : ''),
    [previewOpen, form.contentHtml]
  );

  // Resolve any IndexedDB image references (`idb://...`) inside the live preview modal
  useEffect(() => {
    const container = previewBodyRef.current;
    if (!previewOpen || !container || !previewHtml) return;
    let active = true;
    const imgs = Array.from(container.querySelectorAll('img'));
    imgs.forEach((img) => {
      const raw = img.getAttribute('src') ?? '';
      if (raw.startsWith(IDB_MEDIA_PREFIX)) {
        getMediaBlobUrl(raw).then((resolved) => {
          if (active && resolved) {
            img.setAttribute('src', resolved);
          }
        });
      }
    });
    return () => {
      active = false;
    };
  }, [previewOpen, previewHtml]);

  useDocumentSeo({
    title: isEditMode
      ? 'Edit Article | Admin – Pradeshik Khabar'
      : 'Create Article | Admin – Pradeshik Khabar',
    description: 'Compose, preview, and publish Nepali news articles.',
    noIndex: true,
  });

  // Warn browser tab close/reload if unsaved changes exist
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  if (isEditMode && !existing) {
    return (
      <div className="border border-[#E5E5E5] bg-white p-10 text-center">
        <h2 className="text-lg font-bold text-[#202124]">Article Not Found</h2>
        <p className="mt-2 text-sm text-[#777777]">
          The requested article could not be found.
        </p>
        <button
          type="button"
          onClick={() => navigate('/admin/news')}
          className="mt-5 inline-flex min-h-[40px] items-center gap-2 bg-[#202124] px-5 text-sm font-semibold text-white hover:bg-[#C62828]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to News Management</span>
        </button>
      </div>
    );
  }

  const updateField = <K extends keyof EditorFormState>(
    key: K,
    value: EditorFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!form.title.trim() || form.title.trim().length < 5) {
      nextErrors.title = 'कृपया कम्तीमा ५ अक्षरको नेपाली शीर्षक लेख्नुहोस्।';
    }
    if (!form.summary.trim() || form.summary.trim().length < 15) {
      nextErrors.summary = 'कृपया कम्तीमा १५ अक्षरको संक्षिप्त विवरण लेख्नुहोस्।';
    }
    const paragraphs = htmlToPlainParagraphs(form.contentHtml);
    if (paragraphs.length === 0) {
      nextErrors.contentHtml = 'कृपया समाचारको पूर्ण सामग्री लेख्नुहोस्।';
    }
    if (!form.category) {
      nextErrors.category = 'कृपया समाचार वर्ग छान्नुहोस्।';
    }
    if (!form.author.trim()) {
      nextErrors.author = 'कृपया लेखकको नाम चयन वा लेख्नुहोस्।';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const persistArticle = (targetStatus: ArticleStatus) => {
    if (!validate()) {
      setNotice({
        type: 'error',
        message: 'Please fix the highlighted required fields before saving.',
      });
      return;
    }

    const sanitizedHtml = sanitizeEditorialHtml(form.contentHtml);
    const plainParagraphs = htmlToPlainParagraphs(sanitizedHtml);
    const nowIso = new Date().toISOString();
    const publishedIso = form.publishedAtLocal
      ? new Date(form.publishedAtLocal).toISOString()
      : nowIso;

    const existingSlugs = articles.map((a) => a.slug);
    const slugSeed = form.slug.trim() || form.englishTitle.trim() || form.title.trim();
    const uniqueSlug = ensureUniqueSlug(slugSeed, existingSlugs, existing?.slug);

    const parsedTags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const articlePayload: NewsArticle = {
      id:
        existing?.id ??
        `news-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: form.title.trim(),
      englishTitle: form.englishTitle.trim() || undefined,
      slug: uniqueSlug,
      summary: form.summary.trim(),
      content: plainParagraphs,
      contentHtml: sanitizedHtml,
      category: form.category,
      featuredImage: form.featuredImage.trim(),
      imageCaption: form.imageCaption.trim(),
      author: form.author.trim(),
      authorId: form.authorId || undefined,
      publishedAt: publishedIso,
      updatedAt: nowIso,
      isFeatured: form.isFeatured,
      isBreaking: form.isBreaking,
      isPublished: targetStatus === 'published',
      status: targetStatus,
      isVideo: existing?.isVideo ?? false,
      videoUrl: existing?.videoUrl ?? '',
      videoDuration: existing?.videoDuration,
      tags: parsedTags,
      views: existing?.views ?? 0,
      seoTitle: form.seoTitle.trim() || `${form.title.trim()} | प्रदेशिक खबर`,
      seoDescription: form.seoDescription.trim() || form.summary.trim(),
      ogImage: form.ogImage.trim() || undefined,
      ogImageAlt: form.ogImageAlt.trim() || undefined,
      isDemoContent: false,
    };

    if (existing) {
      dispatch(updateArticle(articlePayload));
    } else {
      dispatch(createArticle(articlePayload));
    }

    setIsDirty(false);
    setNotice({
      type: 'success',
      message:
        targetStatus === 'published'
          ? 'Article published! It is now live on the public Pradeshik Khabar portal.'
          : 'Article saved as draft.',
    });

    if (!existing) {
      navigate(`/admin/news/edit/${articlePayload.id}`, { replace: true });
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      setLeaveConfirmOpen(true);
    } else {
      navigate('/admin/news');
    }
  };

  const selectedCategoryObj = categories.find((c) => c.slug === form.category);

  return (
    <div className="space-y-5">
      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Top Sticky Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E5E5] bg-white px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex h-9 items-center gap-1.5 border border-[#E5E5E5] px-3 text-xs font-semibold text-[#202124] hover:border-[#202124]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div>
            <h2 className="font-[family-name:var(--font-english)] text-sm sm:text-base font-bold text-[#202124]">
              {isEditMode ? 'Edit News Article' : 'Compose News Article'}
            </h2>
            {isDirty && (
              <p className="text-[11px] font-semibold text-[#D97706]">
                Unsaved changes
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {existing?.isPublished && (
            <Link
              to={`/news/${existing.slug}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#E5E5E5] bg-[#F5F6F7] px-3 text-xs sm:text-sm font-semibold text-[#202124] hover:border-[#202124]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#C62828]" aria-hidden="true" />
              <span>View Live</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleCancel}
            className="min-h-[38px] border border-[#CCCCCC] bg-white px-3.5 text-xs sm:text-sm font-semibold text-[#202124] hover:border-[#202124]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#202124] bg-white px-3.5 text-xs sm:text-sm font-semibold text-[#202124] hover:bg-[#F5F6F7]"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            onClick={() => persistArticle('draft')}
            className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#202124] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#3A3C40]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            onClick={() => persistArticle('published')}
            className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#C62828] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#A31F1F]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Publish</span>
          </button>
        </div>
      </div>

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Core Editorial Content */}
        <div className="lg:col-span-8 space-y-5">
          <div className="border border-[#E5E5E5] bg-white p-5 space-y-5">
            <div>
              <label
                htmlFor="article-title"
                className="block text-sm font-bold text-[#202124]"
              >
                नेपाली शीर्षक (Nepali Headline) <span className="text-[#C62828]">*</span>
              </label>
              <input
                id="article-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="समाचारको स्पष्ट नेपाली शीर्षक लेख्नुहोस्..."
                className="mt-1.5 h-11 w-full border border-[#CCCCCC] px-3.5 text-base font-semibold text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
              {errors.title && (
                <p className="mt-1 text-xs font-semibold text-[#C62828]">{errors.title}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="article-english-title"
                  className="block text-xs font-semibold text-[#555555]"
                >
                  English Headline (Optional)
                </label>
                <input
                  id="article-english-title"
                  type="text"
                  value={form.englishTitle}
                  onChange={(e) => updateField('englishTitle', e.target.value)}
                  placeholder="Optional English headline for URL/SEO"
                  className="mt-1.5 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="article-slug"
                  className="block text-xs font-semibold text-[#555555]"
                >
                  URL Slug (Auto-generated if blank)
                </label>
                <input
                  id="article-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => updateField('slug', e.target.value)}
                  placeholder="birgunj-urban-planning"
                  className="mt-1.5 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="article-summary"
                className="block text-sm font-bold text-[#202124]"
              >
                संक्षिप्त विवरण (Short Description / Deck) <span className="text-[#C62828]">*</span>
              </label>
              <textarea
                id="article-summary"
                rows={3}
                value={form.summary}
                onChange={(e) => updateField('summary', e.target.value)}
                placeholder="समाचारको मुख्य सारांश २–३ वाक्यमा लेख्नुहोस्..."
                className="mt-1.5 w-full border border-[#CCCCCC] p-3 text-sm text-[#202124] leading-relaxed focus:border-[#C62828] focus:outline-none"
              />
              {errors.summary && (
                <p className="mt-1 text-xs font-semibold text-[#C62828]">{errors.summary}</p>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                <span className="block text-sm font-bold text-[#202124]">
                  पूर्ण समाचार सामग्री (Full Article Content) <span className="text-[#C62828]">*</span>
                </span>
                <span className="font-[family-name:var(--font-english)] text-xs text-[#777777] tabular-nums">
                  {editorMetrics.words.toLocaleString('en-US')} words
                  {editorMetrics.minutes > 0 ? ` · ~${editorMetrics.minutes} min read` : ''}
                </span>
              </div>
              <RichTextEditor
                value={form.contentHtml}
                onChange={(html) => updateField('contentHtml', html)}
              />
              {errors.contentHtml && (
                <p className="mt-1 text-xs font-semibold text-[#C62828]">
                  {errors.contentHtml}
                </p>
              )}
            </div>
          </div>

          {/* SEO Metadata */}
          <div className="border border-[#E5E5E5] bg-white p-5 space-y-4">
            <h3 className="font-[family-name:var(--font-english)] text-sm font-bold text-[#202124] border-b border-[#E5E5E5] pb-2">
              SEO Metadata
            </h3>
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="article-seo-title"
                  className="block text-xs font-semibold text-[#555555]"
                >
                  SEO Title
                </label>
                <span className="font-[family-name:var(--font-english)] text-[11px] text-[#777777] tabular-nums">
                  {(form.seoTitle || form.title).length} / 65 chars
                </span>
              </div>
              <input
                id="article-seo-title"
                type="text"
                value={form.seoTitle}
                onChange={(e) => updateField('seoTitle', e.target.value)}
                placeholder="Defaults to Nepali headline | प्रदेशिक खबर"
                className="mt-1.5 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="article-seo-desc"
                  className="block text-xs font-semibold text-[#555555]"
                >
                  SEO Meta Description
                </label>
                <span className="font-[family-name:var(--font-english)] text-[11px] text-[#777777] tabular-nums">
                  {(form.seoDescription || form.summary).length} / 160 chars
                </span>
              </div>
              <textarea
                id="article-seo-desc"
                rows={2}
                value={form.seoDescription}
                onChange={(e) => updateField('seoDescription', e.target.value)}
                placeholder="Defaults to short description"
                className="mt-1.5 w-full border border-[#CCCCCC] p-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div className="border-t border-[#EFEFEF] pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#202124]">
                    Open Graph Social Image (Optional Override)
                  </p>
                  <p className="text-[11px] text-[#777777]">
                    Leave empty to use the article&apos;s featured image when shared on social media.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMediaTarget('og')}
                    className="inline-flex min-h-[34px] items-center gap-1.5 border border-[#202124] bg-white px-3 text-xs font-semibold text-[#202124] hover:bg-[#202124] hover:text-white transition-colors"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Select OG Image</span>
                  </button>
                  {form.ogImage && (
                    <button
                      type="button"
                      onClick={() => updateField('ogImage', '')}
                      className="min-h-[34px] border border-[#CCCCCC] bg-white px-2.5 text-xs font-semibold text-[#555555] hover:border-[#202124]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="article-og-image"
                    className="block text-[11px] font-semibold text-[#555555]"
                  >
                    OG Image URL / Reference
                  </label>
                  <input
                    id="article-og-image"
                    type="text"
                    value={form.ogImage}
                    onChange={(e) => updateField('ogImage', e.target.value)}
                    placeholder="Defaults to featured image"
                    className="mt-1 h-9 w-full border border-[#CCCCCC] px-3 text-xs font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="article-og-alt"
                    className="block text-[11px] font-semibold text-[#555555]"
                  >
                    OG Image Alt Text
                  </label>
                  <input
                    id="article-og-alt"
                    type="text"
                    value={form.ogImageAlt}
                    onChange={(e) => updateField('ogImageAlt', e.target.value)}
                    placeholder="Defaults to image caption or headline"
                    className="mt-1 h-9 w-full border border-[#CCCCCC] px-3 text-xs text-[#202124] focus:border-[#C62828] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Publishing, Media & Classification */}
        <div className="lg:col-span-4 space-y-5">
          {/* Publishing Options */}
          <div className="border border-[#E5E5E5] bg-white p-5 space-y-4">
            <h3 className="font-[family-name:var(--font-english)] text-sm font-bold text-[#202124] border-b border-[#E5E5E5] pb-2">
              Publishing & Classification
            </h3>

            <div>
              <label
                htmlFor="article-category"
                className="block text-xs font-semibold text-[#555555]"
              >
                Category <span className="text-[#C62828]">*</span>
              </label>
              <SearchSelect
                id="article-category"
                ariaLabel="Article category"
                value={form.category}
                onChange={(val) => updateField('category', val)}
                options={categories.map((cat) => ({
                  value: cat.slug,
                  label: `${cat.nepaliName} (${cat.englishName})`,
                  keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
                  badge: !cat.isActive ? 'Inactive' : undefined,
                }))}
                placeholder="Select category..."
                searchPlaceholder="Search categories (Nepali or English)..."
                invalid={Boolean(errors.category)}
                className="mt-1.5 w-full"
              />
              {errors.category && (
                <p className="mt-1 text-xs font-semibold text-[#C62828]">
                  {errors.category}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="article-author"
                className="block text-xs font-semibold text-[#555555]"
              >
                Author <span className="text-[#C62828]">*</span>
              </label>
              <SearchSelect
                id="article-author"
                ariaLabel="Article author"
                value={form.author}
                onChange={(val) => {
                  const chosen = authors.find((a) => a.name === val);
                  updateField('author', val);
                  updateField('authorId', chosen?.id ?? '');
                }}
                options={[
                  ...(!authors.some((a) => a.name === form.author) && form.author
                    ? [{ value: form.author, label: form.author }]
                    : []),
                  ...authors.map((author) => ({
                    value: author.name,
                    label: author.name,
                    description: author.designation,
                    keywords: `${author.name} ${author.designation ?? ''}`,
                  })),
                ]}
                placeholder="Select author..."
                searchPlaceholder="Search authors..."
                invalid={Boolean(errors.author)}
                className="mt-1.5 w-full"
              />
              {errors.author && (
                <p className="mt-1 text-xs font-semibold text-[#C62828]">{errors.author}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="article-status"
                className="block text-xs font-semibold text-[#555555]"
              >
                Publication Status
              </label>
              <SearchSelect
                id="article-status"
                ariaLabel="Publication status"
                value={form.status}
                onChange={(val) => updateField('status', val as ArticleStatus)}
                options={[
                  {
                    value: 'published',
                    label: 'Published (Live on Website)',
                    description: 'Visible immediately to public readers',
                  },
                  {
                    value: 'draft',
                    label: 'Draft (Hidden)',
                    description: 'Saved privately for editorial review',
                  },
                  {
                    value: 'unpublished',
                    label: 'Unpublished (Hidden)',
                    description: 'Removed from public portal listings',
                  },
                ]}
                searchPlaceholder="Search status..."
                className="mt-1.5 w-full"
              />
            </div>

            <div>
              <label
                htmlFor="article-date"
                className="block text-xs font-semibold text-[#555555]"
              >
                Publication Date & Time
              </label>
              <input
                id="article-date"
                type="datetime-local"
                value={form.publishedAtLocal}
                onChange={(e) => updateField('publishedAtLocal', e.target.value)}
                className="mt-1.5 h-10 w-full border border-[#CCCCCC] px-3 text-sm font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="article-tags"
                className="block text-xs font-semibold text-[#555555]"
              >
                Tags (Comma-separated)
              </label>
              <input
                id="article-tags"
                type="text"
                value={form.tagsText}
                onChange={(e) => updateField('tagsText', e.target.value)}
                placeholder="वीरगञ्ज, पर्सा, विकास"
                className="mt-1.5 h-10 w-full border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div className="space-y-2.5 border-t border-[#E5E5E5] pt-3">
              <label className="flex items-center justify-between gap-3 text-sm font-medium text-[#202124] cursor-pointer">
                <span>Featured News (प्रमुख समाचार)</span>
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => updateField('isFeatured', e.target.checked)}
                  className="h-4 w-4 accent-[#C62828]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-sm font-medium text-[#202124] cursor-pointer">
                <span>Breaking News (ब्रेकिङ न्युज)</span>
                <input
                  type="checkbox"
                  checked={form.isBreaking}
                  onChange={(e) => updateField('isBreaking', e.target.checked)}
                  className="h-4 w-4 accent-[#C62828]"
                />
              </label>
            </div>
          </div>

          {/* Featured Image */}
          <div className="border border-[#E5E5E5] bg-white p-5 space-y-3.5">
            <h3 className="font-[family-name:var(--font-english)] text-sm font-bold text-[#202124] border-b border-[#E5E5E5] pb-2">
              Featured Image
            </h3>

            {form.featuredImage ? (
              <EditorialImage
                src={form.featuredImage}
                alt={form.imageCaption || form.title || 'Featured preview'}
                aspectClass="aspect-[16/10]"
              />
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center border border-dashed border-[#CCCCCC] bg-[#F5F6F7] text-xs text-[#777777]">
                No featured image selected
              </div>
            )}

            <button
              type="button"
              onClick={() => setMediaTarget('featured')}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 border border-[#202124] bg-white px-3 text-xs font-semibold text-[#202124] hover:bg-[#202124] hover:text-white transition-colors"
            >
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              <span>Select from Media Library / Upload</span>
            </button>

            <div>
              <label
                htmlFor="article-image-url"
                className="block text-xs font-semibold text-[#555555]"
              >
                Or Image URL / Reference
              </label>
              <input
                id="article-image-url"
                type="text"
                value={form.featuredImage}
                onChange={(e) => updateField('featuredImage', e.target.value)}
                placeholder="https://..."
                className="mt-1 h-9 w-full border border-[#CCCCCC] px-3 text-xs font-[family-name:var(--font-english)] text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="article-image-caption"
                className="block text-xs font-semibold text-[#555555]"
              >
                Image Caption
              </label>
              <input
                id="article-image-caption"
                type="text"
                value={form.imageCaption}
                onChange={(e) => updateField('imageCaption', e.target.value)}
                placeholder="तस्बिरको विवरण..."
                className="mt-1 h-9 w-full border border-[#CCCCCC] px-3 text-xs text-[#202124] focus:border-[#C62828] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Media Picker Modal */}
      <MediaPickerModal
        open={mediaTarget !== null}
        currentValue={
          mediaTarget === 'og' ? form.ogImage : form.featuredImage
        }
        onSelect={(ref, alt) => {
          if (mediaTarget === 'og') {
            updateField('ogImage', ref);
            if (!form.ogImageAlt && alt) {
              updateField('ogImageAlt', alt);
            }
          } else {
            updateField('featuredImage', ref);
            if (!form.imageCaption && alt) {
              updateField('imageCaption', alt);
            }
          }
        }}
        onClose={() => setMediaTarget(null)}
      />

      {/* Live Newspaper Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Article Preview"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col border border-[#E5E5E5] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-[#F5F6F7] px-5 py-3">
              <span className="font-[family-name:var(--font-english)] text-xs font-bold uppercase tracking-wider text-[#202124]">
                Editorial Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="p-1 text-[#555555] hover:text-[#202124]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 sm:p-8 space-y-5">
              <p className="text-xs font-semibold text-[#C62828]">
                {selectedCategoryObj?.nepaliName ?? form.category}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] leading-snug">
                {form.title || 'शीर्षक लेखिएको छैन'}
              </h1>
              {form.summary && (
                <p className="text-base text-[#444444] leading-relaxed font-medium">
                  {form.summary}
                </p>
              )}
              <div className="border-y border-[#E5E5E5] py-2.5 text-xs text-[#777777]">
                {form.author} ·{' '}
                {formatNepaliDateTime(
                  form.publishedAtLocal
                    ? new Date(form.publishedAtLocal).toISOString()
                    : new Date().toISOString()
                )}
              </div>
              {form.featuredImage && (
                <figure>
                  <EditorialImage
                    src={form.featuredImage}
                    alt={form.title || 'Preview'}
                    aspectClass="aspect-[16/10]"
                  />
                  {form.imageCaption && (
                    <figcaption className="mt-2 text-xs italic text-[#777777]">
                      {form.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}
              <div
                ref={previewBodyRef}
                className="space-y-4 text-[17px] leading-[1.9] text-[#252525] [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#C62828] [&_a]:underline [&_img]:my-4 [&_img]:w-full [&_img]:border [&_img]:border-[#E5E5E5]"
                dangerouslySetInnerHTML={{
                  __html: previewHtml,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Unsaved Changes Warning */}
      <ConfirmDialog
        open={leaveConfirmOpen}
        title="Discard Unsaved Changes?"
        description="You have unsaved changes in this news article. Leaving now will discard your edits."
        confirmLabel="Discard & Leave"
        cancelLabel="Stay in Editor"
        onConfirm={() => {
          setIsDirty(false);
          setLeaveConfirmOpen(false);
          navigate('/admin/news');
        }}
        onCancel={() => setLeaveConfirmOpen(false)}
      />
    </div>
  );
}
