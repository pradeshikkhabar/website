import { useMemo, useState } from 'react';
import { BRAND } from '../config/brand';
import {
  useGetFeaturedNewsQuery,
  useGetLatestNewsQuery,
  useGetVideoNewsQuery,
} from '../services/newsApi';
import { useAppSelector } from '../store/hooks';
import {
  buildAbsoluteRouteUrl,
  buildOrganizationSchema,
  getSiteBaseUrl,
  useDocumentSeo,
} from '../utils/seo';
import { NewsCard } from '../components/common/NewsCard';
import { SectionHeader } from '../components/common/SectionHeader';
import {
  EmptyNotice,
  ErrorNotice,
  HeroSkeleton,
  NewsGridSkeleton,
} from '../components/common/StateFeedback';
import { CategorySectionBlock } from '../components/home/CategorySectionBlock';
import { MostReadWidget } from '../components/home/MostReadWidget';
import { ContentReveal } from '../components/motion/ContentReveal';

const INITIAL_LATEST_LIMIT = 12;
const LOAD_MORE_STEP = 6;
const STANDARD_HOME_SLUGS = new Set([
  'province',
  'politics',
  'economy',
  'national',
  'society',
  'international',
  'sports',
  'entertainment',
]);

export function HomePage() {
  const [latestLimit, setLatestLimit] = useState(INITIAL_LATEST_LIMIT);
  const categories = useAppSelector((state) => state.cms.categories);
  const settings = useAppSelector((state) => state.cms.settings);

  const featuredQuery = useGetFeaturedNewsQuery();
  const latestQuery = useGetLatestNewsQuery({ page: 1, limit: latestLimit });
  const videoQuery = useGetVideoNewsQuery({ page: 1, limit: 3 });

  const visibleSet = useMemo(() => {
    const activeSlugs = new Set(
      categories.filter((c) => c.isActive).map((c) => c.slug)
    );
    return new Set(
      settings.homepage.visibleCategorySlugs.filter((slug) => activeSlugs.has(slug))
    );
  }, [categories, settings.homepage.visibleCategorySlugs]);

  const customVisibleCategories = useMemo(
    () =>
      categories.filter(
        (c) =>
          c.isActive &&
          !STANDARD_HOME_SLUGS.has(c.slug) &&
          visibleSet.has(c.slug)
      ),
    [categories, visibleSet]
  );

  const featuredItems = featuredQuery.data?.items ?? [];
  const leadArticle = featuredItems[0];
  const secondaryFeatured = featuredItems.slice(1, 4);
  const featuredIds = useMemo(
    () => featuredItems.slice(0, 4).map((item) => item.id),
    [featuredItems]
  );

  const allNonFeaturedLatest = useMemo(
    () =>
      (latestQuery.data?.items ?? []).filter(
        (item) => !featuredIds.includes(item.id)
      ),
    [latestQuery.data?.items, featuredIds]
  );

  const seoStructuredData = useMemo(() => {
    const siteUrl = getSiteBaseUrl();
    const orgSchema = buildOrganizationSchema({
      email: settings.general.contactEmail || BRAND.email,
      location: settings.general.location || BRAND.location,
      sameAs: [
        settings.social.facebook,
        settings.social.instagram,
        settings.social.youtube,
        settings.social.twitter,
      ],
    });
    const websiteSchema: Record<string, unknown> = {
      '@type': 'WebSite',
      ...(siteUrl ? { '@id': `${siteUrl}/#website`, url: `${siteUrl}/` } : {}),
      name: `${settings.general.nepaliBrandName || BRAND.nepaliName} | ${settings.general.siteName || BRAND.englishName}`,
      description: settings.seo.defaultSeoDescription || BRAND.positioning,
      inLanguage: ['ne', 'en'],
      publisher: siteUrl ? { '@id': `${siteUrl}/#organization` } : orgSchema,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${buildAbsoluteRouteUrl('/search')}?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    };

    const topStories = [...featuredItems, ...allNonFeaturedLatest].slice(0, 10);
    const graph: Record<string, unknown>[] = [orgSchema, websiteSchema];
    if (topStories.length > 0) {
      graph.push({
        '@type': 'ItemList',
        name: 'प्रमुख तथा ताजा समाचार',
        itemListElement: topStories.map((story, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: buildAbsoluteRouteUrl(`/news/${story.slug}`),
          name: story.title,
        })),
      });
    }
    return graph;
  }, [settings, featuredItems, allNonFeaturedLatest]);

  useDocumentSeo({
    title:
      settings.seo.defaultSeoTitle ||
      `${BRAND.nepaliName} | ${BRAND.englishName} – नेपाली डिजिटल समाचार`,
    description:
      settings.seo.defaultSeoDescription ||
      'प्रदेशिक खबर (Pradeshik Khabar) — वीरगञ्ज, पर्साबाट प्रकाशित सत्य, तथ्य र निष्पक्ष नेपाली डिजिटल समाचार पोर्टल। राजनीति, समाज, अर्थतन्त्र र प्रदेश समाचार पढ्नुहोस्।',
    image: settings.seo.socialSharingImage || leadArticle?.featuredImage,
    imageAlt: `${BRAND.nepaliName} (${BRAND.englishName}) — ${BRAND.tagline}`,
    keywords: [
      BRAND.nepaliName,
      BRAND.englishName,
      'नेपाली समाचार',
      'Nepali News',
      'Birgunj News',
      'Madhesh Pradesh',
      ...categories.filter((c) => c.isActive).map((c) => c.nepaliName),
    ],
    structuredData: seoStructuredData,
  });

  // Balanced 3-column headline highlight band right beneath the Lead Hero
  const subLeadStrip = allNonFeaturedLatest.slice(0, 3);
  const latestFeedItems = allNonFeaturedLatest.slice(3);
  const hasMoreLatest = Boolean(latestQuery.data?.hasMore);

  const videoItems = videoQuery.data?.items ?? [];

  const showPolitics = visibleSet.has('politics');
  const showEconomy = visibleSet.has('economy');
  const showNational = visibleSet.has('national');
  const showSociety = visibleSet.has('society');
  const showSports = visibleSet.has('sports');
  const showEntertainment = visibleSet.has('entertainment');

  return (
    <div className="bg-white">
      {/* Section 1: Featured News Hero + Sub-Lead Headlines Strip */}
      <section
        aria-label="प्रमुख समाचार"
        className="mx-auto max-w-[1240px] px-4 sm:px-6 pt-5 sm:pt-7 pb-8 sm:pb-10 border-b border-[#E5E5E5]"
      >
        {featuredQuery.isLoading ? (
          <HeroSkeleton />
        ) : featuredQuery.isError ? (
          <ErrorNotice onRetry={featuredQuery.refetch} />
        ) : leadArticle ? (
          <ContentReveal className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
              {/* Dominant Lead Story */}
              <div className="lg:col-span-7">
                <NewsCard
                  article={leadArticle}
                  variant="lead"
                  priority
                  showAuthor
                />
              </div>

              {/* Secondary Featured Stories */}
              <div className="lg:col-span-5 lg:border-l lg:border-[#E5E5E5] lg:pl-8">
                <div className="mb-3.5 flex items-baseline justify-between border-b border-[#E5E5E5] pb-2">
                  <h2 className="text-base font-bold text-[#061B38]">
                    मुख्य समाचार
                  </h2>
                  <span className="font-[family-name:var(--font-english)] text-[11px] font-medium tracking-wider text-[#777777]">
                    Featured
                  </span>
                </div>
                <div>
                  {secondaryFeatured.map((article) => (
                    <NewsCard
                      key={article.id}
                      article={article}
                      variant="secondary"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Balanced 3-Column Secondary Headlines Strip (Broadsheet Above-The-Fold Density) */}
            {subLeadStrip.length > 0 && (
              <div className="border-t border-[#E5E5E5] pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x sm:divide-[#E5E5E5]">
                {subLeadStrip.map((article, idx) => (
                  <div
                    key={article.id}
                    className={idx > 0 ? 'sm:pl-6 border-t sm:border-t-0 border-[#E5E5E5] pt-5 sm:pt-0' : ''}
                  >
                    <NewsCard
                      article={article}
                      variant="grid"
                      showSummary={false}
                    />
                  </div>
                ))}
              </div>
            )}
          </ContentReveal>
        ) : (
          <EmptyNotice title="प्रमुख समाचार उपलब्ध छैनन्।" />
        )}
      </section>

      {/* Section 2: Latest News Feed + Most Read & Trending Sidebar */}
      <section
        aria-label="ताजा समाचार र सर्वाधिक पढिएका"
        className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-10 items-start">
          {/* Main 70% Feed: Latest News */}
          <div className="lg:col-span-8">
            <SectionHeader
              title="ताजा समाचार"
              englishLabel="Latest News"
            />

            {latestQuery.isLoading ? (
              <NewsGridSkeleton count={4} />
            ) : latestQuery.isError ? (
              <ErrorNotice onRetry={latestQuery.refetch} />
            ) : latestFeedItems.length === 0 ? (
              <EmptyNotice title="ताजा समाचार उपलब्ध छैनन्।" />
            ) : (
              <ContentReveal>
                {latestFeedItems.map((article) => (
                  <NewsCard
                    key={article.id}
                    article={article}
                    variant="horizontal"
                    showAuthor
                  />
                ))}

                {hasMoreLatest && (
                  <div className="mt-7 flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setLatestLimit((prev) => prev + LOAD_MORE_STEP)
                      }
                      disabled={latestQuery.isFetching}
                      className="inline-flex min-h-[44px] items-center justify-center border border-[#061B38] bg-white px-7 py-2.5 text-sm font-semibold text-[#061B38] transition-colors hover:border-[#F4750E] hover:bg-[#F4750E] hover:text-white disabled:opacity-50"
                    >
                      {latestQuery.isFetching
                        ? 'लोड हुँदैछ...'
                        : 'थप समाचार हेर्नुहोस्'}
                    </button>
                  </div>
                )}
              </ContentReveal>
            )}
          </div>

          {/* 30% Margin Sidebar: Tabbed Most Read + Trending */}
          <div className="lg:col-span-4 lg:sticky lg:top-16 space-y-6">
            <MostReadWidget limit={5} />
          </div>
        </div>
      </section>

      {/* Section 3: Province News (Editorial 7/5 Feature Band — Core Regional Identity) */}
      {visibleSet.has('province') && (
        <div className="border-t border-[#E5E5E5] bg-[#F5F6F7]/70">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
            <CategorySectionBlock
              slug="province"
              layout="feature"
              excludeIds={featuredIds}
            />
          </div>
        </div>
      )}

      {/* Section 4: Politics & Economy (Paired 2-Column Broadsheet Desks) */}
      {(showPolitics || showEconomy) && (
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
          <div
            className={`grid grid-cols-1 ${
              showPolitics && showEconomy ? 'lg:grid-cols-2' : ''
            } gap-10 lg:gap-12`}
          >
            {showPolitics && (
              <CategorySectionBlock
                slug="politics"
                layout={showEconomy ? 'column' : 'wide'}
                excludeIds={featuredIds}
              />
            )}
            {showEconomy && (
              <CategorySectionBlock
                slug="economy"
                layout={showPolitics ? 'column' : 'wide'}
                excludeIds={featuredIds}
              />
            )}
          </div>
        </div>
      )}

      {/* Section 5: National & Society (Paired 2-Column Broadsheet Desks) */}
      {(showNational || showSociety) && (
        <div className="border-t border-[#E5E5E5] bg-white">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
            <div
              className={`grid grid-cols-1 ${
                showNational && showSociety ? 'lg:grid-cols-2' : ''
              } gap-10 lg:gap-12`}
            >
              {showNational && (
                <CategorySectionBlock
                  slug="national"
                  layout={showSociety ? 'column' : 'wide'}
                  excludeIds={featuredIds}
                />
              )}
              {showSociety && (
                <CategorySectionBlock
                  slug="society"
                  layout={showNational ? 'column' : 'wide'}
                  excludeIds={featuredIds}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Section 6: Video News Band (Rendered only when video content exists) */}
      {videoItems.length > 0 && (
        <section
          aria-label="भिडियो समाचार"
          className="bg-[#061B38] text-white"
        >
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-11 sm:py-12">
            <SectionHeader
              title="भिडियो समाचार"
              englishLabel="Video Reports"
              href="/videos"
              linkLabel="सबै भिडियो"
              dark
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {videoItems.map((video) => (
                <NewsCard
                  key={video.id}
                  article={video}
                  variant="video"
                  dark
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 7: International (Wide 3-Column Editorial Band) */}
      {visibleSet.has('international') && (
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
          <CategorySectionBlock slug="international" layout="wide" />
        </div>
      )}

      {/* Section 8: Sports & Entertainment (Paired 2-Column Broadsheet Desks) */}
      {(showSports || showEntertainment) && (
        <div className="border-t border-[#E5E5E5] bg-[#F5F6F7]/50">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
            <div
              className={`grid grid-cols-1 ${
                showSports && showEntertainment ? 'lg:grid-cols-2' : ''
              } gap-10 lg:gap-12`}
            >
              {showSports && (
                <CategorySectionBlock
                  slug="sports"
                  layout={showEntertainment ? 'column' : 'wide'}
                />
              )}
              {showEntertainment && (
                <CategorySectionBlock
                  slug="entertainment"
                  layout={showSports ? 'column' : 'wide'}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Additional Custom Categories Created in Admin Dashboard */}
      {customVisibleCategories.map((cat) => (
        <div key={cat.id} className="border-t border-[#E5E5E5] bg-white">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
            <CategorySectionBlock slug={cat.slug} layout="wide" />
          </div>
        </div>
      ))}
    </div>
  );
}
