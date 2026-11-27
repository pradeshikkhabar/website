/**
 * Supports built-in default slugs as well as user-created dynamic categories.
 */
export type CategorySlug = string;

export type ArticleStatus = 'published' | 'draft' | 'unpublished';

export interface CategoryConfig {
  slug: CategorySlug;
  nepaliName: string;
  englishName: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  isActive?: boolean;
}

export interface NewsArticle {
  id: string;
  title: string;
  englishTitle?: string;
  slug: string;
  summary: string;
  content: string[];
  contentHtml?: string;
  category: CategorySlug;
  featuredImage: string;
  imageCaption: string;
  author: string;
  authorId?: string;
  publishedAt: string;
  updatedAt: string;
  isFeatured: boolean;
  isBreaking: boolean;
  isPublished: boolean;
  status?: ArticleStatus;
  isVideo: boolean;
  videoUrl: string;
  videoDuration?: string;
  tags: string[];
  views: number;
  seoTitle: string;
  seoDescription: string;
  ogImage?: string;
  ogImageAlt?: string;
  isDemoContent?: boolean;
}

export interface PaginatedNewsResponse {
  items: NewsArticle[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  isDemoMode: boolean;
}

export interface ArticleDetailResponse {
  article: NewsArticle;
  related: NewsArticle[];
  previous: Pick<NewsArticle, 'id' | 'title' | 'slug' | 'category'> | null;
  next: Pick<NewsArticle, 'id' | 'title' | 'slug' | 'category'> | null;
  isDemoMode: boolean;
}

export interface CategoryNewsQueryArgs {
  type: CategorySlug;
  page?: number;
  limit?: number;
}

export interface SearchNewsQueryArgs {
  q: string;
  category?: CategorySlug | 'all';
  page?: number;
  limit?: number;
}

export interface PaginationArgs {
  page?: number;
  limit?: number;
}
