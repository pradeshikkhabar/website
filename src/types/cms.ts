import type { CategoryConfig, CategorySlug, NewsArticle } from './news';

export interface CategoryRecord extends CategoryConfig {
  id: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VideoRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail: string;
  videoUrl: string;
  category: CategorySlug;
  publishedAt: string;
  updatedAt: string;
  isPublished: boolean;
  duration?: string;
}

export interface AuthorRecord {
  id: string;
  name: string;
  profileImage: string;
  biography: string;
  designation: string;
  socialLinks: {
    facebook: string;
    twitter: string;
    instagram: string;
    website: string;
    email?: string;
    phone?: string;
  };
  createdAt: string;
}

export interface MediaMetaRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  altText: string;
  createdAt: string;
  reference: string; // e.g., "https://api.pradeshikkhabar.com/media/..."
}

export type AdminUserRole = 'admin' | 'editor';

export interface AdminUserRecord {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: AdminUserRole;
  roleLabel: string;
  createdAt: string;
  updatedAt: string;
}

export type EnquiryStatus = 'new' | 'in_progress' | 'resolved' | 'archived';

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  department: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteSettings {
  general: {
    siteName: string;
    nepaliBrandName: string;
    descriptor: string;
    tagline: string;
    logoUrl: string;
    contactEmail: string;
    location: string;
    locationNepali: string;
  };
  homepage: {
    featuredArticleIds: string[];
    showBreakingNews: boolean;
    visibleCategorySlugs: string[];
    articlesPerSection: number;
  };
  seo: {
    defaultSeoTitle: string;
    defaultSeoDescription: string;
    socialSharingImage: string;
  };
  social: {
    facebook: string;
    instagram: string;
    youtube: string;
    twitter: string;
  };
  footer: {
    companyDescription: string;
    contactInfo: string;
    copyrightText: string;
  };
}

export interface AdminProfileSettings {
  displayName: string;
  profileImage: string;
  contactEmail: string;
  appearance: {
    compactTables: boolean;
    sidebarCollapsed: boolean;
    showNepaliDates: boolean;
  };
}

export interface PortalBackupBundle {
  version: number;
  exportedAt: string;
  source: 'pradeshik-khabar-local-cms';
  articles: NewsArticle[];
  categories: CategoryRecord[];
  videos: VideoRecord[];
  authors: AuthorRecord[];
  settings: WebsiteSettings;
  profile: AdminProfileSettings;
}
