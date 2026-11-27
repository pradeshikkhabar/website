import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { resolveDemoNewsRequest } from '../data/demoApiService';
import type {
  ArticleDetailResponse,
  CategoryNewsQueryArgs,
  PaginatedNewsResponse,
  PaginationArgs,
  SearchNewsQueryArgs,
} from '../types/news';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim();

/**
 * Demonstration Data Mode is explicitly active whenever no external backend
 * API base URL is configured, or when VITE_USE_DEMO_DATA is set to "true".
 */
export const IS_DEMO_DATA_MODE =
  !API_BASE_URL || import.meta.env.VITE_USE_DEMO_DATA === 'true';

const rawFetchBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json');
    return headers;
  },
});

const baseQueryWithDemoMode: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  if (IS_DEMO_DATA_MODE) {
    const url = typeof args === 'string' ? args : args.url;
    const demoResult = await resolveDemoNewsRequest(url);
    if (demoResult.error) {
      return {
        error: {
          status: demoResult.error.status,
          data: demoResult.error.data,
        },
      };
    }
    return { data: demoResult.data };
  }

  return rawFetchBaseQuery(args, api, extraOptions);
};

export const newsApi = createApi({
  reducerPath: 'newsApi',
  baseQuery: baseQueryWithDemoMode,
  tagTypes: ['News', 'Category', 'Article', 'Videos'],
  keepUnusedDataFor: 300,
  endpoints: (builder) => ({
    getLatestNews: builder.query<PaginatedNewsResponse, PaginationArgs | void>({
      query: (args) => {
        const page = args?.page ?? 1;
        const limit = args?.limit ?? 10;
        return `/api/news/latest?page=${page}&limit=${limit}`;
      },
      providesTags: ['News'],
    }),

    getFeaturedNews: builder.query<PaginatedNewsResponse, void>({
      query: () => '/api/news/featured',
      providesTags: ['News'],
    }),

    getBreakingNews: builder.query<PaginatedNewsResponse, void>({
      query: () => '/api/news/breaking',
      providesTags: ['News'],
    }),

    getMostReadNews: builder.query<PaginatedNewsResponse, number | void>({
      query: (limit = 5) => `/api/news/most-read?limit=${limit}`,
      providesTags: ['News'],
    }),

    getCategoryNews: builder.query<PaginatedNewsResponse, CategoryNewsQueryArgs>({
      query: ({ type, page = 1, limit = 12 }) =>
        `/api/news/category/${encodeURIComponent(type)}?page=${page}&limit=${limit}`,
      providesTags: (_result, _error, arg) => [{ type: 'Category', id: arg.type }],
    }),

    getArticleBySlug: builder.query<ArticleDetailResponse, string>({
      query: (slug) => `/api/news/article/${encodeURIComponent(slug)}`,
      providesTags: (_result, _error, slug) => [{ type: 'Article', id: slug }],
    }),

    searchNews: builder.query<PaginatedNewsResponse, SearchNewsQueryArgs>({
      query: ({ q, category = 'all', page = 1, limit = 12 }) => {
        const params = new URLSearchParams({
          q,
          category,
          page: String(page),
          limit: String(limit),
        });
        return `/api/news/search?${params.toString()}`;
      },
      providesTags: ['News'],
    }),

    getVideoNews: builder.query<PaginatedNewsResponse, PaginationArgs | void>({
      query: (args) => {
        const page = args?.page ?? 1;
        const limit = args?.limit ?? 12;
        return `/api/news/videos?page=${page}&limit=${limit}`;
      },
      providesTags: ['Videos'],
    }),
  }),
});

export const {
  useGetLatestNewsQuery,
  useGetFeaturedNewsQuery,
  useGetBreakingNewsQuery,
  useGetMostReadNewsQuery,
  useGetCategoryNewsQuery,
  useGetArticleBySlugQuery,
  useSearchNewsQuery,
  useGetVideoNewsQuery,
} = newsApi;
