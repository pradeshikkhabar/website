import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_CACHE_SECONDS } from "../config/constants";
import type {
  ArticleDetailResponse,
  CategoryNewsQueryArgs,
  NewsArticle,
  PaginatedNewsResponse,
  PaginationArgs,
  SearchNewsQueryArgs,
} from "../types/news";
import { API_BASE_URL } from "./apiClient";

export const newsApi = createApi({
  reducerPath: "newsApi",
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL,
    credentials: "include",
    cache: "no-store",
    prepareHeaders: (headers) => {
      headers.set("Accept", "application/json");
      return headers;
    },
  }),
  tagTypes: ["News", "Category", "Article", "Videos"],
  keepUnusedDataFor: API_CACHE_SECONDS,
  endpoints: (builder) => ({
    getLatestNews: builder.query<PaginatedNewsResponse, PaginationArgs | void>({
      query: (args) => {
        const page = args?.page ?? 1;
        const limit = args?.limit ?? 10;
        return `/api/news/latest?page=${page}&limit=${limit}`;
      },
      providesTags: ["News"],
    }),

    getFeaturedNews: builder.query<PaginatedNewsResponse, void>({
      query: () => "/api/news/featured",
      providesTags: ["News"],
    }),

    getBreakingNews: builder.query<PaginatedNewsResponse, void>({
      query: () => "/api/news/breaking",
      providesTags: ["News"],
    }),

    getMostReadNews: builder.query<PaginatedNewsResponse, number | void>({
      query: (limit = 5) => `/api/news/most-read?limit=${limit}`,
      providesTags: ["News"],
    }),

    getCategoryNews: builder.query<
      PaginatedNewsResponse,
      CategoryNewsQueryArgs
    >({
      query: ({ type, page = 1, limit = 12 }) =>
        `/api/news/category/${encodeURIComponent(type)}?page=${page}&limit=${limit}`,
      providesTags: (_result, _error, arg) => [
        { type: "Category", id: arg.type },
      ],
    }),

    getArticleBySlug: builder.query<ArticleDetailResponse, string>({
      query: (slug) => `/api/news/article/${encodeURIComponent(slug)}`,
      providesTags: (_result, _error, slug) => [{ type: "Article", id: slug }],
    }),

    searchNews: builder.query<PaginatedNewsResponse, SearchNewsQueryArgs>({
      query: ({ q, category = "all", page = 1, limit = 12 }) => {
        const params = new URLSearchParams({
          q,
          category,
          page: String(page),
          limit: String(limit),
        });
        return `/api/news/search?${params.toString()}`;
      },
      providesTags: ["News"],
    }),

    getVideoNews: builder.query<PaginatedNewsResponse, PaginationArgs | void>({
      query: (args) => {
        const page = args?.page ?? 1;
        const limit = args?.limit ?? 12;
        return `/api/news/videos?page=${page}&limit=${limit}`;
      },
      providesTags: ["Videos"],
    }),

    getVideoBySlug: builder.query<
      { video: NewsArticle; related: NewsArticle[] },
      string
    >({
      query: (slug) => `/api/news/video/${encodeURIComponent(slug)}`,
      providesTags: (_result, _error, slug) => [{ type: "Videos", id: slug }],
    }),

    recordArticleView: builder.mutation<{ views: number }, string>({
      query: (slug) => ({
        url: `/api/news/article/${encodeURIComponent(slug)}/view`,
        method: "POST",
      }),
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
  useGetVideoBySlugQuery,
  useRecordArticleViewMutation,
} = newsApi;
