import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { BRAND } from '../config/brand';
import { CATEGORIES } from '../config/categories';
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

const DEFAULT_SETTINGS: WebsiteSettings = {
  general: {
    siteName: BRAND.englishName,
    nepaliBrandName: BRAND.nepaliName,
    descriptor: BRAND.descriptor,
    tagline: BRAND.tagline,
    logoUrl: '',
    contactEmail: BRAND.email,
    location: BRAND.location,
    locationNepali: BRAND.locationNepali,
  },
  homepage: {
    featuredArticleIds: [],
    showBreakingNews: true,
    visibleCategorySlugs: CATEGORIES.map((c) => c.slug),
    articlesPerSection: 3,
  },
  seo: {
    defaultSeoTitle: `${BRAND.nepaliName} | ${BRAND.englishName} – ${BRAND.tagline}`,
    defaultSeoDescription:
      'प्रदेशिक खबर (Pradeshik Khabar) — वीरगञ्ज, पर्सा, नेपालबाट प्रकाशित नेपाली डिजिटल समाचार पोर्टल।',
    socialSharingImage: '',
  },
  social: {
    facebook: '',
    instagram: '',
    youtube: '',
    twitter: '',
  },
  footer: {
    companyDescription: BRAND.positioningNepali,
    contactInfo: `${BRAND.location} · ${BRAND.email}`,
    copyrightText: `© ${new Date().getFullYear()} ${BRAND.company}. All Rights Reserved.`,
  },
};

const DEFAULT_PROFILE: AdminProfileSettings = {
  displayName: 'Pradeshik Khabar Admin',
  profileImage: '',
  contactEmail: BRAND.email,
  appearance: {
    compactTables: false,
    sidebarCollapsed: false,
    showNepaliDates: true,
  },
};

function mergeWebsiteSettings(
  incoming?: Partial<WebsiteSettings> | null
): WebsiteSettings {
  if (!incoming || typeof incoming !== 'object') {
    return DEFAULT_SETTINGS;
  }
  return {
    general: { ...DEFAULT_SETTINGS.general, ...(incoming.general ?? {}) },
    homepage: { ...DEFAULT_SETTINGS.homepage, ...(incoming.homepage ?? {}) },
    seo: { ...DEFAULT_SETTINGS.seo, ...(incoming.seo ?? {}) },
    social: { ...DEFAULT_SETTINGS.social, ...(incoming.social ?? {}) },
    footer: { ...DEFAULT_SETTINGS.footer, ...(incoming.footer ?? {}) },
  };
}

const initialState: CmsState = {
  articles: [],
  categories: CATEGORIES.map((cat) => ({
    ...cat,
    id: `cat-${cat.slug}`,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  })),
  videos: [],
  authors: [],
  mediaMeta: [],
  settings: DEFAULT_SETTINGS,
  profile: DEFAULT_PROFILE,
};

const cmsSlice = createSlice({
  name: 'cms',
  initialState,
  reducers: {
    // ======================== ARTICLES ========================
    createArticle(state, action: PayloadAction<NewsArticle>) {
      state.articles = [action.payload, ...state.articles];
      if (action.payload.isFeatured) {
        const ids = new Set(state.settings.homepage.featuredArticleIds);
        ids.add(action.payload.id);
        state.settings.homepage.featuredArticleIds = Array.from(ids);
      }
    },

    updateArticle(state, action: PayloadAction<NewsArticle>) {
      const idx = state.articles.findIndex((a) => a.id === action.payload.id);
      if (idx !== -1) {
        state.articles[idx] = action.payload;
        const currentFeatured = new Set(state.settings.homepage.featuredArticleIds);
        if (action.payload.isFeatured) {
          currentFeatured.add(action.payload.id);
        } else {
          currentFeatured.delete(action.payload.id);
        }
        state.settings.homepage.featuredArticleIds = Array.from(currentFeatured);
      }
    },

    deleteArticle(state, action: PayloadAction<string>) {
      state.articles = state.articles.filter((a) => a.id !== action.payload);
      state.settings.homepage.featuredArticleIds =
        state.settings.homepage.featuredArticleIds.filter((id) => id !== action.payload);
    },

    setArticleStatus(state, action: PayloadAction<{ id: string; status: ArticleStatus }>) {
      const target = state.articles.find((a) => a.id === action.payload.id);
      if (target) {
        target.status = action.payload.status;
        target.isPublished = action.payload.status === 'published';
        target.updatedAt = new Date().toISOString();
      }
    },

    incrementArticleViews(state, action: PayloadAction<string>) {
      const target = state.articles.find((a) => a.slug === action.payload);
      if (target) {
        target.views = (target.views || 0) + 1;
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
      }
    },

    // ======================== CATEGORIES ========================
    createCategory(state, action: PayloadAction<CategoryRecord>) {
      state.categories = [...state.categories, action.payload];
      if (
        action.payload.isActive &&
        !state.settings.homepage.visibleCategorySlugs.includes(action.payload.slug)
      ) {
        state.settings.homepage.visibleCategorySlugs.push(action.payload.slug);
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
        if (previousSlug !== category.slug) {
          state.articles = state.articles.map((article) =>
            article.category === previousSlug
              ? { ...article, category: category.slug }
              : article
          );
          state.videos = state.videos.map((video) =>
            video.category === previousSlug ? { ...video, category: category.slug } : video
          );
          state.settings.homepage.visibleCategorySlugs =
            state.settings.homepage.visibleCategorySlugs.map((slug) =>
              slug === previousSlug ? category.slug : slug
            );
        }
      }
    },

    toggleCategoryActive(state, action: PayloadAction<string>) {
      const target = state.categories.find((c) => c.id === action.payload);
      if (target) {
        target.isActive = !target.isActive;
        target.updatedAt = new Date().toISOString();
      }
    },

    deleteCategory(state, action: PayloadAction<{ id: string; reassignToSlug?: string }>) {
      const target = state.categories.find((c) => c.id === action.payload.id);
      if (!target) return;

      if (action.payload.reassignToSlug) {
        const nextSlug = action.payload.reassignToSlug;
        state.articles = state.articles.map((a) =>
          a.category === target.slug ? { ...a, category: nextSlug } : a
        );
        state.videos = state.videos.map((v) =>
          v.category === target.slug ? { ...v, category: nextSlug } : v
        );
      }

      state.categories = state.categories.filter((c) => c.id !== target.id);
      state.settings.homepage.visibleCategorySlugs =
        state.settings.homepage.visibleCategorySlugs.filter((slug) => slug !== target.slug);
    },

    // ======================== VIDEOS ========================
    createVideo(state, action: PayloadAction<VideoRecord>) {
      state.videos = [action.payload, ...state.videos];
    },

    updateVideo(state, action: PayloadAction<VideoRecord>) {
      const idx = state.videos.findIndex((v) => v.id === action.payload.id);
      if (idx !== -1) {
        state.videos[idx] = action.payload;
      }
    },

    deleteVideo(state, action: PayloadAction<string>) {
      state.videos = state.videos.filter((v) => v.id !== action.payload);
    },

    toggleVideoPublish(state, action: PayloadAction<string>) {
      const target = state.videos.find((v) => v.id === action.payload);
      if (target) {
        target.isPublished = !target.isPublished;
        target.updatedAt = new Date().toISOString();
      }
    },

    // ======================== AUTHORS ========================
    createAuthor(state, action: PayloadAction<AuthorRecord>) {
      state.authors = [action.payload, ...state.authors];
    },

    updateAuthor(state, action: PayloadAction<AuthorRecord>) {
      const idx = state.authors.findIndex((a) => a.id === action.payload.id);
      if (idx !== -1) {
        const previousName = state.authors[idx].name;
        state.authors[idx] = action.payload;
        if (previousName !== action.payload.name) {
          state.articles = state.articles.map((article) =>
            article.authorId === action.payload.id || article.author === previousName
              ? { ...article, author: action.payload.name, authorId: action.payload.id }
              : article
          );
        }
      }
    },

    deleteAuthor(state, action: PayloadAction<string>) {
      state.authors = state.authors.filter((a) => a.id !== action.payload);
    },

    // ======================== MEDIA META ========================
    addMediaMeta(state, action: PayloadAction<MediaMetaRecord>) {
      state.mediaMeta = [action.payload, ...state.mediaMeta];
    },

    updateMediaAlt(state, action: PayloadAction<{ id: string; altText: string }>) {
      const target = state.mediaMeta.find((m) => m.id === action.payload.id);
      if (target) {
        target.altText = action.payload.altText;
      }
    },

    deleteMediaMeta(state, action: PayloadAction<string>) {
      state.mediaMeta = state.mediaMeta.filter((m) => m.id !== action.payload);
    },

    // ======================== SETTINGS & PROFILE ========================
    updateSettings(state, action: PayloadAction<WebsiteSettings>) {
      const merged = mergeWebsiteSettings(action.payload);
      state.settings = merged;
      const featuredSet = new Set(merged.homepage.featuredArticleIds);
      state.articles = state.articles.map((article) => ({
        ...article,
        isFeatured: featuredSet.has(article.id),
      }));
    },

    updateProfile(state, action: PayloadAction<AdminProfileSettings>) {
      state.profile = {
        ...DEFAULT_PROFILE,
        ...action.payload,
        appearance: {
          ...DEFAULT_PROFILE.appearance,
          ...(action.payload?.appearance ?? {}),
        },
      };
    },

    // ======================== IMPORT / HYDRATION ========================
    importBackupBundle(state, action: PayloadAction<PortalBackupBundle>) {
      state.articles = Array.isArray(action.payload.articles) ? action.payload.articles : [];
      state.categories = Array.isArray(action.payload.categories) ? action.payload.categories : state.categories;
      state.videos = Array.isArray(action.payload.videos) ? action.payload.videos : [];
      state.authors = Array.isArray(action.payload.authors) ? action.payload.authors : [];
      state.settings = mergeWebsiteSettings(action.payload.settings);
      state.profile = {
        ...DEFAULT_PROFILE,
        ...(action.payload.profile ?? {}),
        appearance: {
          ...DEFAULT_PROFILE.appearance,
          ...(action.payload.profile?.appearance ?? {}),
        },
      };
    },

    hydratePublicCmsData(
      state,
      action: PayloadAction<{
        settings?: Partial<WebsiteSettings> | null;
        categories?: CategoryRecord[];
      }>
    ) {
      if (action.payload.settings) {
        state.settings = mergeWebsiteSettings(action.payload.settings);
      }
      if (Array.isArray(action.payload.categories) && action.payload.categories.length > 0) {
        state.categories = action.payload.categories;
      }
    },

    hydrateAdminCmsData(
      state,
      action: PayloadAction<{
        articles?: NewsArticle[];
        categories?: CategoryRecord[];
        videos?: VideoRecord[];
        authors?: AuthorRecord[];
        mediaMeta?: MediaMetaRecord[];
        profile?: AdminProfileSettings;
      }>
    ) {
      if (action.payload.articles) state.articles = action.payload.articles;
      if (action.payload.categories) state.categories = action.payload.categories;
      if (action.payload.videos) state.videos = action.payload.videos;
      if (action.payload.authors) state.authors = action.payload.authors;
      if (action.payload.mediaMeta) state.mediaMeta = action.payload.mediaMeta;
      if (action.payload.profile) state.profile = action.payload.profile;
    },

    reconcileEntityId(
      state,
      action: PayloadAction<
        | { kind: 'article'; tempId: string; record: NewsArticle }
        | { kind: 'category'; tempId: string; record: CategoryRecord }
        | { kind: 'video'; tempId: string; record: VideoRecord }
        | { kind: 'author'; tempId: string; record: AuthorRecord }
      >
    ) {
      const { kind, tempId, record } = action.payload;
      if (kind === 'article') {
        state.articles = state.articles.map((a) => (a.id === tempId ? record : a));
        state.settings.homepage.featuredArticleIds =
          state.settings.homepage.featuredArticleIds.map((id) =>
            id === tempId ? record.id : id
          );
      } else if (kind === 'category') {
        state.categories = state.categories.map((c) => (c.id === tempId ? record : c));
      } else if (kind === 'video') {
        state.videos = state.videos.map((v) => (v.id === tempId ? record : v));
      } else if (kind === 'author') {
        state.authors = state.authors.map((a) => (a.id === tempId ? record : a));
        state.articles = state.articles.map((art) =>
          art.authorId === tempId ? { ...art, authorId: record.id } : art
        );
      }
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
  hydratePublicCmsData,
  hydrateAdminCmsData,
  reconcileEntityId,
} = cmsSlice.actions;

export default cmsSlice.reducer;
