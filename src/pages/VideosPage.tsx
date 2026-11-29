import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { useGetVideoNewsQuery } from '../services/newsApi';
import { useAppSelector } from '../store/hooks';
import { toNepaliDigits } from '../utils/nepaliDate';
import { toAbsoluteAssetUrl } from '../config/assets';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  useDocumentSeo,
} from '../utils/seo';
import { NewsCard } from '../components/common/NewsCard';
import { SearchSelect } from '../components/common/SearchSelect';
import {
  EmptyNotice,
  ErrorNotice,
  NewsGridSkeleton,
} from '../components/common/StateFeedback';
import { ContentReveal } from '../components/motion/ContentReveal';

type VideoSort = 'latest' | 'popular';

export function VideosPage() {
  const { data, isLoading, isError, refetch } = useGetVideoNewsQuery({
    page: 1,
    limit: 50,
  });

  const allCategories = useAppSelector((state) => state.cms.categories);
  const activeCategories = useMemo(
    () => allCategories.filter((c) => c.isActive),
    [allCategories]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<VideoSort>('latest');

  const videos = data?.items ?? [];

  const videosStructuredData = useMemo(() => {
    const collectionSchema: Record<string, unknown> = {
      '@type': 'CollectionPage',
      url: buildAbsoluteRouteUrl('/videos'),
      name: `भिडियो समाचार | ${BRAND.nepaliName}`,
      description:
        'प्रदेशिक खबरका भिडियो रिपोर्ट, प्रादेशिक दृश्य सामग्री र सार्वजनिक सरोकारका प्रस्तुतिहरू।',
      inLanguage: 'ne',
    };

    const breadcrumbSchema = buildBreadcrumbSchema([
      { name: 'गृहपृष्ठ', path: '/' },
      { name: 'भिडियो समाचार', path: '/videos' },
    ]);

    const graph: Record<string, unknown>[] = [collectionSchema, breadcrumbSchema];
    if (videos.length > 0) {
      graph.push({
        '@type': 'ItemList',
        name: 'प्रदेशिक खबर भिडियो समाचार',
        itemListElement: videos.slice(0, 12).map((video, idx) => {
          const thumb = toAbsoluteAssetUrl(video.featuredImage);
          return {
            '@type': 'ListItem',
            position: idx + 1,
            item: {
              '@type': 'VideoObject',
              name: video.title,
              description: video.summary,
              ...(thumb ? { thumbnailUrl: [thumb] } : {}),
              uploadDate: video.publishedAt,
              ...(video.videoUrl ? { contentUrl: video.videoUrl } : {}),
              url: buildAbsoluteRouteUrl(`/videos/${video.slug}`),
              publisher: buildOrganizationSchema(),
            },
          };
        }),
      });
    }
    return graph;
  }, [videos]);

  useDocumentSeo({
    title: `भिडियो समाचार | ${BRAND.nepaliName} – ${BRAND.englishName}`,
    description:
      'प्रदेशिक खबरका ताजा भिडियो रिपोर्ट, प्रादेशिक दृश्य सामग्री, अन्तर्वार्ता र सार्वजनिक सरोकारका समाचार प्रस्तुतिहरू हेर्नुहोस्।',
    image: videos[0]?.featuredImage,
    imageAlt: `भिडियो समाचार — ${BRAND.nepaliName}`,
    keywords: [
      'भिडियो समाचार',
      'Nepali News Videos',
      BRAND.nepaliName,
      BRAND.englishName,
      'वीरगञ्ज भिडियो रिपोर्ट',
    ],
    structuredData: videosStructuredData,
  });

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    videos.forEach((v) => {
      map.set(v.category, (map.get(v.category) ?? 0) + 1);
    });
    return map;
  }, [videos]);

  const categoryOptions = useMemo(
    () => [
      {
        value: 'all',
        label: 'सबै वर्ग',
        description: 'All Categories',
        badge: toNepaliDigits(videos.length),
      },
      ...activeCategories.map((cat) => ({
        value: cat.slug,
        label: cat.nepaliName,
        description: cat.englishName,
        keywords: `${cat.nepaliName} ${cat.englishName} ${cat.slug}`,
        badge: toNepaliDigits(categoryCounts.get(cat.slug) ?? 0),
      })),
    ],
    [activeCategories, categoryCounts, videos.length]
  );

  const filteredVideos = useMemo(() => {
    let list =
      selectedCategory === 'all'
        ? videos
        : videos.filter((v) => v.category === selectedCategory);
    if (sortBy === 'popular') {
      list = [...list].sort((a, b) => (b.views || 0) - (a.views || 0));
    }
    return list;
  }, [selectedCategory, sortBy, videos]);

  const hasFilters = selectedCategory !== 'all' || sortBy !== 'latest';

  return (
    <div className="bg-white">
      <section className="border-b border-[#E5E5E5] bg-[#061B38] text-white">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-11">
          <nav aria-label="ब्रेडक्रम्ब" className="mb-3 flex items-center gap-2 text-xs text-neutral-400">
            <Link to="/" className="hover:text-white">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-white">भिडियो</span>
          </nav>

          <div className="flex items-baseline gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              भिडियो समाचार
            </h1>
            <span className="font-[family-name:var(--font-english)] text-sm font-semibold tracking-wider text-[#F4750E]">
              Videos
            </span>
          </div>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-neutral-300 leading-relaxed">
            स्थलगत प्रतिवेदन, सार्वजनिक संवाद र सान्दर्भिक दृश्य समाचारहरूको संकलन।
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
        {/* Filter & Sort Toolbar */}
        {!isLoading && !isError && videos.length > 0 && (
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E5E5] pb-4">
            <p className="text-sm text-[#555555] tabular-nums">
              कुल{' '}
              <strong className="font-bold text-[#061B38]">
                {toNepaliDigits(filteredVideos.length)}
              </strong>{' '}
              भिडियो रिपोर्ट
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <SearchSelect
                ariaLabel="वर्ग अनुसार भिडियो छान्नुहोस्"
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={categoryOptions}
                searchPlaceholder="वर्ग खोज्नुहोस्..."
                emptyText="कुनै वर्ग फेला परेन"
                clearable
                clearValue="all"
                size="md"
                className="w-full sm:w-52"
              />

              <SearchSelect
                ariaLabel="भिडियो क्रम छान्नुहोस्"
                value={sortBy}
                onChange={(val) => setSortBy(val as VideoSort)}
                options={[
                  { value: 'latest', label: 'नवीनतम पहिले' },
                  { value: 'popular', label: 'सर्वाधिक हेरिएका' },
                ]}
                searchable={false}
                size="md"
                menuAlign="right"
                minMenuWidth={170}
                className="w-full sm:w-44"
              />

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSortBy('latest');
                  }}
                  className="inline-flex h-10 items-center gap-1.5 border border-[#CCCCCC] bg-white px-3 text-xs font-semibold text-[#444444] hover:border-[#061B38] hover:text-[#061B38] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>रिसेट</span>
                </button>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <NewsGridSkeleton count={3} />
        ) : isError ? (
          <ErrorNotice onRetry={refetch} />
        ) : filteredVideos.length === 0 ? (
          <div className="space-y-4">
            <EmptyNotice
              title={
                selectedCategory !== 'all'
                  ? 'यो वर्गमा हाल भिडियो समाचार उपलब्ध छैनन्।'
                  : 'हाल भिडियो समाचार उपलब्ध छैनन्।'
              }
              description={
                selectedCategory !== 'all'
                  ? 'कृपया अर्को वर्ग छान्नुहोस् वा सबै भिडियो हेर्नुहोस्।'
                  : 'नयाँ भिडियो रिपोर्ट प्रकाशित भएपछि यहाँ उपलब्ध हुनेछन्।'
              }
            />
            {selectedCategory !== 'all' && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="min-h-[40px] border border-[#061B38] bg-white px-5 text-xs font-semibold text-[#061B38] hover:bg-[#061B38] hover:text-white transition-colors cursor-pointer"
                >
                  सबै भिडियो हेर्नुहोस्
                </button>
              </div>
            )}
          </div>
        ) : (
          <ContentReveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredVideos.map((video) => (
              <NewsCard key={video.id} article={video} variant="video" />
            ))}
          </ContentReveal>
        )}
      </div>
    </div>
  );
}
