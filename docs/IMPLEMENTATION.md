# Implementation & Architecture Guide — Pradeshik Khabar

This document describes the technical architecture, directory conventions, state management, shared component patterns, SEO engine, and asset pipeline of the Pradeshik Khabar web application.

---

## 1. High-Level Architecture

Pradeshik Khabar is a modular Single-Page Application (SPA) built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **React Router v7**, and **Redux Toolkit (RTK + RTK Query)**, bundled with **Vite 8**.

```text
Browser / Static CDN (dist/)
 ├── Public Portal (Eagerly Loaded)
 │    ├── Layout (Header, BreakingTicker, Footer)
 │    ├── Pages (Home, Category, Article, Search, Videos, About, Contact, Legal, 404)
 │    └── RTK Query (newsApi) ──► Live REST API (when VITE_API_BASE_URL is set)
 │                              └── Client Resolver (fallback when no backend URL is set)
 └── Admin CMS Workspace (Code-Split via React.lazy)
      ├── AuthProvider + ProtectedRoute
      ├── AdminLayout (Sidebar, Header, Breadcrumbs, Profile ActionDropdown)
      └── Redux cmsSlice ──► Persistence Layer (Web Storage + IndexedDB Media Store)
                         └── Auto-invalidates newsApi caches on every mutation
```

---

## 2. Routing Architecture (`src/App.tsx`)

### Basename Resolution
`BrowserRouter` reads `import.meta.env.BASE_URL` (driven by `VITE_BASE_PATH` at build time) so every route works identically when hosted at `/` or a subpath such as `/portal/`.

### Route Map

| Route | Access | Bundle | Component |
| --- | --- | --- | --- |
| `/` | Public | Main | `HomePage` |
| `/category/:type` | Public | Main | `CategoryPage` |
| `/news/:slug` | Public | Main | `ArticlePage` |
| `/search` | Public | Main | `SearchPage` |
| `/videos` | Public | Main | `VideosPage` |
| `/about` | Public | Main | `AboutPage` |
| `/contact` | Public | Main | `ContactPage` |
| `/privacy-policy` | Public | Main | `PrivacyPolicyPage` |
| `/terms-and-conditions` | Public | Main | `TermsPage` |
| `*` | Public | Main | `NotFoundPage` |
| `/admin/login` | Public | Lazy | `AdminLoginPage` |
| `/admin` | Protected | Lazy | `AdminDashboardPage` |
| `/admin/news` | Protected | Lazy | `AdminNewsListPage` |
| `/admin/news/create` | Protected | Lazy | `AdminNewsEditorPage` |
| `/admin/news/edit/:id` | Protected | Lazy | `AdminNewsEditorPage` |
| `/admin/categories` | Protected | Lazy | `AdminCategoriesPage` |
| `/admin/videos` | Protected | Lazy | `AdminVideosPage` |
| `/admin/authors` | Protected | Lazy | `AdminAuthorsPage` |
| `/admin/media` | Protected | Lazy | `AdminMediaPage` |
| `/admin/settings` | Protected | Lazy | `AdminSettingsPage` |
| `/admin/profile` | Protected | Lazy | `AdminProfilePage` |

---

## 3. State Management & Persistence

### 3.1 Redux Store (`src/store/store.ts`)
The store combines two slices:
1. **`cms` (`src/store/cmsSlice.ts`)**: Holds articles, categories, videos, authors, media metadata, website settings, and admin profile preferences.
2. **`newsApi` (`src/services/newsApi.ts`)**: RTK Query API slice powering public portal reads (`getLatestNews`, `getFeaturedNews`, `getBreakingNews`, `getMostReadNews`, `getCategoryNews`, `getArticleBySlug`, `searchNews`, `getVideoNews`).

A custom Redux middleware listens for any dispatched `cms/*` mutation action and automatically dispatches `newsApi.util.invalidateTags(['News', 'Category', 'Article', 'Videos'])`, ensuring edits in the Admin dashboard reflect immediately on the public portal without full page reloads.

### 3.2 Cross-Tab Synchronization (`StorageSyncListener` in `src/App.tsx`)
Listens to the browser `storage` event for CMS storage keys (`STORAGE_KEYS`) and dispatches `syncAllFromStorage()` so open public and admin tabs stay synchronized automatically.

### 3.3 Storage Keys (`src/services/localStorageService.ts`)
- `pk_cms_articles_v1` — Articles collection
- `pk_cms_categories_v1` — Categories collection
- `pk_cms_videos_v1` — Standalone video records
- `pk_cms_authors_v1` — Authors & editorial desks
- `pk_cms_media_meta_v1` — Media metadata index
- `pk_cms_settings_v1` — Site settings (general, homepage, SEO, social, footer)
- `pk_cms_profile_v1` — Admin profile & UI preferences

### 3.4 Media Blob Storage (`src/services/mediaIndexedDb.ts`)
Uploaded image binaries are stored in IndexedDB (`pradeshik_khabar_media_db`, store `media_blobs`) and referenced by stable tokens (`idb://media-...`).
- `useResolvedMediaUrl(src)` resolves `idb://` tokens to cached `ObjectURL`s and runs normal paths through `resolveAssetUrl()` for production base-path compatibility.
- `EditorialImage` uses `useResolvedMediaUrl` automatically with graceful fallback UI.

---

## 4. Shared Component Patterns

### 4.1 `ActionDropdown` (`src/components/common/ActionDropdown.tsx`)
Portal-rendered WAI-ARIA menu (`role="menu"` / `role="menuitem"`) used across all dashboard tables, grid cards, bulk action bars, and the admin header profile menu.
- Supports `label`, `description`, `icon` (Lucide component or ReactNode), `color` (`default`, `primary`, `success`, `warning`, `danger`, `info`, `muted`), `badge`, `shortcut`, `dividerBefore`, `sectionLabel`, `hidden`, `disabled`, plus `to` (React Router `Link`), `href` (safe external link), or `onClick`.
- Computes fixed viewport coordinates with automatic upward flipping (`placement="auto"`), viewport clamping, scroll/resize tracking, and full keyboard navigation (`ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter`, `Space`, `Escape`, `Tab`).

### 4.2 `SearchSelect` (`src/components/common/SearchSelect.tsx`)
Portal-rendered searchable combobox (`role="combobox"` / `role="listbox"`) used across public search/video filters and all admin forms & table filters.
- Supports Nepali and English keyword search (`keywords`), option descriptions, badges, groups, clear button, and keyboard navigation.

### 4.3 `DataTable` (`src/components/admin/DataTable.tsx`)
Unified table/grid data view used across Dashboard Overview, News, Categories, Videos, Authors, and Media Library.
- Features: search bar, quick-filter tabs with live counts, `SearchSelect` dropdown filters, multi-column sorting, row selection with `ActionDropdown` bulk action menu, declarative `rowActions` or custom `renderActions`, Table/Grid view switcher, responsive mobile cards, and configurable pagination.

### 4.4 `FormDialog` & `ConfirmDialog` (`src/components/admin/`)
- `FormDialog`: Scroll-locked modal with header, scrollable body, sticky footer, Escape/backdrop handling, and nested-modal coordination (e.g., opening `MediaPickerModal` on top of a form dialog).
- `ConfirmDialog`: Standardized destructive-action confirmation modal.

### 4.5 `BrandLogo` (`src/components/BrandLogo.tsx`)
Centralized logo component backed by `src/config/brand.ts`:
- Variants: `primary`, `horizontal`, `compact`, `icon`, `white`
- Sizes: `small`, `medium`, `large`
- Props: `showTagline`, `linkToHome`, `to`, `subtitleOverride`, `customLogoUrl`, `className`

---

## 5. Security & Sanitization (`src/utils/htmlSanitizer.ts`)

1. **`sanitizeEditorialHtml(dirtyHtml)`**: Parses HTML through `DOMParser` and rebuilds output using an explicit allowlist of editorial tags (`p`, `h2`, `h3`, `h4`, `strong`, `em`, `u`, `blockquote`, `ul`, `ol`, `li`, `a`, `img`, `br`, `hr`, `figure`, `figcaption`). Strips `<script>`, `<iframe>`, inline event handlers (`on*`), `style` attributes, and unsafe protocols. Forces `rel="noopener noreferrer"` on `_blank` links.
2. **`isSafeUrl(url, allowRelative)`**: Permits only `http://`, `https://`, optional relative `/`, and `idb://` references; blocks `javascript:`, `data:text/html`, and malformed schemes.
3. **`resolveExternalVideoEmbed(url)`**: Safely extracts YouTube video IDs (`youtube-nocookie.com` embed), Vimeo IDs, direct `.mp4`/`.webm` files, or safe external links.

---

## 6. Asset Bundling Pipeline (`src/config/assets.ts` & `vite.config.ts`)

- Built-in editorial photographs in `src/assets/images/` are imported statically as ES modules so Vite hashes and emits them into `dist/assets/`.
- `withBasePath()` prefixes `/public/*` assets (`logo*.svg`, `favicon.svg`, etc.) with `import.meta.env.BASE_URL`.
- `resolveAssetUrl()` normalizes static imports, legacy `/src/assets/images/...` references (for backwards compatibility with saved JSON backups), `/public` files, `idb://` media tokens, and external HTTPS URLs.
- `toAbsoluteAssetUrl()` converts resolved paths into full absolute URLs for Open Graph, Twitter Card, and JSON-LD metadata.

---

## 7. SEO Engine (`src/utils/seo.ts`)

The `useDocumentSeo()` hook dynamically updates `<head>` on every route transition:
- Document `<title>`, `<meta name="description">`, `<meta name="keywords">`, and `<meta name="robots">` (`index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1` for public pages; `noindex, nofollow` for admin/404; `noindex, follow` for search).
- Canonical `<link rel="canonical">`.
- Open Graph tags (`og:type`, `og:title`, `og:description`, `og:url`, `og:image`, `og:locale="ne_NP"`, plus `article:published_time`, `article:modified_time`, `article:section`, `article:author`, `article:tag` on articles).
- Twitter Card tags (`summary_large_image`).
- Structured data JSON-LD `@graph` combining `NewsMediaOrganization`, `WebSite` (with `SearchAction`), `NewsArticle`, `CollectionPage`, `VideoObject`, `AboutPage`, `ContactPage`, and `BreadcrumbList`.
