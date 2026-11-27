import { localStorageService } from '../services/localStorageService';
import type { VideoRecord } from '../types/cms';
import type {
  ArticleDetailResponse,
  CategorySlug,
  NewsArticle,
  PaginatedNewsResponse,
} from '../types/news';

/**
 * Local Data Router
 * -------------------------------------------------------------------------
 * Serves public portal RTK Query endpoints directly from browser localStorage
 * (shared with the Admin Dashboard) without making network requests.
 */

function getPublishedArticlesSorted(): NewsArticle[] {
  const activeSlugs = new Set(
    localStorageService
      .getCategories()
      .filter((c) => c.isActive)
      .map((c) => c.slug)
  );

  return localStorageService
    .getArticles()
    .filter((article) => article.isPublished && activeSlugs.has(article.category))
    .sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
}

function videoRecordToArticle(video: VideoRecord): NewsArticle {
  return {
    id: video.id,
    title: video.title,
    slug: video.slug,
    summary: video.description,
    content: video.description ? [video.description] : [],
    category: video.category,
    featuredImage: video.thumbnail,
    imageCaption: video.title,
    author: 'प्रदेशिक खबर भिडियो डेस्क',
    publishedAt: video.publishedAt,
    updatedAt: video.updatedAt,
    isFeatured: false,
    isBreaking: false,
    isPublished: video.isPublished,
    status: video.isPublished ? 'published' : 'unpublished',
    isVideo: true,
    videoUrl: video.videoUrl,
    videoDuration: video.duration,
    tags: ['भिडियो'],
    views: 0,
    seoTitle: video.title,
    seoDescription: video.description,
    isDemoContent: false,
  };
}

function getPublishedVideoArticles(): NewsArticle[] {
  const standaloneVideos = localStorageService
    .getVideos()
    .filter((v) => v.isPublished)
    .map(videoRecordToArticle);

  const videoSlugs = new Set(standaloneVideos.map((v) => v.slug));
  const articleVideos = getPublishedArticlesSorted().filter(
    (a) => a.isVideo && !videoSlugs.has(a.slug)
  );

  return [...standaloneVideos, ...articleVideos].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

function paginate(
  list: NewsArticle[],
  pageParam: number,
  limitParam: number
): PaginatedNewsResponse {
  const page = Math.max(1, Number.isFinite(pageParam) ? Math.floor(pageParam) : 1);
  const limit = Math.max(
    1,
    Math.min(50, Number.isFinite(limitParam) ? Math.floor(limitParam) : 12)
  );
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const items = list.slice(start, start + limit);

  return {
    items,
    page,
    limit,
    total,
    totalPages,
    hasMore: page < totalPages,
    isDemoMode: true,
  };
}

interface DemoResponseResult {
  data?: unknown;
  error?: {
    status: number;
    data: { message: string };
  };
}

export async function resolveDemoNewsRequest(url: string): Promise<DemoResponseResult> {
  const [rawPath, rawQuery = ''] = url.split('?');
  const path = rawPath.replace(/\/+$/, '');
  const params = new URLSearchParams(rawQuery);
  const page = Number(params.get('page') ?? '1');
  const limit = Number(params.get('limit') ?? '12');

  const publishedSorted = getPublishedArticlesSorted();

  // GET /api/news/latest?page=1&limit=10
  if (path === '/api/news/latest') {
    return { data: paginate(publishedSorted, page, limit) };
  }

  // GET /api/news/featured
  if (path === '/api/news/featured') {
    const settings = localStorageService.getSettings();
    const configuredIds = settings.homepage.featuredArticleIds;
    const byId = new Map(publishedSorted.map((a) => [a.id, a]));
    const orderedConfigured = configuredIds
      .map((id) => byId.get(id))
      .filter((item): item is NewsArticle => Boolean(item));
    const additionalFeatured = publishedSorted.filter(
      (a) => a.isFeatured && !configuredIds.includes(a.id)
    );
    const featured =
      orderedConfigured.length > 0 || additionalFeatured.length > 0
        ? [...orderedConfigured, ...additionalFeatured]
        : publishedSorted.slice(0, 4);
    return { data: paginate(featured, 1, 10) };
  }

  // GET /api/news/breaking
  if (path === '/api/news/breaking') {
    const settings = localStorageService.getSettings();
    if (!settings.homepage.showBreakingNews) {
      return { data: paginate([], 1, 10) };
    }
    const breaking = publishedSorted.filter((a) => a.isBreaking);
    return { data: paginate(breaking, 1, 10) };
  }

  // GET /api/news/most-read?limit=5
  if (path === '/api/news/most-read') {
    const mostReadLimit = Number(params.get('limit') ?? '5');
    const mostRead = [...publishedSorted]
      .sort((a, b) => b.views - a.views)
      .slice(0, Math.max(1, mostReadLimit));
    return { data: paginate(mostRead, 1, mostReadLimit) };
  }

  // GET /api/news/videos?page=1&limit=12
  if (path === '/api/news/videos') {
    const videos = getPublishedVideoArticles();
    return { data: paginate(videos, page, limit) };
  }

  // GET /api/news/search?q=...&category=...&page=1&limit=12
  if (path === '/api/news/search') {
    const query = (params.get('q') ?? '').trim().toLowerCase();
    const categoryParam = params.get('category') ?? 'all';
    const categories = localStorageService.getCategories();
    const validSlugs = new Set(categories.filter((c) => c.isActive).map((c) => c.slug));

    let results = publishedSorted;

    if (categoryParam !== 'all' && validSlugs.has(categoryParam)) {
      results = results.filter((article) => article.category === categoryParam);
    }

    if (query) {
      results = results.filter((article) => {
        const haystack = [
          article.title,
          article.englishTitle ?? '',
          article.summary,
          article.author,
          article.category,
          ...article.tags,
          ...article.content,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(query);
      });
    } else {
      results = [];
    }

    return { data: paginate(results, page, limit) };
  }

  // GET /api/news/category/:type?page=1&limit=12
  const categoryMatch = path.match(/^\/api\/news\/category\/([^/]+)$/);
  if (categoryMatch) {
    const type = decodeURIComponent(categoryMatch[1]);
    const matchedCategory = localStorageService
      .getCategories()
      .find((c) => c.slug === type && c.isActive);

    if (!matchedCategory) {
      return {
        error: {
          status: 404,
          data: { message: `Category "${type}" not found.` },
        },
      };
    }

    const categoryArticles = publishedSorted.filter(
      (article) => article.category === (type as CategorySlug)
    );
    return { data: paginate(categoryArticles, page, limit) };
  }

  // GET /api/news/article/:slug
  const articleMatch = path.match(/^\/api\/news\/article\/([^/]+)$/);
  if (articleMatch) {
    const slug = decodeURIComponent(articleMatch[1]);
    const index = publishedSorted.findIndex((a) => a.slug === slug);

    let article: NewsArticle | undefined;
    let prevItem: NewsArticle | null = null;
    let nextItem: NewsArticle | null = null;

    if (index !== -1) {
      article = publishedSorted[index];
      prevItem = index < publishedSorted.length - 1 ? publishedSorted[index + 1] : null;
      nextItem = index > 0 ? publishedSorted[index - 1] : null;
    } else {
      // Fallback: check standalone published videos so video cards always open cleanly
      const videoMatch = localStorageService
        .getVideos()
        .find((v) => v.isPublished && v.slug === slug);
      if (videoMatch) {
        article = videoRecordToArticle(videoMatch);
      }
    }

    if (!article) {
      return {
        error: {
          status: 404,
          data: { message: 'Article not found.' },
        },
      };
    }

    const sameCategoryRelated = publishedSorted.filter(
      (item) => item.category === article.category && item.id !== article.id
    );
    const otherRelated = publishedSorted.filter(
      (item) => item.category !== article.category && item.id !== article.id
    );
    const related = [...sameCategoryRelated, ...otherRelated].slice(0, 4);

    const payload: ArticleDetailResponse = {
      article,
      related,
      previous: prevItem
        ? {
            id: prevItem.id,
            title: prevItem.title,
            slug: prevItem.slug,
            category: prevItem.category,
          }
        : null,
      next: nextItem
        ? {
            id: nextItem.id,
            title: nextItem.title,
            slug: nextItem.slug,
            category: nextItem.category,
          }
        : null,
      isDemoMode: true,
    };

    return { data: payload };
  }

  return {
    error: {
      status: 404,
      data: { message: `Endpoint "${path}" is not available.` },
    },
  };
}
