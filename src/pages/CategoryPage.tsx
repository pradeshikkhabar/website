import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { useGetCategoryNewsQuery } from '../services/newsApi';
import { useAppSelector } from '../store/hooks';
import { toNepaliDigits } from '../utils/nepaliDate';
import { scrollToTopSmooth } from '../utils/motionConfig';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  getSiteBaseUrl,
  useDocumentSeo,
} from '../utils/seo';
import { NewsCard } from '../components/common/NewsCard';
import { SearchSelect } from '../components/common/SearchSelect';
import {
  EmptyNotice,
  ErrorNotice,
  NewsGridSkeleton,
} from '../components/common/StateFeedback';
import { MostReadWidget } from '../components/home/MostReadWidget';
import { ContentReveal } from '../components/motion/ContentReveal';

const ITEMS_PER_PAGE = 12;
type CategorySort = 'latest' | 'popular';

export function CategoryPage() {
  const { type } = useParams<{ type: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [filterQuery, setFilterQuery] = useState('');
  const [sortBy, setSortBy] = useState<CategorySort>('latest');

  const allCategories = useAppSelector((state) => state.cms.categories);
  const activeCategories = useMemo(
    () => allCategories.filter((c) => c.isActive),
    [allCategories]
  );

  const category = useMemo(
    () => activeCategories.find((c) => c.slug === type),
    [activeCategories, type]
  );
  const validSlug = category?.slug;

  // Reset pagination & local filters whenever the category slug changes
  useEffect(() => {
    setPage(1);
    setFilterQuery('');
    setSortBy('latest');
  }, [type]);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetCategoryNewsQuery(
      {
        type: validSlug ?? 'politics',
        page: filterQuery.trim() || sortBy !== 'latest' ? 1 : page,
        limit: filterQuery.trim() || sortBy !== 'latest' ? 50 : ITEMS_PER_PAGE,
      },
      { skip: !validSlug }
    );

  const categoryItems = data?.items ?? [];

  const seoStructuredData = useMemo(() => {
    if (!category) return null;
    const siteUrl = getSiteBaseUrl();
    const pageUrl = buildAbsoluteRouteUrl(`/category/${category.slug}`);
    const collectionSchema: Record<string, unknown> = {
      '@type': 'CollectionPage',
      url: pageUrl,
      name: category.seoTitle,
      description: category.seoDescription,
      inLanguage: 'ne',
      isPartOf: {
        '@type': 'WebSite',
        ...(siteUrl ? { '@id': `${siteUrl}/#website`, url: `${siteUrl}/` } : {}),
        name: `${BRAND.nepaliName} | ${BRAND.englishName}`,
      },
    };

    const breadcrumbSchema = buildBreadcrumbSchema([
      { name: 'गृहपृष्ठ', path: '/' },
      { name: category.nepaliName, path: `/category/${category.slug}` },
    ]);

    const graph: Record<string, unknown>[] = [collectionSchema, breadcrumbSchema];
    if (categoryItems.length > 0) {
      graph.push({
        '@type': 'ItemList',
        name: `${category.nepaliName} समाचार`,
        itemListElement: categoryItems.slice(0, 12).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: buildAbsoluteRouteUrl(`/news/${item.slug}`),
          name: item.title,
        })),
      });
    }
    return graph;
  }, [category, categoryItems]);

  useDocumentSeo({
    title: category
      ? category.seoTitle
      : `वर्ग फेला परेन | ${BRAND.nepaliName}`,
    description: category
      ? category.seoDescription
      : 'तपाईँले खोज्नुभएको समाचार वर्ग उपलब्ध छैन। प्रदेशिक खबरको गृहपृष्ठमा फर्कनुहोस्।',
    image: categoryItems[0]?.featuredImage,
    imageAlt: category
      ? `${category.nepaliName} (${category.englishName}) — ${BRAND.nepaliName}`
      : undefined,
    keywords: category
      ? [
          category.nepaliName,
          category.englishName,
          `${category.nepaliName} समाचार`,
          BRAND.nepaliName,
          BRAND.englishName,
        ]
      : undefined,
    noIndex: !category,
    structuredData: seoStructuredData,
  });

  // Invalid category slug handling
  if (!validSlug || !category) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16">
        <div className="mx-auto max-w-2xl border border-[#E5E5E5] bg-[#F5F6F7] p-8 sm:p-10 text-center">
          <p className="font-[family-name:var(--font-english)] text-xs font-semibold tracking-widest text-[#C62828] uppercase">
            Category Not Found
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#202124]">
            यो समाचार वर्ग फेला परेन
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#555555] leading-relaxed">
            तपाईँले अनुरोध गर्नुभएको समाचार वर्ग (
            <span className="font-[family-name:var(--font-english)] font-medium text-[#202124]">
              {type}
            </span>
            ) उपलब्ध छैन। कृपया तलका उपलब्ध समाचार वर्गहरू वा गृहपृष्ठ छनोट गर्नुहोस्।
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 border-t border-[#E5E5E5] pt-5 text-sm">
            {activeCategories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${cat.slug}`}
                className="font-semibold text-[#202124] hover:text-[#C62828] hover:underline"
              >
                {cat.nepaliName}
              </Link>
            ))}
          </div>

          <div className="mt-7">
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-[#C62828] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A31F1F]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>गृहपृष्ठमा फर्कनुहोस्</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rawArticles = data?.items ?? [];
  const trimmedFilter = filterQuery.trim().toLowerCase();
  const isCustomFilterActive = Boolean(trimmedFilter) || sortBy !== 'latest';

  const processedArticles = useMemo(() => {
    let list = rawArticles;
    if (trimmedFilter) {
      list = list.filter((item) => {
        const hay = `${item.title} ${item.summary} ${item.author} ${item.tags.join(' ')}`.toLowerCase();
        return hay.includes(trimmedFilter);
      });
    }
    if (sortBy === 'popular') {
      list = [...list].sort((a, b) => (b.views || 0) - (a.views || 0));
    }
    return list;
  }, [rawArticles, trimmedFilter, sortBy]);

  const totalCount = isCustomFilterActive
    ? processedArticles.length
    : data?.total ?? 0;
  const totalPages = isCustomFilterActive
    ? Math.max(1, Math.ceil(processedArticles.length / ITEMS_PER_PAGE))
    : data?.totalPages ?? 1;
  const safePage = Math.min(page, totalPages);

  const visibleArticles = isCustomFilterActive
    ? processedArticles.slice(
        (safePage - 1) * ITEMS_PER_PAGE,
        safePage * ITEMS_PER_PAGE
      )
    : processedArticles;

  const featuredArticle =
    safePage === 1 && !trimmedFilter ? visibleArticles[0] : undefined;
  const remainingArticles = featuredArticle
    ? visibleArticles.slice(1)
    : visibleArticles;

  return (
    <div className="bg-white">
      {/* Category Header */}
      <section className="border-b border-[#E5E5E5] bg-[#F5F6F7]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-7 sm:py-10">
          <nav
            aria-label="ब्रेडक्रम्ब"
            className="mb-3 flex items-center gap-2 text-xs text-[#777777]"
          >
            <Link to="/" className="hover:text-[#C62828]">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#202124]">
              {category.nepaliName}
            </span>
          </nav>

          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-3">
                <h1 className="text-2xl sm:text-4xl font-extrabold text-[#202124] tracking-tight">
                  {category.nepaliName}
                </h1>
                <span className="font-[family-name:var(--font-english)] text-sm font-semibold tracking-wider text-[#C62828]">
                  {category.englishName}
                </span>
              </div>
              {category.description && (
                <p className="mt-2.5 max-w-3xl text-sm sm:text-base text-[#555555] leading-relaxed">
                  {category.description}
                </p>
              )}
            </div>

            {!isLoading && totalCount > 0 && (
              <p className="text-xs font-medium text-[#777777] tabular-nums">
                कुल {toNepaliDigits(totalCount)} समाचार
              </p>
            )}
          </div>

          {/* In-Category Search & Sort Bar */}
          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#E5E5E5] pt-4">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#777777]"
                aria-hidden="true"
              />
              <label htmlFor="category-filter-input" className="sr-only">
                {category.nepaliName} भित्र खोज्नुहोस्
              </label>
              <input
                id="category-filter-input"
                type="search"
                value={filterQuery}
                onChange={(e) => {
                  setFilterQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`${category.nepaliName} भित्र समाचार खोज्नुहोस्...`}
                className="h-10 w-full border border-[#CCCCCC] bg-white pl-9 pr-9 text-sm text-[#202124] placeholder:text-[#777777] focus:border-[#C62828] focus:outline-none"
              />
              {filterQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterQuery('');
                    setPage(1);
                  }}
                  aria-label="खोज हटाउनुहोस्"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#202124]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <SearchSelect
                ariaLabel="अन्य वर्गमा जानुहोस्"
                value={validSlug}
                onChange={(slug) => {
                  if (slug && slug !== validSlug) {
                    navigate(`/category/${slug}`);
                  }
                }}
                options={activeCategories.map((cat) => ({
                  value: cat.slug,
                  label: cat.nepaliName,
                  description: cat.englishName,
                  keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
                }))}
                searchPlaceholder="वर्ग खोज्नुहोस्..."
                emptyText="कुनै वर्ग फेला परेन"
                size="md"
                className="w-full sm:w-48"
              />

              <SearchSelect
                ariaLabel="क्रम छनोट"
                value={sortBy}
                onChange={(val) => {
                  setSortBy(val as CategorySort);
                  setPage(1);
                }}
                options={[
                  { value: 'latest', label: 'नवीनतम पहिले' },
                  { value: 'popular', label: 'सर्वाधिक पढिएका' },
                ]}
                searchable={false}
                size="md"
                menuAlign="right"
                minMenuWidth={170}
                className="w-full sm:w-44"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8">
            {isLoading ? (
              <NewsGridSkeleton count={6} />
            ) : isError ? (
              <ErrorNotice onRetry={refetch} />
            ) : visibleArticles.length === 0 ? (
              <div className="space-y-4">
                <EmptyNotice
                  title={
                    trimmedFilter
                      ? `"${filterQuery}" सँग मिल्ने समाचार यस वर्गमा फेला परेन।`
                      : `${category.nepaliName} वर्गमा हाल समाचार उपलब्ध छैनन्।`
                  }
                  description={
                    trimmedFilter
                      ? 'कृपया अर्को शब्द प्रयोग गर्नुहोस् वा फिल्टर हटाएर सबै समाचार हेर्नुहोस्।'
                      : 'नयाँ समाचार प्रकाशित भएपछि यहाँ स्वतः देखिनेछन्।'
                  }
                />
                {trimmedFilter && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterQuery('');
                        setSortBy('latest');
                      }}
                      className="min-h-[40px] border border-[#202124] bg-white px-5 text-xs font-semibold text-[#202124] hover:bg-[#202124] hover:text-white transition-colors"
                    >
                      फिल्टर हटाउनुहोस्
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <ContentReveal
                className={
                  isFetching
                    ? 'opacity-70 transition-opacity duration-200'
                    : 'transition-opacity duration-200'
                }
              >
                {/* Category Lead Featured Story (Page 1, unfiltered) */}
                {featuredArticle && (
                  <div className="mb-9 pb-9 border-b border-[#E5E5E5]">
                    <NewsCard
                      article={featuredArticle}
                      variant="lead"
                      priority
                      showCategory={false}
                      showAuthor
                    />
                  </div>
                )}

                {/* Category News Grid / Feed */}
                {remainingArticles.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-9">
                    {remainingArticles.map((article) => (
                      <NewsCard
                        key={article.id}
                        article={article}
                        variant="grid"
                        showCategory={false}
                        showAuthor
                      />
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="पृष्ठ नेभिगेसन"
                    className="mt-10 flex items-center justify-between border-t border-[#E5E5E5] pt-6"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPage((prev) => Math.max(1, prev - 1));
                        scrollToTopSmooth(false);
                      }}
                      disabled={safePage <= 1}
                      className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#E5E5E5] px-4 text-sm font-semibold text-[#202124] transition-colors hover:border-[#202124] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>अघिल्लो</span>
                    </button>

                    <span className="text-sm text-[#555555] tabular-nums">
                      पृष्ठ {toNepaliDigits(safePage)} / {toNepaliDigits(totalPages)}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        setPage((prev) => Math.min(totalPages, prev + 1));
                        scrollToTopSmooth(false);
                      }}
                      disabled={safePage >= totalPages}
                      className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#E5E5E5] px-4 text-sm font-semibold text-[#202124] transition-colors hover:border-[#202124] disabled:opacity-40"
                    >
                      <span>अर्को</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </ContentReveal>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-8 lg:sticky lg:top-16">
            <MostReadWidget limit={5} />

            {/* Other Categories Directory */}
            <aside className="border border-[#E5E5E5] bg-white p-5">
              <h2 className="border-b border-[#E5E5E5] pb-2.5 text-base font-bold text-[#202124]">
                अन्य समाचार वर्गहरू
              </h2>
              <ul className="mt-3 divide-y divide-[#E5E5E5]">
                {activeCategories
                  .filter((c) => c.slug !== validSlug)
                  .map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        to={`/category/${cat.slug}`}
                        className="flex min-h-[42px] items-center justify-between py-2 text-sm font-medium text-[#202124] transition-colors hover:text-[#C62828]"
                      >
                        <span>{cat.nepaliName}</span>
                        <span className="font-[family-name:var(--font-english)] text-xs text-[#777777]">
                          {cat.englishName}
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
