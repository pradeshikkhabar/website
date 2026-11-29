import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Eye,
  ExternalLink,
  Film,
  Link2,
  Printer,
  Share2,
  User,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { resolveAssetUrl, toAbsoluteAssetUrl, useResolvedMediaUrl } from '../config/assets';
import { BRAND } from '../config/brand';
import { CATEGORY_MAP } from '../config/categories';
import {
  useGetArticleBySlugQuery,
  useRecordArticleViewMutation,
} from '../services/newsApi';
import { incrementArticleViews } from '../store/cmsSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setArticleFontScale, type ArticleFontScale } from '../store/uiSlice';
import {
  resolveExternalVideoEmbed,
  sanitizeEditorialHtml,
} from '../utils/htmlSanitizer';
import {
  estimateNepaliReadingMinutes,
  formatEnglishShortDate,
  formatNepaliDateTime,
  toNepaliDigits,
} from '../utils/nepaliDate';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  useDocumentSeo,
} from '../utils/seo';
import { EditorialImage } from '../components/common/EditorialImage';
import { NewsCard } from '../components/common/NewsCard';
import { SectionHeader } from '../components/common/SectionHeader';
import {
  ArticleDetailSkeleton,
  ErrorNotice,
} from '../components/common/StateFeedback';
import { MostReadWidget } from '../components/home/MostReadWidget';
import { ContentReveal } from '../components/motion/ContentReveal';
import { ReadingProgressBar } from '../components/motion/ReadingProgressBar';

const FONT_SCALE_CLASS: Record<ArticleFontScale, string> = {
  base: 'text-[17px] leading-[1.9]',
  lg: 'text-[19px] leading-[1.95]',
  xl: 'text-[21px] leading-[2]',
};

function AuthorBioCard({
  name,
  designation,
  biography,
  profileImage,
}: {
  name: string;
  designation: string;
  biography: string;
  profileImage: string;
}) {
  const avatarUrl = useResolvedMediaUrl(profileImage);

  return (
    <aside
      aria-label="लेखक परिचय"
      className="mt-9 flex items-start gap-4 border border-[#E5E5E5] bg-[#F5F6F7] p-5"
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="h-14 w-14 shrink-0 border border-[#E5E5E5] object-cover bg-white"
        />
      ) : (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#E5E5E5] bg-white text-[#F4750E]">
          <User className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-[#061B38]">{name}</p>
        {designation && (
          <p className="mt-0.5 text-xs font-semibold text-[#F4750E]">
            {designation}
          </p>
        )}
        {biography && (
          <p className="mt-2 text-xs sm:text-sm text-[#555555] leading-relaxed">
            {biography}
          </p>
        )}
      </div>
    </aside>
  );
}

export function ArticlePage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const dispatch = useAppDispatch();
  const fontScale = useAppSelector((state) => state.ui.articleFontScale);
  const categories = useAppSelector((state) => state.cms.categories);
  const authors = useAppSelector((state) => state.cms.authors);
  const settings = useAppSelector((state) => state.cms.settings);
  const [copied, setCopied] = useState(false);
  const [recordedViews, setRecordedViews] = useState<{ slug: string; views: number } | null>(null);
  const viewedSlugRef = useRef<string | null>(null);
  const richBodyRef = useRef<HTMLDivElement>(null);

  const [recordArticleView] = useRecordArticleViewMutation();

  const { data, isLoading, isError, refetch } = useGetArticleBySlugQuery(slug, {
    skip: !slug,
  });

  const article = data?.article;
  const related = data?.related ?? [];
  const previous = data?.previous ?? null;
  const next = data?.next ?? null;

  // Count article view once per unique slug visit so Dashboard & Most Read stay live
  useEffect(() => {
    if (article?.slug && viewedSlugRef.current !== article.slug) {
      viewedSlugRef.current = article.slug;
      dispatch(incrementArticleViews(article.slug));
      recordArticleView(article.slug)
        .unwrap()
        .then((res) => {
          setRecordedViews({ slug: article.slug, views: res.views });
        })
        .catch(() => {
          // Keep fetched/optimistic count if view tracking fails
        });
    }
  }, [article?.slug, dispatch, recordArticleView]);

  const category = useMemo(() => {
    if (!article) return undefined;
    return (
      categories.find((c) => c.slug === article.category) ??
      CATEGORY_MAP[article.category] ?? {
        slug: article.category,
        nepaliName: article.category,
        englishName: article.category,
        description: '',
        seoTitle: article.category,
        seoDescription: '',
      }
    );
  }, [article, categories]);

  const matchedAuthor = useMemo(() => {
    if (!article) return undefined;
    return authors.find(
      (a) =>
        (article.authorId && a.id === article.authorId) ||
        a.name === article.author
    );
  }, [article, authors]);

  const sameCategoryArticles = useMemo(() => {
    if (!article) return [];
    return related.filter((item) => item.category === article.category);
  }, [article, related]);

  const otherRelatedArticles = useMemo(() => {
    if (!article) return [];
    return related.filter((item) => item.category !== article.category);
  }, [article, related]);

  const sanitizedHtml = useMemo(() => {
    if (!article?.contentHtml?.trim()) return '';
    return sanitizeEditorialHtml(article.contentHtml);
  }, [article?.contentHtml]);

  // Normalize image references embedded inside rich HTML
  useEffect(() => {
    const container = richBodyRef.current;
    if (!container || !sanitizedHtml) return;
    const images = Array.from(container.querySelectorAll('img'));
    images.forEach((img) => {
      const rawSrc = img.getAttribute('src') ?? '';
      if (rawSrc) {
        const normalized = resolveAssetUrl(rawSrc);
        if (normalized && normalized !== rawSrc) {
          img.setAttribute('src', normalized);
        }
      }
    });
  }, [sanitizedHtml]);

  const resolvedOgImage = useMemo(() => {
    if (!article) return settings.seo.socialSharingImage || undefined;
    const candidates = [
      article.ogImage,
      article.featuredImage,
      settings.seo.socialSharingImage,
    ];
    for (const candidate of candidates) {
      if (toAbsoluteAssetUrl(candidate)) {
        return candidate;
      }
    }
    return undefined;
  }, [article, settings.seo.socialSharingImage]);

  const articleJsonLd = useMemo(() => {
    if (!article || !category) return null;
    const resolvedImage =
      toAbsoluteAssetUrl(resolvedOgImage) ||
      toAbsoluteAssetUrl(BRAND.logos.primary);
    const articleUrl = buildAbsoluteRouteUrl(`/news/${article.slug}`);
    const plainBodyWords = article.content
      .join(' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    const newsArticleSchema: Record<string, unknown> = {
      '@type': 'NewsArticle',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': articleUrl,
      },
      url: articleUrl,
      headline: article.title,
      description: article.seoDescription || article.summary,
      image: resolvedImage ? [resolvedImage] : undefined,
      datePublished: article.publishedAt,
      dateModified: article.updatedAt || article.publishedAt,
      inLanguage: 'ne',
      articleSection: category.nepaliName,
      ...(article.tags.length > 0 ? { keywords: article.tags.join(', ') } : {}),
      ...(plainBodyWords > 0 ? { wordCount: plainBodyWords } : {}),
      author: {
        '@type': 'Person',
        name: article.author || BRAND.nepaliName,
      },
      publisher: buildOrganizationSchema(),
    };

    const breadcrumbSchema = buildBreadcrumbSchema([
      { name: 'गृहपृष्ठ', path: '/' },
      { name: category.nepaliName, path: `/category/${category.slug}` },
      { name: article.title, path: `/news/${article.slug}` },
    ]);

    return [newsArticleSchema, breadcrumbSchema];
  }, [article, category, resolvedOgImage]);

  useDocumentSeo({
    title: article
      ? article.seoTitle || `${article.title} | ${BRAND.nepaliName}`
      : isLoading
        ? `समाचार लोड हुँदैछ... | ${BRAND.nepaliName}`
        : `समाचार फेला परेन | ${BRAND.nepaliName}`,
    description: article
      ? article.seoDescription || article.summary
      : settings.seo.defaultSeoDescription || BRAND.positioningNepali,
    type: article ? 'article' : 'website',
    image: resolvedOgImage,
    imageAlt: article?.ogImageAlt || article?.imageCaption || article?.title,
    keywords: article
      ? [...article.tags, category?.nepaliName ?? '', BRAND.nepaliName]
      : undefined,
    noIndex: !isLoading && !article,
    article: article
      ? {
          publishedTime: article.publishedAt,
          modifiedTime: article.updatedAt || article.publishedAt,
          section: category?.nepaliName,
          author: article.author || BRAND.nepaliName,
          tags: article.tags,
        }
      : undefined,
    structuredData: articleJsonLd,
  });

  const handleCopyLink = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  if (isLoading) {
    return <ArticleDetailSkeleton />;
  }

  if (isError || !article || !category) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16">
        <div className="mx-auto max-w-xl">
          <ErrorNotice
            message="यो समाचार सामग्री फेला परेन वा लोड हुन सकेन।"
            onRetry={refetch}
          />
          <div className="mt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4750E] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>गृहपृष्ठमा फर्कनुहोस्</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const readMinutes = estimateNepaliReadingMinutes(article.content);
  const displayedViews =
    recordedViews && recordedViews.slug === article.slug
      ? recordedViews.views
      : (article.views ?? 0);
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const encodedUrl = encodeURIComponent(currentUrl);
  const encodedTitle = encodeURIComponent(article.title);
  const videoEmbed = article.isVideo
    ? resolveExternalVideoEmbed(article.videoUrl || '')
    : { type: 'none' as const, src: '' };

  const publishedTimeMs = new Date(article.publishedAt).getTime();
  const updatedTimeMs = article.updatedAt ? new Date(article.updatedAt).getTime() : NaN;
  const showUpdatedTimestamp =
    Number.isFinite(publishedTimeMs) &&
    Number.isFinite(updatedTimeMs) &&
    updatedTimeMs - publishedTimeMs > 120_000;

  return (
    <div className="bg-white">
      <ReadingProgressBar />

      <ContentReveal className="mx-auto max-w-[1240px] px-4 sm:px-6 py-7 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Main Article Column */}
          <article className="lg:col-span-8">
            {/* Breadcrumb & Category */}
            <nav
              aria-label="ब्रेडक्रम्ब"
              className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[#777777]"
            >
              <Link to="/" className="hover:text-[#F4750E]">
                गृहपृष्ठ
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                to={`/category/${article.category}`}
                className="font-semibold text-[#F4750E] hover:underline"
              >
                {category.nepaliName}
              </Link>
            </nav>

            {/* Headline */}
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#061B38] leading-[1.34] tracking-tight">
              {article.title}
            </h1>

            {/* Subtitle / Summary Deck */}
            <p className="mt-4 text-base sm:text-lg text-[#444444] leading-[1.78] font-medium">
              {article.summary}
            </p>

            {/* Author, Published/Updated Timestamps & Utility Row */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[#E5E5E5] py-3.5 text-xs sm:text-sm text-[#555555]">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#061B38]">
                    <User className="h-4 w-4 text-[#F4750E]" aria-hidden="true" />
                    <span>{article.author}</span>
                  </span>
                  <span className="text-[#CCCCCC]" aria-hidden="true">
                    ·
                  </span>
                  <time dateTime={article.publishedAt} className="tabular-nums">
                    प्रकाशित: {formatNepaliDateTime(article.publishedAt)}
                  </time>
                  <span className="hidden sm:inline text-[#CCCCCC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline font-[family-name:var(--font-english)] text-xs text-[#777777]">
                    {formatEnglishShortDate(article.publishedAt)}
                  </span>
                  <span className="text-[#CCCCCC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#777777] tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{toNepaliDigits(readMinutes)} मिनेट पढाइ</span>
                  </span>
                  <span className="text-[#CCCCCC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#777777] tabular-nums">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{toNepaliDigits(displayedViews.toLocaleString('en-US'))} पटक पढिएको</span>
                  </span>
                </div>

                {showUpdatedTimestamp && (
                  <p className="text-xs text-[#777777] tabular-nums">
                    अद्यावधिक: <time dateTime={article.updatedAt}>{formatNepaliDateTime(article.updatedAt)}</time>
                  </p>
                )}
              </div>

              {/* Reading Font Size Controls */}
              <div
                className="flex items-center gap-1 border border-[#E5E5E5] p-0.5 no-print"
                role="group"
                aria-label="अक्षरको आकार"
              >
                {(
                  [
                    { value: 'base', label: 'अ-' },
                    { value: 'lg', label: 'अ' },
                    { value: 'xl', label: 'अ+' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={fontScale === option.value}
                    onClick={() => dispatch(setArticleFontScale(option.value))}
                    className={`min-h-[32px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                      fontScale === option.value
                        ? 'bg-[#061B38] text-white'
                        : 'text-[#555555] hover:text-[#061B38]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Video Player OR Featured Editorial Photograph */}
            <figure className="mt-6">
              {videoEmbed.type === 'youtube' || videoEmbed.type === 'vimeo' ? (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={videoEmbed.src}
                    title={article.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : videoEmbed.type === 'direct' ? (
                <div className="aspect-video w-full bg-black">
                  <video
                    src={videoEmbed.src}
                    controls
                    className="h-full w-full"
                  >
                    तपाईँको ब्राउजरले भिडियो प्लेब्याक समर्थन गर्दैन।
                  </video>
                </div>
              ) : (
                <>
                  <EditorialImage
                    src={article.featuredImage}
                    alt={article.title}
                    aspectClass="aspect-[16/10]"
                    priority
                  />
                  {videoEmbed.type === 'external' ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-[#E5E5E5] bg-[#F5F6F7] px-4 py-3 text-xs sm:text-sm text-[#444444]">
                      <span>यो भिडियो बाह्य लिङ्कमा उपलब्ध छ।</span>
                      <a
                        href={videoEmbed.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-[#F4750E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#D45F00]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>भिडियो हेर्नुहोस्</span>
                      </a>
                    </div>
                  ) : (
                    article.isVideo && (
                      <div className="mt-3 flex items-start gap-2.5 border border-[#E5E5E5] bg-[#F5F6F7] px-4 py-3 text-xs sm:text-sm text-[#444444]">
                        <Film
                          className="h-4 w-4 text-[#F4750E] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <p>
                          यो भिडियो समाचारको पूर्वावलोकन हो। Admin Dashboard बाट YouTube,
                          Vimeo वा प्रत्यक्ष MP4 लिङ्क थपेपछि यहाँ प्रत्यक्ष प्लेब्याक चल्नेछ।
                        </p>
                      </div>
                    )
                  )}
                </>
              )}
              {article.imageCaption && (
                <figcaption className="mt-2.5 border-b border-[#E5E5E5] pb-2.5 text-xs sm:text-[13px] text-[#777777] italic leading-relaxed">
                  {article.imageCaption}
                </figcaption>
              )}
            </figure>

            {/* Article Body Prose (Optimal Reading Measure 65–72ch) */}
            {sanitizedHtml ? (
              <div
                ref={richBodyRef}
                className={`mt-8 max-w-[68ch] space-y-5 text-[#252525] [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#061B38] [&_h2]:mt-7 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#061B38] [&_h3]:mt-6 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_a]:text-[#F4750E] [&_a]:underline [&_blockquote]:my-6 [&_blockquote]:border-y [&_blockquote]:border-[#E5E5E5] [&_blockquote]:py-4 [&_blockquote]:italic [&_blockquote]:text-[#444444] [&_img]:my-5 [&_img]:w-full [&_img]:border [&_img]:border-[#E5E5E5] ${FONT_SCALE_CLASS[fontScale]}`}
                dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
              />
            ) : (
              <div className="mt-8 max-w-[68ch] space-y-6 text-[#252525]">
                {article.content.map((paragraph, idx) => (
                  <p key={idx} className={FONT_SCALE_CLASS[fontScale]}>
                    {paragraph}
                  </p>
                ))}
              </div>
            )}

            {/* Author / Desk Credibility Bio Box */}
            {matchedAuthor && (
              <AuthorBioCard
                name={matchedAuthor.name}
                designation={matchedAuthor.designation}
                biography={matchedAuthor.biography}
                profileImage={matchedAuthor.profileImage}
              />
            )}

            {/* Tags (Unboxed Inline Links) */}
            {article.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[#E5E5E5] pt-5 text-sm">
                <span className="font-semibold text-[#061B38]">विषयहरू:</span>
                {article.tags.map((tag, idx) => (
                  <span key={tag} className="inline-flex items-center gap-3">
                    <Link
                      to={`/search?q=${encodeURIComponent(tag)}`}
                      className="text-[#555555] hover:text-[#F4750E] hover:underline"
                    >
                      {tag}
                    </Link>
                    {idx < article.tags.length - 1 && (
                      <span className="text-[#CCCCCC]" aria-hidden="true">
                        /
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}

            {/* Share Bar */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[#E5E5E5] py-4 no-print">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#061B38]">
                <Share2 className="h-4 w-4 text-[#F4750E]" aria-hidden="true" />
                <span>समाचार सेयर गर्नुहोस्</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center border border-[#E5E5E5] px-3.5 text-xs font-semibold text-[#061B38] hover:border-[#061B38] font-[family-name:var(--font-english)]"
                >
                  Facebook
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center border border-[#E5E5E5] px-3.5 text-xs font-semibold text-[#061B38] hover:border-[#061B38] font-[family-name:var(--font-english)]"
                >
                  X
                </a>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center border border-[#E5E5E5] px-3.5 text-xs font-semibold text-[#061B38] hover:border-[#061B38] font-[family-name:var(--font-english)]"
                >
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5E5E5] px-3.5 text-xs font-semibold text-[#061B38] hover:border-[#F4750E] hover:text-[#F4750E]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#F4750E]" aria-hidden="true" />
                      <span>लिङ्क कपी भयो</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>लिङ्क कपी</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#E5E5E5] px-3.5 text-xs font-semibold text-[#061B38] hover:border-[#061B38]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>प्रिन्ट</span>
                </button>
              </div>
            </div>

            {/* Previous & Next Article Navigation */}
            {(previous || next) && (
              <nav
                aria-label="अघिल्लो र अर्को समाचार"
                className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 no-print"
              >
                {previous ? (
                  <Link
                    to={`/news/${previous.slug}`}
                    className="group border border-[#E5E5E5] p-4 transition-colors hover:border-[#061B38]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#777777]">
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>अघिल्लो समाचार</span>
                    </span>
                    <p className="mt-1.5 text-sm font-bold text-[#061B38] group-hover:text-[#F4750E] leading-snug line-clamp-2">
                      {previous.title}
                    </p>
                  </Link>
                ) : (
                  <div />
                )}

                {next && (
                  <Link
                    to={`/news/${next.slug}`}
                    className="group border border-[#E5E5E5] p-4 text-left sm:text-right transition-colors hover:border-[#061B38]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#777777]">
                      <span>अर्को समाचार</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <p className="mt-1.5 text-sm font-bold text-[#061B38] group-hover:text-[#F4750E] leading-snug line-clamp-2">
                      {next.title}
                    </p>
                  </Link>
                )}
              </nav>
            )}

            {/* More From This Category */}
            {sameCategoryArticles.length > 0 && (
              <section
                aria-label={`${category.nepaliName} बाट थप समाचार`}
                className="mt-12 no-print"
              >
                <SectionHeader
                  title={`${category.nepaliName} बाट थप समाचार`}
                  englishLabel={`More in ${category.englishName}`}
                  href={`/category/${article.category}`}
                  linkLabel="सबै समाचार"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
                  {sameCategoryArticles.map((item) => (
                    <NewsCard
                      key={item.id}
                      article={item}
                      variant="grid"
                      showCategory={false}
                      showSummary={false}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Other Related News */}
            {otherRelatedArticles.length > 0 && (
              <section aria-label="सम्बन्धित समाचार" className="mt-10 no-print">
                <SectionHeader
                  title="थप पढ्नुपर्ने समाचार"
                  englishLabel="Recommended Reading"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
                  {otherRelatedArticles.map((item) => (
                    <NewsCard
                      key={item.id}
                      article={item}
                      variant="grid"
                      showSummary={false}
                    />
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Reading Margin Sidebar */}
          <div className="lg:col-span-4 lg:sticky lg:top-16 space-y-6 no-print">
            <MostReadWidget limit={5} />
          </div>
        </div>
      </ContentReveal>
    </div>
  );
}
