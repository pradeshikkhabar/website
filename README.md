# प्रदेशिक खबर — PRADESHIK KHABAR

> **सत्य, तथ्य र निष्पक्षताको आवाज।**  
> **NEWS • MEDIA • INFORMATION**  
> Operated by **Pradeshik Khabar Private Limited** · Birgunj, Parsa, Nepal

Pradeshik Khabar is a production-ready Nepali digital news portal and integrated editorial content management dashboard built with React, TypeScript, Tailwind CSS, Redux Toolkit, and Vite.

---

## Documentation Index

| Document | Description |
| --- | --- |
| [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) | Functional & non-functional requirements, editorial guidelines, brand identity rules, and UX standards. |
| [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md) | Frontend architecture, routing, state management, shared UI components, SEO engine, and asset pipeline. |
| [`docs/API.md`](docs/API.md) | Public REST API contract (RTK Query), TypeScript data schemas, and recommended Admin backend API specification. |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production build instructions, `dist/` hosting configurations (Vercel, Netlify, Apache/cPanel, Nginx), and go-live checklist. |

---

## Key Features

### Public News Portal
- **Editorial Homepage**: Breaking news ticker, hero lead story, featured stories strip, latest news timeline, most-read rankings, and dynamic category blocks.
- **Dynamic Category Routing**: Single dynamic `/category/:type` route automatically synced with active CMS categories.
- **Nepali Article Reader**: Clean Devanagari typography, adjustable font size, estimated reading time, sanitized rich HTML body, social sharing (Facebook, X, WhatsApp, copy link), related articles, and previous/next navigation.
- **Search & Video Hub**: Full-text search with category filtering (`/search`) and embedded video reports supporting YouTube, Vimeo, and direct MP4/WebM streams (`/videos`).
- **Institutional & Legal Pages**: About Us (`/about`), Contact (`/contact`), Privacy Policy (`/privacy-policy`), and Terms & Conditions (`/terms-and-conditions`) with interactive tables of contents and print support.
- **SEO & Structured Data**: Per-route canonical URLs, Open Graph and Twitter cards, `NewsArticle` / `NewsMediaOrganization` / `VideoObject` / `BreadcrumbList` Schema.org JSON-LD `@graph`, `robots.txt`, `sitemap.xml`, and `site.webmanifest`.

### Admin Editorial Dashboard (`/admin`)
- **Code-Split Workspace**: Lazy-loaded separately from the public portal so readers never download admin bundles.
- **Dashboard Overview**: Live KPI metrics, quick actions, recent articles table, and top-viewed stories.
- **News Management & Rich Text Editor**: Full CRUD, publish/draft/unpublish workflow, bulk actions, featured & breaking flags, SEO metadata fields, media picker, and live newspaper preview.
- **Dynamic Categories, Videos & Authors**: Dialog-based create/update forms (`FormDialog`), category reassignment on delete, external video embed previews, and author directory management.
- **Media Library**: Image upload, metadata/alt-text editing, grid/table view toggle, and reusable picker across articles, videos, authors, and settings.
- **Settings, Branding & Backup**: Live logo variation preview, homepage/SEO/social/footer configuration, JSON export/import backup bundle, and admin profile preferences.
- **Shared UI System**: Reusable `DataTable`, `SearchSelect`, `ActionDropdown`, `FormDialog`, `ConfirmDialog`, and `BrandLogo` components used consistently across the platform.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI Framework | React 19 + TypeScript 7 |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Routing | React Router v7 |
| State & Data Fetching | Redux Toolkit + RTK Query |
| Animations | Motion (`motion/react`) |
| Icons | Lucide React |
| Client Persistence | Web Storage + IndexedDB (for uploaded media blobs) |

---

## Quick Start

### Prerequisites
- Node.js `>= 20` (or Bun)
- npm / bun

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and adjust values as needed:
```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `""` | Base URL of your live backend REST API (e.g. `https://api.pradeshikkhabar.com`). |
| `VITE_USE_DEMO_DATA` | `"true"` | Set to `"false"` when connected to a live backend API. |
| `VITE_BASE_PATH` | `"/"` | Public base path for deployment (`"/"` for root domain or `"/subpath/"` for subfolder hosting). |

### 3. Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server on `http://localhost:3000`. |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`). |
| `npm run build` | Builds the optimized production bundle into `dist/`. |
| `npm run preview` | Serves the built `dist/` folder locally for production verification. |
| `npm run clean` | Removes the `dist/` build directory. |

---

## Project Structure

```text
├── docs/                       # Detailed project documentation
│   ├── API.md                  # REST API & schema reference
│   ├── DEPLOYMENT.md           # Production build & hosting guide
│   ├── IMPLEMENTATION.md       # Architecture & component guide
│   └── REQUIREMENTS.md         # Product & technical requirements
├── public/                     # Static public assets copied verbatim to dist/
│   ├── .htaccess               # Apache/cPanel SPA routing & caching rules
│   ├── _redirects              # Netlify/Cloudflare Pages SPA fallback
│   ├── favicon.svg             # Browser favicon
│   ├── logo.svg                # Primary editorial logo
│   ├── logo-horizontal.svg     # Header horizontal logo
│   ├── logo-icon.svg           # Symbol-only mark
│   ├── logo-white.svg          # White logo for dark backgrounds
│   ├── robots.txt              # Search crawler directives
│   ├── site.webmanifest        # Web app manifest
│   └── sitemap.xml             # Public route sitemap
├── src/
│   ├── assets/images/          # Bundled editorial photography
│   ├── components/
│   │   ├── BrandLogo.tsx       # Centralized multi-variant brand logo component
│   │   ├── admin/              # AdminLayout, DataTable, FormDialog, ConfirmDialog, RichTextEditor, MediaPickerModal
│   │   ├── common/             # ActionDropdown, SearchSelect, EditorialImage, NewsCard, SectionHeader, StateFeedback
│   │   ├── layout/             # Public Header, Footer, BreakingTicker, Layout
│   │   └── legal/              # LegalDocumentLayout
│   ├── config/                 # brand.ts, assets.ts, categories.ts, mockCredentials.ts
│   ├── context/                # AuthContext.tsx
│   ├── data/                   # Initial article seed & client API resolver
│   ├── pages/                  # Public pages & lazy-loaded admin/ pages
│   ├── services/               # newsApi.ts (RTK Query), localStorageService.ts, mediaIndexedDb.ts
│   ├── store/                  # Redux store, cmsSlice.ts, typed hooks
│   ├── types/                  # news.ts, cms.ts
│   └── utils/                  # seo.ts, htmlSanitizer.ts, nepaliDate.ts, motionConfig.ts, authUtils.ts
├── index.html                  # HTML entry point with baseline SEO & Devanagari fonts
├── vercel.json                 # Vercel SPA rewrites & cache headers
└── vite.config.ts              # Vite build, base path, and asset pipeline configuration
```

---

## License & Ownership

© Pradeshik Khabar Private Limited. All rights reserved.  
Contact: `info.pradeshikkhabar@gmail.com` · Birgunj, Parsa, Nepal.
