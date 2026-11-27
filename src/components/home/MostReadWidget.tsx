import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORY_MAP } from '../../config/categories';
import {
  useGetLatestNewsQuery,
  useGetMostReadNewsQuery,
} from '../../services/newsApi';
import { useAppSelector } from '../../store/hooks';
import {
  formatNepaliRelativeTime,
  toNepaliDigits,
} from '../../utils/nepaliDate';
import { ErrorNotice } from '../common/StateFeedback';

type SidebarTab = 'most-read' | 'trending';

export function MostReadWidget({ limit = 5 }: { limit?: number }) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('most-read');
  const { data, isLoading, isError, refetch } = useGetMostReadNewsQuery(limit);
  const { data: latestData } = useGetLatestNewsQuery({ page: 1, limit: 16 });
  const categories = useAppSelector((state) => state.cms.categories);

  const mostReadItems = data?.items ?? [];

  // Trending combines recency with breaking/featured editorial priority & views
  const trendingItems = useMemo(() => {
    const pool = latestData?.items ?? mostReadItems;
    return [...pool]
      .sort((a, b) => {
        const scoreA =
          (a.isBreaking ? 5000 : 0) +
          (a.isFeatured ? 2000 : 0) +
          (a.views || 0);
        const scoreB =
          (b.isBreaking ? 5000 : 0) +
          (b.isFeatured ? 2000 : 0) +
          (b.views || 0);
        return scoreB - scoreA;
      })
      .slice(0, limit);
  }, [latestData?.items, mostReadItems, limit]);

  // Extract top trending topics from published articles for instant topic discovery
  const trendingTopics = useMemo(() => {
    const counts = new Map<string, number>();
    const pool = latestData?.items ?? mostReadItems;
    for (const article of pool) {
      for (const tag of article.tags) {
        const trimmed = tag.trim();
        if (trimmed) {
          counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
        }
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag]) => tag);
  }, [latestData?.items, mostReadItems]);

  const items = activeTab === 'most-read' ? mostReadItems : trendingItems;

  const getCategoryLabel = (slug: string) =>
    categories.find((c) => c.slug === slug)?.nepaliName ??
    CATEGORY_MAP[slug]?.nepaliName ??
    slug;

  return (
    <aside
      aria-label="सर्वाधिक पढिएका तथा चर्चित समाचार"
      className="bg-[#F5F6F7] border border-[#E5E5E5] p-5"
    >
      {/* Editorial Tabbed Header */}
      <div className="mb-4 border-t-2 border-t-[#C62828] border-b border-b-[#E5E5E5] pt-2.5 pb-2.5">
        <div
          role="tablist"
          aria-label="लोकप्रिय समाचार छनोट"
          className="flex items-center gap-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'most-read'}
            onClick={() => setActiveTab('most-read')}
            className={`text-base font-bold transition-colors whitespace-nowrap pb-0.5 border-b-2 ${
              activeTab === 'most-read'
                ? 'border-[#C62828] text-[#202124]'
                : 'border-transparent text-[#777777] hover:text-[#202124]'
            }`}
          >
            सर्वाधिक पढिएका
          </button>
          <span className="text-[#CCCCCC]" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'trending'}
            onClick={() => setActiveTab('trending')}
            className={`text-base font-bold transition-colors whitespace-nowrap pb-0.5 border-b-2 ${
              activeTab === 'trending'
                ? 'border-[#C62828] text-[#202124]'
                : 'border-transparent text-[#777777] hover:text-[#202124]'
            }`}
          >
            चर्चित समाचार
          </button>
        </div>
        <p className="mt-1 font-[family-name:var(--font-english)] text-[11px] font-medium tracking-wider text-[#777777]">
          {activeTab === 'most-read' ? 'Most Read' : 'Trending Now'}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: limit }).map((_, idx) => (
            <div
              key={idx}
              className="flex gap-3 pb-3 border-b border-[#E5E5E5] last:border-b-0"
            >
              <div className="h-7 w-7 bg-[#E5E5E5] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-full bg-[#E5E5E5]" />
                <div className="h-3 w-24 bg-[#E5E5E5]" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorNotice
          message="सर्वाधिक पढिएका समाचार लोड हुन सकेन।"
          onRetry={refetch}
        />
      ) : (
        <ol className="divide-y divide-[#E5E5E5]">
          {items.map((article, index) => (
            <li key={article.id} className="group py-3.5 first:pt-1 last:pb-0">
              <div className="flex items-start gap-3.5">
                <span className="font-bold text-2xl leading-none text-[#C62828]/85 tabular-nums w-7 shrink-0 pt-0.5">
                  {toNepaliDigits(String(index + 1).padStart(2, '0'))}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-semibold text-[#202124] leading-[1.48]">
                    <Link
                      to={`/news/${article.slug}`}
                      className="transition-colors duration-150 hover:text-[#C62828]"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[#777777]">
                    <span className="font-medium text-[#555555]">
                      {getCategoryLabel(article.category)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={article.publishedAt} className="tabular-nums">
                      {formatNepaliRelativeTime(article.publishedAt)}
                    </time>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {/* Trending Topics Inline Index (Unboxed Typography) */}
      {trendingTopics.length > 0 && (
        <div className="mt-5 border-t border-[#E5E5E5] pt-4">
          <p className="text-xs font-bold text-[#202124] mb-2">चर्चित विषयहरू</p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
            {trendingTopics.map((topic, idx) => (
              <span key={topic} className="inline-flex items-center gap-2.5">
                <Link
                  to={`/search?q=${encodeURIComponent(topic)}`}
                  className="font-medium text-[#555555] hover:text-[#C62828] hover:underline"
                >
                  #{topic}
                </Link>
                {idx < trendingTopics.length - 1 && (
                  <span className="text-[#CCCCCC]" aria-hidden="true">
                    /
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
