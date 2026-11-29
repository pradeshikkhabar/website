import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGetBreakingNewsQuery } from '../../services/newsApi';
import { BreakingTickerSkeleton } from '../common/StateFeedback';

export function BreakingNewsTicker() {
  const { data, isLoading } = useGetBreakingNewsQuery();
  const breakingItems = data?.items ?? [];
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  if (isLoading) {
    return <BreakingTickerSkeleton />;
  }

  // Strictly render only when at least one article is marked as breaking
  if (breakingItems.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % breakingItems.length;
  const activeArticle = breakingItems[safeIndex];

  const handlePrev = () => {
    setIsPaused(true);
    setActiveIndex(
      (prev) => (prev - 1 + breakingItems.length) % breakingItems.length
    );
  };

  const handleNext = () => {
    setIsPaused(true);
    setActiveIndex((prev) => (prev + 1) % breakingItems.length);
  };

  const repeatedItems = [...breakingItems, ...breakingItems];

  return (
    <section
      aria-label="ब्रेकिङ न्युज"
      className="border-b border-[#E5E5E5] bg-[#061B38] text-white"
    >
      <div className="mx-auto flex max-w-[1240px] items-center gap-2.5 sm:gap-3 px-4 sm:px-6 py-1.5 sm:py-2">
        <span className="shrink-0 bg-[#F4750E] px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold tracking-wide text-white whitespace-nowrap">
          ब्रेकिङ
        </span>

        {/* Smooth marquee on active play, or focused headline when paused/stepped */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          {isPaused ? (
            <Link
              to={`/news/${activeArticle.slug}`}
              className="block truncate text-xs sm:text-sm font-medium text-neutral-100 hover:text-white hover:underline"
            >
              {activeArticle.title}
            </Link>
          ) : (
            <div className="pk-ticker-track items-center gap-7 sm:gap-8">
              {repeatedItems.map((article, idx) => (
                <div
                  key={`${article.id}-${idx}`}
                  className="inline-flex items-center gap-7 sm:gap-8 shrink-0"
                >
                  <Link
                    to={`/news/${article.slug}`}
                    className="text-xs sm:text-sm font-medium text-neutral-100 hover:text-white hover:underline whitespace-nowrap"
                  >
                    {article.title}
                  </Link>
                  <span className="text-neutral-500" aria-hidden="true">
                    •
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="अघिल्लो ब्रेकिङ समाचार"
            className="inline-flex h-8 w-8 items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? 'स्क्रोल सुरु गर्नुहोस्' : 'स्क्रोल रोक्नुहोस्'}
            className="inline-flex h-8 w-8 items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            {isPaused ? (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="अर्को ब्रेकिङ समाचार"
            className="inline-flex h-8 w-8 items-center justify-center text-neutral-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
