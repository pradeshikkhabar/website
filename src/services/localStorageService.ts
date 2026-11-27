import { EDITORIAL_IMAGES } from '../config/assets';
import { BRAND } from '../config/brand';
import { CATEGORIES } from '../config/categories';
import { DEMO_ARTICLES } from '../data/demoArticles';
import type {
  AdminProfileSettings,
  AuthorRecord,
  CategoryRecord,
  MediaMetaRecord,
  PortalBackupBundle,
  VideoRecord,
  WebsiteSettings,
} from '../types/cms';
import type { NewsArticle } from '../types/news';
import { paragraphsToHtml } from '../utils/htmlSanitizer';

export const STORAGE_KEYS = {
  articles: 'pk_cms_articles_v1',
  categories: 'pk_cms_categories_v1',
  videos: 'pk_cms_videos_v1',
  authors: 'pk_cms_authors_v1',
  mediaMeta: 'pk_cms_media_meta_v1',
  settings: 'pk_cms_settings_v1',
  profile: 'pk_cms_profile_v1',
} as const;

const CURRENT_BACKUP_VERSION = 1;

function buildDefaultCategories(): CategoryRecord[] {
  const now = '2026-11-25T06:00:00+05:45';
  return CATEGORIES.map((cat) => ({
    ...cat,
    id: `cat-${cat.slug}`,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }));
}

function buildDefaultAuthors(): AuthorRecord[] {
  const now = '2026-11-25T06:00:00+05:45';
  return [
    {
      id: 'author-desk',
      name: 'प्रदेशिक खबर डेस्क',
      profileImage: '',
      biography:
        'प्रदेशिक खबरको मुख्य सम्पादकीय डेस्क — स्थानीय, प्रादेशिक तथा राष्ट्रिय सार्वजनिक सरोकारका समाचार संकलन र सम्पादनमा समर्पित।',
      designation: 'सम्पादकीय डेस्क (Editorial Desk)',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
    {
      id: 'author-province',
      name: 'प्रादेशिक ब्युरो',
      profileImage: '',
      biography:
        'वीरगञ्ज, पर्सा तथा मधेश प्रदेशका स्थानीय तह, सहरी विकास र प्रादेशिक विषयमा केन्द्रित ब्युरो।',
      designation: 'प्रादेशिक संवाददाता',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
    {
      id: 'author-politics',
      name: 'राजनीतिक डेस्क',
      profileImage: '',
      biography:
        'संघीय शासन, संसदीय प्रक्रिया र सार्वजनिक नीति विश्लेषणमा केन्द्रित डेस्क।',
      designation: 'राजनीतिक ब्युरो',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
    {
      id: 'author-economy',
      name: 'आर्थिक डेस्क',
      profileImage: '',
      biography:
        'व्यापार कोरिडोर, भन्सार, कृषि अर्थतन्त्र र बैंकिङ विषयमा केन्द्रित आर्थिक डेस्क।',
      designation: 'आर्थिक ब्युरो',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
    {
      id: 'author-society',
      name: 'समाज डेस्क',
      profileImage: '',
      biography: 'शिक्षा, जनस्वास्थ्य, पर्यावरण र सामाजिक सरोकारका विषयमा केन्द्रित डेस्क।',
      designation: 'समाज ब्युरो',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
    {
      id: 'author-sports',
      name: 'खेलकुद डेस्क',
      profileImage: '',
      biography: 'नेपाली क्रिकेट, फुटबल र विद्यालयस्तरीय खेलकुद कभरेजमा केन्द्रित डेस्क।',
      designation: 'खेलकुद ब्युरो',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
    {
      id: 'author-culture',
      name: 'कला तथा संस्कृति डेस्क',
      profileImage: '',
      biography: 'मिथिला कला, लोकसंगीत, साहित्य र नेपाली रङ्गमञ्चसम्बन्धी डेस्क।',
      designation: 'संस्कृति ब्युरो',
      socialLinks: { facebook: '', twitter: '', instagram: '', website: '' },
      createdAt: now,
    },
  ];
}

function buildDefaultArticles(): NewsArticle[] {
  return DEMO_ARTICLES.map((article) => ({
    ...article,
    status: article.isPublished ? 'published' : 'draft',
    contentHtml: article.contentHtml || paragraphsToHtml(article.content),
  }));
}

function buildDefaultVideos(): VideoRecord[] {
  return DEMO_ARTICLES.filter((article) => article.isVideo).map((article) => ({
    id: `vid-${article.id}`,
    title: article.title,
    slug: article.slug,
    description: article.summary,
    thumbnail: article.featuredImage,
    videoUrl: article.videoUrl,
    category: article.category,
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    isPublished: article.isPublished,
    duration: article.videoDuration,
  }));
}

function buildDefaultSettings(): WebsiteSettings {
  const year = new Date().getFullYear();
  return {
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
      featuredArticleIds: DEMO_ARTICLES.filter((a) => a.isFeatured).map((a) => a.id),
      showBreakingNews: true,
      visibleCategorySlugs: CATEGORIES.map((c) => c.slug),
      articlesPerSection: 3,
    },
    seo: {
      defaultSeoTitle: `${BRAND.nepaliName} | ${BRAND.englishName} – ${BRAND.tagline}`,
      defaultSeoDescription:
        'प्रदेशिक खबर (Pradeshik Khabar) — वीरगञ्ज, पर्सा, नेपालबाट प्रकाशित नेपाली डिजिटल समाचार पोर्टल। राजनीति, समाज, अर्थतन्त्र, प्रदेश, देश, अन्तर्राष्ट्रिय, खेलकुद र मनोरञ्जनका समाचार।',
      socialSharingImage: EDITORIAL_IMAGES.province,
    },
    social: {
      facebook: '',
      youtube: '',
      instagram: '',
    },
    footer: {
      companyDescription: BRAND.positioningNepali,
      contactInfo: `${BRAND.location} · ${BRAND.email}`,
      copyrightText: `© ${year} ${BRAND.company}. All Rights Reserved.`,
    },
  };
}

function buildDefaultProfile(): AdminProfileSettings {
  return {
    displayName: 'सम्पादक डेस्क',
    profileImage: '',
    contactEmail: BRAND.email,
    appearance: {
      compactTables: false,
      sidebarCollapsed: false,
      showNepaliDates: true,
    },
  };
}

function safeReadJson<T>(key: string, fallback: () => T): T {
  if (typeof window === 'undefined') {
    return fallback();
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const initial = fallback();
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as T;
    if (parsed === null || parsed === undefined) {
      const initial = fallback();
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    const initial = fallback();
    try {
      window.localStorage.setItem(key, JSON.stringify(initial));
    } catch {
      // Storage quota or restricted mode
    }
    return initial;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const localStorageService = {
  getArticles(): NewsArticle[] {
    const list = safeReadJson<NewsArticle[]>(STORAGE_KEYS.articles, buildDefaultArticles);
    return Array.isArray(list) ? list : buildDefaultArticles();
  },
  saveArticles(articles: NewsArticle[]): boolean {
    return safeWriteJson(STORAGE_KEYS.articles, articles);
  },

  getCategories(): CategoryRecord[] {
    const list = safeReadJson<CategoryRecord[]>(
      STORAGE_KEYS.categories,
      buildDefaultCategories
    );
    return Array.isArray(list) && list.length > 0 ? list : buildDefaultCategories();
  },
  saveCategories(categories: CategoryRecord[]): boolean {
    return safeWriteJson(STORAGE_KEYS.categories, categories);
  },

  getVideos(): VideoRecord[] {
    const list = safeReadJson<VideoRecord[]>(STORAGE_KEYS.videos, buildDefaultVideos);
    return Array.isArray(list) ? list : buildDefaultVideos();
  },
  saveVideos(videos: VideoRecord[]): boolean {
    return safeWriteJson(STORAGE_KEYS.videos, videos);
  },

  getAuthors(): AuthorRecord[] {
    const list = safeReadJson<AuthorRecord[]>(STORAGE_KEYS.authors, buildDefaultAuthors);
    return Array.isArray(list) ? list : buildDefaultAuthors();
  },
  saveAuthors(authors: AuthorRecord[]): boolean {
    return safeWriteJson(STORAGE_KEYS.authors, authors);
  },

  getMediaMeta(): MediaMetaRecord[] {
    const list = safeReadJson<MediaMetaRecord[]>(STORAGE_KEYS.mediaMeta, () => []);
    return Array.isArray(list) ? list : [];
  },
  saveMediaMeta(items: MediaMetaRecord[]): boolean {
    return safeWriteJson(STORAGE_KEYS.mediaMeta, items);
  },

  getSettings(): WebsiteSettings {
    const defaults = buildDefaultSettings();
    const stored = safeReadJson<Partial<WebsiteSettings>>(
      STORAGE_KEYS.settings,
      buildDefaultSettings
    );
    return {
      general: { ...defaults.general, ...(stored.general ?? {}) },
      homepage: { ...defaults.homepage, ...(stored.homepage ?? {}) },
      seo: { ...defaults.seo, ...(stored.seo ?? {}) },
      social: { ...defaults.social, ...(stored.social ?? {}) },
      footer: { ...defaults.footer, ...(stored.footer ?? {}) },
    };
  },
  saveSettings(settings: WebsiteSettings): boolean {
    return safeWriteJson(STORAGE_KEYS.settings, settings);
  },

  getProfile(): AdminProfileSettings {
    const defaults = buildDefaultProfile();
    const stored = safeReadJson<Partial<AdminProfileSettings>>(
      STORAGE_KEYS.profile,
      buildDefaultProfile
    );
    return {
      ...defaults,
      ...stored,
      appearance: {
        ...defaults.appearance,
        ...(stored.appearance ?? {}),
      },
    };
  },
  saveProfile(profile: AdminProfileSettings): boolean {
    return safeWriteJson(STORAGE_KEYS.profile, profile);
  },

  exportBackupBundle(): PortalBackupBundle {
    return {
      version: CURRENT_BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      source: 'pradeshik-khabar-local-cms',
      articles: this.getArticles(),
      categories: this.getCategories(),
      videos: this.getVideos(),
      authors: this.getAuthors(),
      settings: this.getSettings(),
      profile: this.getProfile(),
    };
  },

  validateImportBundle(rawJson: string): {
    bundle?: PortalBackupBundle;
    error?: string;
  } {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PortalBackupBundle>;
      if (!parsed || typeof parsed !== 'object') {
        return { error: 'अमान्य JSON संरचना। कृपया मान्य ब्याकअप फाइल छान्नुहोस्।' };
      }
      if (!Array.isArray(parsed.articles) || !Array.isArray(parsed.categories)) {
        return {
          error:
            'ब्याकअप फाइलमा आवश्यक "articles" वा "categories" सूची फेला परेन।',
        };
      }
      const defaults = {
        videos: buildDefaultVideos(),
        authors: buildDefaultAuthors(),
        settings: buildDefaultSettings(),
        profile: buildDefaultProfile(),
      };
      const bundle: PortalBackupBundle = {
        version: typeof parsed.version === 'number' ? parsed.version : CURRENT_BACKUP_VERSION,
        exportedAt:
          typeof parsed.exportedAt === 'string'
            ? parsed.exportedAt
            : new Date().toISOString(),
        source: 'pradeshik-khabar-local-cms',
        articles: parsed.articles,
        categories: parsed.categories,
        videos: Array.isArray(parsed.videos) ? parsed.videos : defaults.videos,
        authors: Array.isArray(parsed.authors) ? parsed.authors : defaults.authors,
        settings: parsed.settings
          ? {
              general: { ...defaults.settings.general, ...(parsed.settings.general ?? {}) },
              homepage: { ...defaults.settings.homepage, ...(parsed.settings.homepage ?? {}) },
              seo: { ...defaults.settings.seo, ...(parsed.settings.seo ?? {}) },
              social: { ...defaults.settings.social, ...(parsed.settings.social ?? {}) },
              footer: { ...defaults.settings.footer, ...(parsed.settings.footer ?? {}) },
            }
          : defaults.settings,
        profile: parsed.profile
          ? {
              ...defaults.profile,
              ...parsed.profile,
              appearance: {
                ...defaults.profile.appearance,
                ...(parsed.profile.appearance ?? {}),
              },
            }
          : defaults.profile,
      };
      return { bundle };
    } catch {
      return { error: 'JSON फाइल पढ्न सकिएन। कृपया फाइलको ढाँचा जाँच गर्नुहोस्।' };
    }
  },

  applyImportBundle(bundle: PortalBackupBundle): void {
    this.saveArticles(bundle.articles);
    this.saveCategories(bundle.categories);
    this.saveVideos(bundle.videos);
    this.saveAuthors(bundle.authors);
    this.saveSettings(bundle.settings);
    this.saveProfile(bundle.profile);
  },

  resetDemoData(): PortalBackupBundle {
    const fresh: PortalBackupBundle = {
      version: CURRENT_BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      source: 'pradeshik-khabar-local-cms',
      articles: buildDefaultArticles(),
      categories: buildDefaultCategories(),
      videos: buildDefaultVideos(),
      authors: buildDefaultAuthors(),
      settings: buildDefaultSettings(),
      profile: buildDefaultProfile(),
    };
    this.applyImportBundle(fresh);
    this.saveMediaMeta([]);
    return fresh;
  },
};
