import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { useSearchNewsQuery } from '../services/newsApi';
import { useAppSelector } from '../store/hooks';
import type { CategorySlug } from '../types/news';
import { toNepaliDigits } from '../utils/nepaliDate';
import { useDocumentSeo } from '../utils/seo';
import { NewsCard } from '../components/common/NewsCard';
import { SearchSelect } from '../components/common/SearchSelect';
import {
  EmptyNotice,
  ErrorNotice,
  NewsGridSkeleton,
} from '../components/common/StateFeedback';
import { ContentReveal } from '../components/motion/ContentReveal';

const SUGGESTED_KEYWORDS = [
  'वीरगञ्ज',
  'संघीयता',
  'सुक्खा बन्दरगाह',
  'क्रिकेट',
  'मिथिला',
  'राजमार्ग',
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const allCategories = useAppSelector((state) => state.cms.categories);
  const activeCategories = useMemo(
    () => allCategories.filter((c) => c.isActive),
    [allCategories]
  );
  const urlQuery = searchParams.get('q') ?? '';
  const rawCategory = searchParams.get('category') ?? 'all';
  const activeCategory: CategorySlug | 'all' = activeCategories.some(
    (c) => c.slug === rawCategory
  )
    ? rawCategory
    : 'all';

  const [inputValue, setInputValue] = useState(urlQuery);
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');

  useEffect(() => {
    setInputValue(urlQuery);
  }, [urlQuery]);

  const trimmedQuery = urlQuery.trim();

  const { data, isLoading, isFetching, isError, refetch } = useSearchNewsQuery(
    {
      q: trimmedQuery,
      category: activeCategory,
      page: 1,
      limit: 24,
    },
    { skip: !trimmedQuery }
  );

  useDocumentSeo({
    title: trimmedQuery
      ? `"${trimmedQuery}" खोज नतिजा | ${BRAND.nepaliName}`
      : `समाचार खोज | ${BRAND.nepaliName}`,
    description:
      'प्रदेशिक खबरमा शीर्षक, विषय र सान्दर्भिक शब्दमार्फत नेपाली समाचार खोज्नुहोस्।',
    noIndex: true,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextQuery = inputValue.trim();
    const nextParams = new URLSearchParams();
    if (nextQuery) nextParams.set('q', nextQuery);
    if (activeCategory !== 'all') nextParams.set('category', activeCategory);
    setSearchParams(nextParams);
  };

  const handleCategoryFilter = (nextCat: CategorySlug | 'all') => {
    const nextParams = new URLSearchParams();
    if (trimmedQuery) nextParams.set('q', trimmedQuery);
    if (nextCat !== 'all') nextParams.set('category', nextCat);
    setSearchParams(nextParams);
  };

  const handleClear = () => {
    setInputValue('');
    setSearchParams(new URLSearchParams());
  };

  const rawResults = data?.items ?? [];
  const results = useMemo(() => {
    if (sortBy === 'popular') {
      return [...rawResults].sort((a, b) => (b.views || 0) - (a.views || 0));
    }
    return rawResults;
  }, [rawResults, sortBy]);

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'सबै वर्ग', description: 'All Categories' },
      ...activeCategories.map((cat) => ({
        value: cat.slug,
        label: cat.nepaliName,
        description: cat.englishName,
        keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
      })),
    ],
    [activeCategories]
  );

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#F5F6F7]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8 sm:py-10">
          <nav aria-label="ब्रेडक्रम्ब" className="mb-3 flex items-center gap-2 text-xs text-[#777777]">
            <Link to="/" className="hover:text-[#C62828]">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#202124]">समाचार खोज</span>
          </nav>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124]">
            समाचार खोज्नुहोस्
          </h1>
          <p className="mt-2 text-sm text-[#555555]">
            शीर्षक, विषय वा किवर्ड लेखेर उपलब्ध समाचार सामग्री खोज्न सक्नुहुन्छ।
          </p>

          <form
            onSubmit={handleSubmit}
            role="search"
            className="mt-5 flex max-w-3xl flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <label htmlFor="page-search-input" className="sr-only">
                समाचार खोज इनपुट
              </label>
              <input
                id="page-search-input"
                type="search"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="जस्तै: वीरगञ्ज, अर्थतन्त्र, संघीयता, क्रिकेट..."
                className="h-12 w-full border border-[#CCCCCC] bg-white pl-4 pr-10 text-sm sm:text-base text-[#202124] placeholder:text-[#777777] focus:border-[#C62828] focus:outline-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="खोज हटाउनुहोस्"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#202124] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <SearchSelect
              ariaLabel="वर्ग अनुसार छान्नुहोस्"
              value={activeCategory}
              onChange={(val) => handleCategoryFilter(val as CategorySlug | 'all')}
              options={categoryOptions}
              searchPlaceholder="वर्ग खोज्नुहोस्..."
              emptyText="कुनै वर्ग फेला परेन"
              clearable
              clearValue="all"
              size="lg"
              className="w-full sm:w-56 shrink-0"
            />

            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center gap-2 bg-[#C62828] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#A31F1F] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>खोज्नुहोस्</span>
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
        {!trimmedQuery ? (
          <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-8">
            <h2 className="text-lg font-bold text-[#202124]">
              लोकप्रिय खोज विषयहरू
            </h2>
            <p className="mt-1.5 text-sm text-[#555555]">
              खोज सुरु गर्न माथिको बाकसमा शब्द लेख्नुहोस् वा तलका कुनै विषय छान्नुहोस्:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTED_KEYWORDS.map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => {
                    setInputValue(keyword);
                    setSearchParams({ q: keyword });
                  }}
                  className="min-h-[38px] border border-[#E5E5E5] bg-white px-4 text-sm font-medium text-[#202124] transition-colors hover:border-[#C62828] hover:text-[#C62828] cursor-pointer"
                >
                  {keyword}
                </button>
              ))}
            </div>
          </div>
        ) : isLoading ? (
          <NewsGridSkeleton count={6} />
        ) : isError ? (
          <ErrorNotice onRetry={refetch} />
        ) : results.length === 0 ? (
          <EmptyNotice
            title={`"${trimmedQuery}" सँग मिल्ने समाचार फेला परेन।`}
            description="कृपया फरक शब्द प्रयोग गर्नुहोस् वा वर्ग फिल्टर 'सबै वर्ग' मा परिवर्तन गरी पुनः खोज्नुहोस्।"
          />
        ) : (
          <ContentReveal
            className={isFetching ? 'opacity-70 transition-opacity duration-200' : 'transition-opacity duration-200'}
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] pb-3">
              <p className="text-sm text-[#555555]">
                <strong className="font-bold text-[#202124]">"{trimmedQuery}"</strong>{' '}
                का लागि{' '}
                <span className="font-bold text-[#C62828] tabular-nums">
                  {toNepaliDigits(results.length)}
                </span>{' '}
                नतिजा फेला पर्‍यो।
              </p>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#666666]">क्रम:</span>
                <SearchSelect
                  ariaLabel="नतिजा क्रम छान्नुहोस्"
                  value={sortBy}
                  onChange={(val) => setSortBy(val as 'latest' | 'popular')}
                  options={[
                    { value: 'latest', label: 'नवीनतम पहिले' },
                    { value: 'popular', label: 'सर्वाधिक पढिएका' },
                  ]}
                  searchable={false}
                  size="sm"
                  menuAlign="right"
                  minMenuWidth={170}
                  className="w-40"
                />
              </div>
            </div>

            <div className="max-w-4xl">
              {results.map((article) => (
                <NewsCard
                  key={article.id}
                  article={article}
                  variant="horizontal"
                  showAuthor
                />
              ))}
            </div>
          </ContentReveal>
        )}
      </div>
    </div>
  );
}
