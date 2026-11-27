import { useGetCategoryNewsQuery } from "../../services/newsApi";
import { useAppSelector } from "../../store/hooks";
import type { CategorySlug } from "../../types/news";
import { NewsCard } from "../common/NewsCard";
import { SectionHeader } from "../common/SectionHeader";
import { ErrorNotice } from "../common/StateFeedback";

interface CategorySectionBlockProps {
  slug: CategorySlug;
  layout?: "wide" | "column" | "feature";
  excludeIds?: string[];
  limit?: number;
}

export function CategorySectionBlock({
  slug,
  layout = "wide",
  excludeIds = [],
  limit,
}: CategorySectionBlockProps) {
  const categories = useAppSelector((state) => state.cms.categories);
  const configuredLimit = useAppSelector(
    (state) => state.cms.settings.homepage.articlesPerSection,
  );
  const category = categories.find((c) => c.slug === slug && c.isActive);
  const effectiveLimit =
    limit ??
    (layout === "feature"
      ? Math.max(4, configuredLimit ?? 4)
      : (configuredLimit ?? 3));

  const { data, isLoading, isError, refetch } = useGetCategoryNewsQuery(
    {
      type: slug,
      page: 1,
      limit: Math.max(6, effectiveLimit + 3),
    },
    { skip: !category },
  );

  if (!category) return null;

  const allItems = data?.items ?? [];
  const filtered = allItems.filter((item) => !excludeIds.includes(item.id));
  const displayItems = (filtered.length >= 2 ? filtered : allItems).slice(
    0,
    effectiveLimit,
  );

  return (
    <section aria-labelledby={`section-${slug}`}>
      <SectionHeader
        id={`section-${slug}`}
        title={category.nepaliName}
        englishLabel={category.englishName}
        href={`/category/${slug}`}
        linkLabel="सबै समाचार"
      />

      {isLoading ? (
        <div
          className={
            layout === "wide"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse"
              : layout === "feature"
                ? "grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse"
                : "space-y-4 animate-pulse"
          }
        >
          {layout === "feature" ? (
            <>
              <div className="lg:col-span-7 space-y-3">
                <div className="aspect-[16/10] w-full bg-[#EAECEF]" />
                <div className="h-6 w-4/5 bg-[#E5E5E5]" />
                <div className="h-4 w-full bg-[#F5F6F7]" />
              </div>
              <div className="lg:col-span-5 space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-full bg-[#E5E5E5]" />
                      <div className="h-3 w-1/2 bg-[#F5F6F7]" />
                    </div>
                    <div className="h-16 w-24 bg-[#EAECEF] shrink-0" />
                  </div>
                ))}
              </div>
            </>
          ) : (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                {(layout === "wide" || i === 0) && (
                  <div className="aspect-[16/10] w-full bg-[#F5F6F7]" />
                )}
                <div className="mt-3 h-4 w-full bg-[#E5E5E5]" />
                <div className="mt-2 h-4 w-3/4 bg-[#E5E5E5]" />
              </div>
            ))
          )}
        </div>
      ) : isError ? (
        <ErrorNotice onRetry={refetch} />
      ) : displayItems.length === 0 ? null : layout === "feature" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <NewsCard
              article={displayItems[0]}
              variant="lead"
              showCategory={false}
              showSummary
            />
          </div>
          {displayItems.length > 1 && (
            <div className="lg:col-span-5 lg:border-l lg:border-[#E5E5E5] lg:pl-7">
              {displayItems.slice(1).map((article) => (
                <NewsCard
                  key={article.id}
                  article={article}
                  variant="secondary"
                  showCategory={false}
                  showSummary={false}
                />
              ))}
            </div>
          )}
        </div>
      ) : layout === "wide" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayItems.map((article) => (
            <NewsCard
              key={article.id}
              article={article}
              variant="grid"
              showCategory={false}
              showSummary
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col">
          <NewsCard
            article={displayItems[0]}
            variant="grid"
            showCategory={false}
            showSummary
          />
          {displayItems.length > 1 && (
            <div className="mt-5 pt-4 border-t border-[#E5E5E5]">
              {displayItems.slice(1).map((article) => (
                <NewsCard
                  key={article.id}
                  article={article}
                  variant="compact"
                  showCategory={false}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
