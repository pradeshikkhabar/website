import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { localStorageService } from '../services/localStorageService';
import type {
  AdminProfileSettings,
  AuthorRecord,
  CategoryRecord,
  MediaMetaRecord,
  PortalBackupBundle,
  VideoRecord,
  WebsiteSettings,
} from '../types/cms';
import type { ArticleStatus, NewsArticle } from '../types/news';

interface CmsState {
  articles: NewsArticle[];
  categories: CategoryRecord[];
  videos: VideoRecord[];
  authors: AuthorRecord[];
  mediaMeta: MediaMetaRecord[];
  settings: WebsiteSettings;
  profile: AdminProfileSettings;
}

function loadInitialCmsState(): CmsState {
  return {
    articles: localStorageService.getArticles(),
    categories: localStorageService.getCategories(),
    videos: localStorageService.getVideos(),
    authors: localStorageService.getAuthors(),
    mediaMeta: localStorageService.getMediaMeta(),
    settings: localStorageService.getSettings(),
    profile: localStorageService.getProfile(),
  };
}

const initialState: CmsState = loadInitialCmsState();

const cmsSlice = createSlice({
  name: 'cms',
  initialState,
  reducers: {
    // ======================== ARTICLES ========================
    createArticle(state, action: PayloadAction<NewsArticle>) {
      state.articles = [action.payload, ...state.articles];
      localStorageService.saveArticles(state.articles);
      if (action.payload.isFeatured) {
        const ids = new Set(state.settings.homepage.featuredArticleIds);
        ids.add(action.payload.id);
        state.settings.homepage.featuredArticleIds = Array.from(ids);
        localStorageService.saveSettings(state.settings);
      }
    },

    updateArticle(state, action: PayloadAction<NewsArticle>) {
      const idx = state.articles.findIndex((a) => a.id === action.payload.id);
      if (idx !== -1) {
        state.articles[idx] = action.payload;
        localStorageService.saveArticles(state.articles);

        const currentFeatured = new Set(state.settings.homepage.featuredArticleIds);
        if (action.payload.isFeatured) {
          currentFeatured.add(action.payload.id);
        } else {
          currentFeatured.delete(action.payload.id);
        }
        state.settings.homepage.featuredArticleIds = Array.from(currentFeatured);
        localStorageService.saveSettings(state.settings);
      }
    },

    deleteArticle(state, action: PayloadAction<string>) {
      state.articles = state.articles.filter((a) => a.id !== action.payload);
      localStorageService.saveArticles(state.articles);
      state.settings.homepage.featuredArticleIds =
        state.settings.homepage.featuredArticleIds.filter((id) => id !== action.payload);
      localStorageService.saveSettings(state.settings);
    },

    setArticleStatus(
      state,
      action: PayloadAction<{ id: string; status: ArticleStatus }>
    ) {
      const target = state.articles.find((a) => a.id === action.payload.id);
      if (target) {
        target.status = action.payload.status;
        target.isPublished = action.payload.status === 'published';
        target.updatedAt = new Date().toISOString();
        localStorageService.saveArticles(state.articles);
      }
    },

    incrementArticleViews(state, action: PayloadAction<string>) {
      const target = state.articles.find((a) => a.slug === action.payload);
      if (target) {
        target.views = (target.views || 0) + 1;
        localStorageService.saveArticles(state.articles);
      }
    },

    updateArticleSeo(
      state,
      action: PayloadAction<{
        id: string;
        seoTitle: string;
        seoDescription: string;
        ogImage?: string;
        ogImageAlt?: string;
      }>
    ) {
      const target = state.articles.find((a) => a.id === action.payload.id);
      if (target) {
        target.seoTitle = action.payload.seoTitle;
        target.seoDescription = action.payload.seoDescription;
        target.ogImage = action.payload.ogImage?.trim() || undefined;
        target.ogImageAlt = action.payload.ogImageAlt?.trim() || undefined;
        target.updatedAt = new Date().toISOString();
        localStorageService.saveArticles(state.articles);
      }
    },

    // ======================== CATEGORIES ========================
    createCategory(state, action: PayloadAction<CategoryRecord>) {
      state.categories = [...state.categories, action.payload];
      localStorageService.saveCategories(state.categories);
      if (
        action.payload.isActive &&
        !state.settings.homepage.visibleCategorySlugs.includes(action.payload.slug)
      ) {
        state.settings.homepage.visibleCategorySlugs.push(action.payload.slug);
        localStorageService.saveSettings(state.settings);
      }
    },

    updateCategory(
      state,
      action: PayloadAction<{ previousSlug: string; category: CategoryRecord }>
    ) {
      const { previousSlug, category } = action.payload;
      const idx = state.categories.findIndex((c) => c.id === category.id);
      if (idx !== -1) {
        state.categories[idx] = category;
        localStorageService.saveCategories(state.categories);

        // If slug changed, cascade safely across articles, videos, and homepage settings
        if (previousSlug !== category.slug) {
          state.articles = state.articles.map((article) =>
            article.category === previousSlug
              ? { ...article, category: category.slug }
              : article
          );
          localStorageService.saveArticles(state.articles);

          state.videos = state.videos.map((video) =>
            video.category === previousSlug
              ? { ...video, category: category.slug }
              : video
          );
          localStorageService.saveVideos(state.videos);

          state.settings.homepage.visibleCategorySlugs =
            state.settings.homepage.visibleCategorySlugs.map((slug) =>
              slug === previousSlug ? category.slug : slug
            );
          localStorageService.saveSettings(state.settings);
        }
      }
    },

    toggleCategoryActive(state, action: PayloadAction<string>) {
      const target = state.categories.find((c) => c.id === action.payload);
      if (target) {
        target.isActive = !target.isActive;
        target.updatedAt = new Date().toISOString();
        localStorageService.saveCategories(state.categories);
      }
    },

    deleteCategory(
      state,
      action: PayloadAction<{ id: string; reassignToSlug?: string }>
    ) {
      const target = state.categories.find((c) => c.id === action.payload.id);
      if (!target) return;

      if (action.payload.reassignToSlug) {
        const nextSlug = action.payload.reassignToSlug;
        state.articles = state.articles.map((a) =>
          a.category === target.slug ? { ...a, category: nextSlug } : a
        );
        localStorageService.saveArticles(state.articles);

        state.videos = state.videos.map((v) =>
          v.category === target.slug ? { ...v, category: nextSlug } : v
        );
        localStorageService.saveVideos(state.videos);
      }

      state.categories = state.categories.filter((c) => c.id !== target.id);
      localStorageService.saveCategories(state.categories);

      state.settings.homepage.visibleCategorySlugs =
        state.settings.homepage.visibleCategorySlugs.filter(
          (slug) => slug !== target.slug
        );
      localStorageService.saveSettings(state.settings);
    },

    // ======================== VIDEOS ========================
    createVideo(state, action: PayloadAction<VideoRecord>) {
      state.videos = [action.payload, ...state.videos];
      localStorageService.saveVideos(state.videos);
    },

    updateVideo(state, action: PayloadAction<VideoRecord>) {
      const idx = state.videos.findIndex((v) => v.id === action.payload.id);
      if (idx !== -1) {
        state.videos[idx] = action.payload;
        localStorageService.saveVideos(state.videos);
      }
    },

    deleteVideo(state, action: PayloadAction<string>) {
      state.videos = state.videos.filter((v) => v.id !== action.payload);
      localStorageService.saveVideos(state.videos);
    },

    toggleVideoPublish(state, action: PayloadAction<string>) {
      const target = state.videos.find((v) => v.id === action.payload);
      if (target) {
        target.isPublished = !target.isPublished;
        target.updatedAt = new Date().toISOString();
        localStorageService.saveVideos(state.videos);
      }
    },

    // ======================== AUTHORS ========================
    createAuthor(state, action: PayloadAction<AuthorRecord>) {
      state.authors = [action.payload, ...state.authors];
      localStorageService.saveAuthors(state.authors);
    },

    updateAuthor(state, action: PayloadAction<AuthorRecord>) {
      const idx = state.authors.findIndex((a) => a.id === action.payload.id);
      if (idx !== -1) {
        const previousName = state.authors[idx].name;
        state.authors[idx] = action.payload;
        localStorageService.saveAuthors(state.authors);

        if (previousName !== action.payload.name) {
          state.articles = state.articles.map((article) =>
            article.authorId === action.payload.id || article.author === previousName
              ? { ...article, author: action.payload.name, authorId: action.payload.id }
              : article
          );
          localStorageService.saveArticles(state.articles);
        }
      }
    },

    deleteAuthor(state, action: PayloadAction<string>) {
      state.authors = state.authors.filter((a) => a.id !== action.payload);
      localStorageService.saveAuthors(state.authors);
    },

    // ======================== MEDIA META ========================
    addMediaMeta(state, action: PayloadAction<MediaMetaRecord>) {
      state.mediaMeta = [action.payload, ...state.mediaMeta];
      localStorageService.saveMediaMeta(state.mediaMeta);
    },

    updateMediaAlt(state, action: PayloadAction<{ id: string; altText: string }>) {
      const target = state.mediaMeta.find((m) => m.id === action.payload.id);
      if (target) {
        target.altText = action.payload.altText;
        localStorageService.saveMediaMeta(state.mediaMeta);
      }
    },

    deleteMediaMeta(state, action: PayloadAction<string>) {
      state.mediaMeta = state.mediaMeta.filter((m) => m.id !== action.payload);
      localStorageService.saveMediaMeta(state.mediaMeta);
    },

    // ======================== SETTINGS & PROFILE ========================
    updateSettings(state, action: PayloadAction<WebsiteSettings>) {
      state.settings = action.payload;
      localStorageService.saveSettings(state.settings);

      // Sync article isFeatured flags with homepage featured selection
      const featuredSet = new Set(action.payload.homepage.featuredArticleIds);
      state.articles = state.articles.map((article) => ({
        ...article,
        isFeatured: featuredSet.has(article.id),
      }));
      localStorageService.saveArticles(state.articles);
    },

    updateProfile(state, action: PayloadAction<AdminProfileSettings>) {
      state.profile = action.payload;
      localStorageService.saveProfile(state.profile);
    },

    // ======================== IMPORT / RESET / SYNC ========================
    importBackupBundle(state, action: PayloadAction<PortalBackupBundle>) {
      localStorageService.applyImportBundle(action.payload);
      state.articles = action.payload.articles;
      state.categories = action.payload.categories;
      state.videos = action.payload.videos;
      state.authors = action.payload.authors;
      state.settings = action.payload.settings;
      state.profile = action.payload.profile;
    },

    resetDemoState(state) {
      const fresh = localStorageService.resetDemoData();
      state.articles = fresh.articles;
      state.categories = fresh.categories;
      state.videos = fresh.videos;
      state.authors = fresh.authors;
      state.settings = fresh.settings;
      state.profile = fresh.profile;
      state.mediaMeta = [];
    },

    syncAllFromStorage(state) {
      const latest = loadInitialCmsState();
      state.articles = latest.articles;
      state.categories = latest.categories;
      state.videos = latest.videos;
      state.authors = latest.authors;
      state.mediaMeta = latest.mediaMeta;
      state.settings = latest.settings;
      state.profile = latest.profile;
    },
  },
});

export const {
  createArticle,
  updateArticle,
  deleteArticle,
  setArticleStatus,
  incrementArticleViews,
  updateArticleSeo,
  createCategory,
  updateCategory,
  toggleCategoryActive,
  deleteCategory,
  createVideo,
  updateVideo,
  deleteVideo,
  toggleVideoPublish,
  createAuthor,
  updateAuthor,
  deleteAuthor,
  addMediaMeta,
  updateMediaAlt,
  deleteMediaMeta,
  updateSettings,
  updateProfile,
  importBackupBundle,
  resetDemoState,
  syncAllFromStorage,
} = cmsSlice.actions;

export default cmsSlice.reducer;
