import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Database,
  Download,
  Globe,
  Image as ImageIcon,
  LayoutGrid,
  RotateCcw,
  Search,
  Share2,
  Upload,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  importBackupBundle,
  resetDemoState,
  updateSettings,
} from '../../store/cmsSlice';
import { localStorageService } from '../../services/localStorageService';
import { clearAllMediaBlobs, useResolvedMediaUrl } from '../../services/mediaIndexedDb';
import type { PortalBackupBundle, WebsiteSettings } from '../../types/cms';
import { isSafeUrl } from '../../utils/htmlSanitizer';
import { useDocumentSeo } from '../../utils/seo';
import { BrandLogo } from '../../components/BrandLogo';
import { BRAND } from '../../config/brand';
import { ArticleSeoManager } from '../../components/admin/ArticleSeoManager';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { MediaPickerModal } from '../../components/admin/MediaPickerModal';
import { ToastMessage, type FeedbackNotice } from '../../components/admin/ToastMessage';

type SettingsTab = 'general' | 'homepage' | 'seo' | 'social' | 'footer' | 'data';

function SmallImagePreview({ src, label }: { src: string; label: string }) {
  const url = useResolvedMediaUrl(src);
  if (!url) {
    return (
      <div className="flex h-16 w-28 items-center justify-center border border-[#E5E5E5] bg-[#F5F6F7] text-[11px] text-[#777777]">
        Default
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={label}
      className="h-16 w-28 border border-[#E5E5E5] bg-[#F5F6F7] object-cover"
    />
  );
}

export function AdminSettingsPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const storedSettings = useAppSelector((state) => state.cms.settings);
  const articles = useAppSelector((state) => state.cms.articles);
  const categories = useAppSelector((state) => state.cms.categories);

  const [activeTab, setActiveTab] = useState<SettingsTab>(() => {
    if (location.hash === '#data-management') return 'data';
    if (location.hash === '#seo' || location.hash === '#article-seo') return 'seo';
    return 'general';
  });
  const [draft, setDraft] = useState<WebsiteSettings>(storedSettings);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);
  const [mediaTarget, setMediaTarget] = useState<'logo' | 'ogImage' | null>(null);

  useDocumentSeo({
    title: 'Website Settings & SEO Manager | Admin – Pradeshik Khabar',
    description:
      'Configure branding, homepage layout, portal SEO defaults, individual article SEO metadata, social links, and backups.',
    noIndex: true,
  });

  // Import & Reset states
  const importInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PortalBackupBundle | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    setDraft(storedSettings);
  }, [storedSettings]);

  useEffect(() => {
    if (location.hash === '#data-management') {
      setActiveTab('data');
    } else if (location.hash === '#seo' || location.hash === '#article-seo') {
      setActiveTab('seo');
    }
  }, [location.hash]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(storedSettings),
    [draft, storedSettings]
  );

  const publishedArticles = articles.filter((a) => a.isPublished);

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();

    const socialUrls = [
      draft.social.facebook,
      draft.social.youtube,
      draft.social.instagram,
    ];
    for (const url of socialUrls) {
      if (url.trim() && !isSafeUrl(url, false)) {
        setNotice({
          type: 'error',
          message: 'Social media links must be valid http:// or https:// URLs.',
        });
        setActiveTab('social');
        return;
      }
    }

    dispatch(updateSettings(draft));
    setNotice({
      type: 'success',
      message: 'Website settings saved and synced with the public portal.',
    });
  };

  const toggleFeaturedArticle = (articleId: string) => {
    setDraft((prev) => {
      const current = new Set(prev.homepage.featuredArticleIds);
      if (current.has(articleId)) {
        current.delete(articleId);
      } else {
        current.add(articleId);
      }
      return {
        ...prev,
        homepage: {
          ...prev.homepage,
          featuredArticleIds: Array.from(current),
        },
      };
    });
  };

  const toggleVisibleCategory = (slug: string) => {
    setDraft((prev) => {
      const current = new Set(prev.homepage.visibleCategorySlugs);
      if (current.has(slug)) {
        current.delete(slug);
      } else {
        current.add(slug);
      }
      return {
        ...prev,
        homepage: {
          ...prev.homepage,
          visibleCategorySlugs: Array.from(current),
        },
      };
    });
  };

  const handleExportJson = () => {
    const bundle = localStorageService.exportBackupBundle();
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pradeshik-khabar-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setNotice({
      type: 'success',
      message: `Exported backup file pradeshik-khabar-backup-${today}.json (${bundle.articles.length} articles, ${bundle.categories.length} categories).`,
    });
  };

  const handleImportFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = localStorageService.validateImportBundle(content);
      if (result.error || !result.bundle) {
        setNotice({
          type: 'error',
          message: result.error ?? 'Invalid backup JSON file.',
        });
      } else {
        setPendingImport(result.bundle);
      }
    };
    reader.onerror = () => {
      setNotice({ type: 'error', message: 'Could not read the selected JSON file.' });
    };
    reader.readAsText(file);
    if (importInputRef.current) {
      importInputRef.current.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    dispatch(importBackupBundle(pendingImport));
    setDraft(pendingImport.settings);
    setNotice({
      type: 'success',
      message: `Imported ${pendingImport.articles.length} articles, ${pendingImport.categories.length} categories, ${pendingImport.videos.length} videos, and ${pendingImport.authors.length} authors.`,
    });
    setPendingImport(null);
  };

  const handleConfirmReset = async () => {
    await clearAllMediaBlobs();
    dispatch(resetDemoState());
    setResetConfirmOpen(false);
    setNotice({
      type: 'info',
      message: 'All portal content, settings, and uploaded media have been reset to defaults.',
    });
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof Globe }[] = [
    { id: 'general', label: 'General', icon: Globe },
    { id: 'homepage', label: 'Homepage', icon: LayoutGrid },
    { id: 'seo', label: 'SEO & Metadata', icon: Search },
    { id: 'social', label: 'Social Media', icon: Share2 },
    { id: 'footer', label: 'Footer', icon: LayoutGrid },
    { id: 'data', label: 'Backup & Reset', icon: Database },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#202124]">
            Website Settings
          </h1>
          <p className="mt-1 text-sm text-[#555555]">
            Configure branding, homepage layout, portal SEO defaults, individual article metadata, social links, and JSON backups.
          </p>
        </div>
      </div>

      <ToastMessage notice={notice} onDismiss={() => setNotice(null)} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#E5E5E5]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] border-b-2 px-4 text-xs font-bold uppercase tracking-wider transition-colors ${
                isActive
                  ? 'border-[#C62828] text-[#C62828]'
                  : 'border-transparent text-[#555555] hover:text-[#202124]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'seo' ? (
        <div className="space-y-8">
          {/* PORTAL-WIDE SEO DEFAULTS */}
          <form
            onSubmit={handleSaveSettings}
            className="border border-[#E5E5E5] bg-white p-5 sm:p-6 space-y-5"
          >
            <div className="border-b border-[#EFEFEF] pb-3.5">
              <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-widest text-[#C62828]">
                Portal-Wide Fallback Metadata
              </p>
              <h2 className="mt-0.5 text-base font-bold text-[#202124]">
                Default SEO &amp; Open Graph Settings
              </h2>
              <p className="mt-0.5 text-xs text-[#666666]">
                Applied to homepage, category archives, and any article without custom overrides.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="default-seo-title"
                  className="block text-xs font-bold uppercase tracking-wider text-[#555555]"
                >
                  Default SEO Title
                </label>
                <span className="font-[family-name:var(--font-english)] text-[11px] text-[#777777] tabular-nums">
                  {draft.seo.defaultSeoTitle.length} / 60 chars
                </span>
              </div>
              <input
                id="default-seo-title"
                type="text"
                value={draft.seo.defaultSeoTitle}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    seo: { ...d.seo, defaultSeoTitle: e.target.value },
                  }))
                }
                className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="default-seo-desc"
                  className="block text-xs font-bold uppercase tracking-wider text-[#555555]"
                >
                  Default Meta Description
                </label>
                <span className="font-[family-name:var(--font-english)] text-[11px] text-[#777777] tabular-nums">
                  {draft.seo.defaultSeoDescription.length} / 160 chars
                </span>
              </div>
              <textarea
                id="default-seo-desc"
                rows={3}
                value={draft.seo.defaultSeoDescription}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    seo: { ...d.seo, defaultSeoDescription: e.target.value },
                  }))
                }
                className="w-full border border-[#CCCCCC] p-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
              />
            </div>

            <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <SmallImagePreview
                  src={draft.seo.socialSharingImage}
                  label="Social Sharing Image"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#202124]">
                    Default Social Sharing Image (OG Image)
                  </p>
                  <p className="text-xs text-[#777777] mt-0.5">
                    Fallback Open Graph image (1200×630 recommended) when a page or article has no custom or featured photo.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMediaTarget('ogImage')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 bg-[#202124] px-3 text-xs font-semibold text-white hover:bg-[#C62828] cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Select Image</span>
                </button>
                {draft.seo.socialSharingImage && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        seo: { ...d.seo, socialSharingImage: '' },
                      }))
                    }
                    className="min-h-[36px] border border-[#CCCCCC] bg-white px-3 text-xs font-semibold text-[#555555] hover:border-[#202124] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] pt-4">
              <span className="text-xs font-semibold text-[#D97706]">
                {hasUnsavedChanges ? 'You have unsaved portal default changes.' : ''}
              </span>
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-6 text-sm font-semibold text-white hover:bg-[#A31F1F] cursor-pointer"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Save Portal Defaults</span>
              </button>
            </div>
          </form>

          {/* INDIVIDUAL ARTICLE SEO METADATA MANAGER */}
          <ArticleSeoManager onNotice={setNotice} />
        </div>
      ) : activeTab !== 'data' ? (
        <form onSubmit={handleSaveSettings} className="border border-[#E5E5E5] bg-white p-5 sm:p-6 space-y-6">
          {/* GENERAL SETTINGS */}
          {activeTab === 'general' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                    English Brand Name
                  </label>
                  <input
                    type="text"
                    value={draft.general.siteName}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        general: { ...d.general, siteName: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                    Nepali Brand Name
                  </label>
                  <input
                    type="text"
                    value={draft.general.nepaliBrandName}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        general: { ...d.general, nepaliBrandName: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={draft.general.tagline}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        general: { ...d.general, tagline: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                    Brand Descriptor
                  </label>
                  <input
                    type="text"
                    value={draft.general.descriptor}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        general: { ...d.general, descriptor: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={draft.general.contactEmail}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        general: { ...d.general, contactEmail: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    value={draft.general.location}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        general: { ...d.general, location: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                  />
                </div>
              </div>

              <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <SmallImagePreview src={draft.general.logoUrl} label="Website Logo" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#202124]">
                      Optional Custom Logo Image
                    </p>
                    <p className="text-xs text-[#777777] mt-0.5">
                      Leave empty to display the official Pradeshik Khabar geometric broadsheet logo.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMediaTarget('logo')}
                    className="inline-flex min-h-[36px] items-center gap-1.5 bg-[#202124] px-3 text-xs font-semibold text-white hover:bg-[#C62828]"
                  >
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Select Logo</span>
                  </button>
                  {draft.general.logoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          general: { ...d.general, logoUrl: '' },
                        }))
                      }
                      className="min-h-[36px] border border-[#CCCCCC] bg-white px-3 text-xs font-semibold text-[#555555] hover:border-[#202124]"
                    >
                      Reset Default
                    </button>
                  )}
                </div>
              </div>

              {/* Official Brand Identity & Logo Variations Preview */}
              <div className="border-t border-[#E5E5E5] pt-6 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#202124]">
                      Official Brand Identity &amp; Logo Variations
                    </h2>
                    <p className="text-xs text-[#666666] mt-0.5">
                      Live preview of the Pradeshik Khabar logo system across light, dark, compact, and icon contexts.
                    </p>
                  </div>
                  <span className="font-[family-name:var(--font-english)] text-[11px] font-semibold tracking-wider text-[#777777]">
                    {BRAND.company}
                  </span>
                </div>

                {/* Live Component Variations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-[#E5E5E5] bg-white p-5 flex flex-col justify-between gap-4">
                    <span className="font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-widest text-[#777777]">
                      Primary Stacked Logo
                    </span>
                    <div className="flex items-center justify-center py-2">
                      <BrandLogo variant="primary" size="medium" showTagline linkToHome={false} />
                    </div>
                  </div>

                  <div className="border border-[#E5E5E5] bg-white p-5 flex flex-col justify-between gap-4">
                    <span className="font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-widest text-[#777777]">
                      Horizontal Website Header
                    </span>
                    <div className="flex items-center py-4 overflow-x-auto">
                      <BrandLogo variant="horizontal" size="medium" linkToHome={false} />
                    </div>
                  </div>

                  <div className="border border-[#202124] bg-[#202124] p-5 flex flex-col justify-between gap-4">
                    <span className="font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                      White Version (Dark / Footer)
                    </span>
                    <div className="flex items-center py-3 overflow-x-auto">
                      <BrandLogo variant="white" size="medium" linkToHome={false} />
                    </div>
                  </div>

                  <div className="border border-[#E5E5E5] bg-[#F3F4F6] p-5 flex flex-col justify-between gap-4">
                    <span className="font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-widest text-[#777777]">
                      Compact, Icon &amp; Monochrome
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-4 py-2">
                      <BrandLogo variant="compact" size="small" linkToHome={false} />
                      <div className="flex items-center gap-3">
                        <BrandLogo variant="icon" size="medium" linkToHome={false} />
                        <BrandLogo
                          variant="monochrome"
                          size="small"
                          showDescriptor={false}
                          linkToHome={false}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Official Brand Palette & Static SVG Assets */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
                  <div className="lg:col-span-5 border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-3">
                    <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                      Editorial Color Palette
                    </p>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      {[
                        { name: 'Deep News Red', hex: BRAND.colors.primary },
                        { name: 'Charcoal Black', hex: BRAND.colors.secondary },
                        { name: 'Pure White', hex: BRAND.colors.background },
                        { name: 'Light Neutral', hex: BRAND.colors.neutral },
                      ].map((swatch) => (
                        <div
                          key={swatch.hex}
                          className="flex items-center gap-2.5 border border-[#E5E5E5] bg-white p-2"
                        >
                          <span
                            className="h-6 w-6 shrink-0 border border-[#D4D4D4]"
                            style={{ backgroundColor: swatch.hex }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#202124] text-[11px]">
                              {swatch.name}
                            </p>
                            <p className="font-mono text-[10px] text-[#666666]">{swatch.hex}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-7 border border-[#E5E5E5] bg-[#FAFAFA] p-4 space-y-3">
                    <p className="font-[family-name:var(--font-english)] text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                      Public SVG Assets
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {[
                        { label: 'logo.svg', href: BRAND.logos.primary, dark: false },
                        { label: 'logo-horizontal.svg', href: BRAND.logos.horizontal, dark: false },
                        { label: 'logo-white.svg', href: BRAND.logos.white, dark: true },
                        { label: 'logo-icon.svg', href: BRAND.logos.icon, dark: false },
                        { label: 'favicon.svg', href: BRAND.logos.favicon, dark: false },
                      ].map((asset) => (
                        <a
                          key={asset.label}
                          href={asset.href}
                          download={asset.label}
                          className="group flex flex-col justify-between border border-[#E5E5E5] bg-white p-2 text-center transition-colors hover:border-[#C8102E]"
                        >
                          <div
                            className={`flex h-11 items-center justify-center p-1.5 ${
                              asset.dark ? 'bg-[#202124]' : 'bg-[#F8F9FA]'
                            }`}
                          >
                            <img
                              src={asset.href}
                              alt={`${BRAND.englishName} ${asset.label}`}
                              className="max-h-full max-w-full object-contain"
                            />
                          </div>
                          <span className="mt-1.5 truncate font-mono text-[10px] font-semibold text-[#444444] group-hover:text-[#C8102E]">
                            {asset.label}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* HOMEPAGE SETTINGS */}
          {activeTab === 'homepage' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E5E5E5] bg-[#F5F6F7] p-4">
                <div>
                  <p className="text-sm font-bold text-[#202124]">
                    Breaking News Ticker Bar
                  </p>
                  <p className="text-xs text-[#555555]">
                    Toggle whether breaking headlines appear below the public navigation bar.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#202124]">
                  <input
                    type="checkbox"
                    checked={draft.homepage.showBreakingNews}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        homepage: { ...d.homepage, showBreakingNews: e.target.checked },
                      }))
                    }
                    className="h-4 w-4 accent-[#C62828]"
                  />
                  <span>{draft.homepage.showBreakingNews ? 'Visible' : 'Hidden'}</span>
                </label>
              </div>

              <div>
                <label
                  htmlFor="articles-per-section"
                  className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5"
                >
                  Articles per Homepage Category Section
                </label>
                <input
                  id="articles-per-section"
                  type="number"
                  min={2}
                  max={6}
                  value={draft.homepage.articlesPerSection}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      homepage: {
                        ...d.homepage,
                        articlesPerSection: Math.max(
                          2,
                          Math.min(6, Number(e.target.value) || 3)
                        ),
                      },
                    }))
                  }
                  className="w-28 min-h-[40px] border border-[#CCCCCC] px-3 text-sm text-[#202124] tabular-nums focus:border-[#202124] focus:outline-none"
                />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#555555] mb-2">
                  Homepage Category Sections Visibility
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {categories.map((cat) => {
                    const checked = draft.homepage.visibleCategorySlugs.includes(cat.slug);
                    return (
                      <label
                        key={cat.id}
                        className={`flex items-center gap-2 border p-3 text-xs font-semibold ${
                          checked
                            ? 'border-[#202124] bg-[#FAFAFA] text-[#202124]'
                            : 'border-[#E5E5E5] bg-white text-[#777777]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleVisibleCategory(cat.slug)}
                          className="h-4 w-4 accent-[#C62828]"
                        />
                        <span className="truncate">{cat.nepaliName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#555555] mb-2">
                  Featured Lead Stories ({draft.homepage.featuredArticleIds.length} selected)
                </p>
                <div className="max-h-64 overflow-y-auto border border-[#E5E5E5] divide-y divide-[#E5E5E5]">
                  {publishedArticles.map((article) => {
                    const checked = draft.homepage.featuredArticleIds.includes(article.id);
                    return (
                      <label
                        key={article.id}
                        className="flex items-center gap-3 px-3.5 py-2.5 text-sm hover:bg-[#FAFAFA]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFeaturedArticle(article.id)}
                          className="h-4 w-4 accent-[#C62828] shrink-0"
                        />
                        <span className="flex-1 truncate text-[#202124] font-medium">
                          {article.title}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777] shrink-0">
                          {article.category}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SOCIAL MEDIA SETTINGS */}
          {activeTab === 'social' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  Facebook Page URL
                </label>
                <input
                  type="url"
                  value={draft.social.facebook}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      social: { ...d.social, facebook: e.target.value },
                    }))
                  }
                  placeholder="https://facebook.com/pradeshikkhabar"
                  className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  YouTube Channel URL
                </label>
                <input
                  type="url"
                  value={draft.social.youtube}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      social: { ...d.social, youtube: e.target.value },
                    }))
                  }
                  placeholder="https://youtube.com/@pradeshikkhabar"
                  className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  Instagram Profile URL
                </label>
                <input
                  type="url"
                  value={draft.social.instagram}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      social: { ...d.social, instagram: e.target.value },
                    }))
                  }
                  placeholder="https://instagram.com/pradeshikkhabar"
                  className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* FOOTER SETTINGS */}
          {activeTab === 'footer' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  Company Description
                </label>
                <textarea
                  rows={3}
                  value={draft.footer.companyDescription}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      footer: { ...d.footer, companyDescription: e.target.value },
                    }))
                  }
                  className="w-full border border-[#CCCCCC] p-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  Footer Contact Summary
                </label>
                <input
                  type="text"
                  value={draft.footer.contactInfo}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      footer: { ...d.footer, contactInfo: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#555555] mb-1.5">
                  Copyright Text
                </label>
                <input
                  type="text"
                  value={draft.footer.copyrightText}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      footer: { ...d.footer, copyrightText: e.target.value },
                    }))
                  }
                  className="w-full min-h-[42px] border border-[#CCCCCC] px-3 text-sm text-[#202124] focus:border-[#202124] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] pt-4">
            <span className="text-xs font-semibold text-[#D97706]">
              {hasUnsavedChanges ? 'You have unsaved settings changes.' : ''}
            </span>
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-6 text-sm font-semibold text-white hover:bg-[#A31F1F]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      ) : (
        /* DATA MANAGEMENT TAB */
        <section id="data-management" className="space-y-4">
          <div className="border border-[#E5E5E5] bg-white p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#202124]">
                Export Portal Data (JSON)
              </h2>
              <p className="mt-1 text-sm text-[#555555]">
                Download a complete JSON backup of all articles, categories, videos, authors, website settings, and profile preferences.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#202124] px-5 text-sm font-semibold text-white hover:bg-[#C62828]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Data (JSON)</span>
            </button>
          </div>

          <div className="border border-[#E5E5E5] bg-white p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#202124]">
                Import Portal Backup (JSON)
              </h2>
              <p className="mt-1 text-sm text-[#555555]">
                Restore previously exported Pradeshik Khabar data. You will be asked to confirm before existing data is overwritten.
              </p>
            </div>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 border border-[#202124] bg-white px-5 text-sm font-semibold text-[#202124] hover:bg-[#202124] hover:text-white"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Select Backup JSON File</span>
            </button>
          </div>

          <div className="border border-[#C62828]/40 bg-[#FEF2F2]/40 p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#C62828]">
                Reset Portal Data
              </h2>
              <p className="mt-1 text-sm text-[#555555]">
                Clear custom articles, categories, videos, authors, settings, and uploaded media, and restore the default portal configuration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 bg-[#C62828] px-5 text-sm font-semibold text-white hover:bg-[#A31F1F]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset to Defaults</span>
            </button>
          </div>
        </section>
      )}

      <MediaPickerModal
        open={mediaTarget !== null}
        currentValue={
          mediaTarget === 'logo'
            ? draft.general.logoUrl
            : draft.seo.socialSharingImage
        }
        onSelect={(ref) => {
          if (mediaTarget === 'logo') {
            setDraft((d) => ({ ...d, general: { ...d.general, logoUrl: ref } }));
          } else if (mediaTarget === 'ogImage') {
            setDraft((d) => ({ ...d, seo: { ...d.seo, socialSharingImage: ref } }));
          }
        }}
        onClose={() => setMediaTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Overwrite Existing Data?"
        description={
          pendingImport
            ? `This backup contains ${pendingImport.articles.length} articles, ${pendingImport.categories.length} categories, ${pendingImport.videos.length} videos, and ${pendingImport.authors.length} authors. Importing will replace your current portal data.`
            : ''
        }
        confirmLabel="Confirm & Import"
        onConfirm={handleConfirmImport}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset All Data to Defaults?"
        description="This permanently removes custom articles, categories, settings, and uploaded media. Export a JSON backup first if you want to keep your changes."
        confirmLabel="Reset to Defaults"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
