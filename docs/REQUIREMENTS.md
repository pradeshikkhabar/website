# Requirements Specification — Pradeshik Khabar

This document defines the functional, editorial, branding, UI/UX, and non-functional requirements for the **Pradeshik Khabar** (`प्रदेशिक खबर`) digital news portal and editorial admin dashboard.

---

## 1. Brand & Editorial Identity Requirements

| Attribute | Official Specification |
| --- | --- |
| Nepali Name | `प्रदेशिक खबर` |
| English Name | `PRADESHIK KHABAR` |
| Descriptor | `NEWS • MEDIA • INFORMATION` |
| Tagline | `सत्य, तथ्य र निष्पक्षताको आवाज।` |
| Legal Publisher | `Pradeshik Khabar Private Limited` (`प्रदेशिक खबर प्रा.लि.`) |
| Headquarters | `Birgunj, Parsa, Nepal` (`वीरगञ्ज, पर्सा, नेपाल`) |
| Official Email | `info.pradeshikkhabar@gmail.com` |
| Primary Brand Color | Deep News Red (`#C8102E` / `#C62828`) |
| Secondary Brand Color | Charcoal Black (`#202124`) |
| Surface Palette | White (`#FFFFFF`), Light Neutral (`#F5F6F7` / `#F3F4F6`), Hairline Border (`#E5E5E5`) |

### Logo System Requirements
- Provide crisp, scalable SVG assets in `public/`:
  - `logo.svg` (Primary stacked/editorial lockup)
  - `logo-horizontal.svg` (Desktop header)
  - `logo-icon.svg` (Symbol-only mark / collapsed sidebar / mobile)
  - `logo-white.svg` (Dark footer & dark backgrounds)
  - `favicon.svg` (Browser tab & bookmarks)
- All logo placements must render through the single reusable `BrandLogo` component (`src/components/BrandLogo.tsx`) with zero stretching, cropping, or layout overflow across breakpoints.

---

## 2. Public News Portal — Functional Requirements

### 2.1 Navigation & Masthead
- Responsive desktop & mobile navigation bar displaying active categories dynamically from CMS configuration.
- Breaking news ticker banner when breaking stories exist and breaking news is enabled in settings.
- Live Nepali date display in masthead, quick search bar, and direct links to Videos and institutional pages.

### 2.2 Homepage (`/`)
- Lead hero story with prominent Devanagari headline, summary deck, image, category label, and relative/formatted timestamp.
- Secondary featured stories strip and latest news feed.
- "Most Read" (लोकप्रिय समाचार) ranked sidebar.
- Configurable category sections displaying the configured number of articles per section (`articlesPerSection`).

### 2.3 Category Pages (`/category/:type`)
- Single dynamic route serving both default categories (`province`, `politics`, `economy`, `national`, `society`, `international`, `sports`, `entertainment`) and any newly created admin categories.
- Category header with Nepali & English names, description, breadcrumb navigation, paginated article list, and dynamic SEO metadata.

### 2.4 Article Detail Page (`/news/:slug`)
- Full Nepali headline, summary deck, author byline, publication/update dates, estimated Nepali reading time, and view counter.
- Reader font-size adjustment controls (`A-` / `A` / `A+`).
- Sanitized rich HTML rendering supporting headings, paragraphs, blockquotes, lists, links, and inline images.
- Social sharing controls (Facebook, X, WhatsApp, Copy URL) and print-friendly styling.
- Related articles within the same category plus Previous/Next article navigation.

### 2.5 Search (`/search`)
- Keyword search across Nepali/English titles, summaries, body text, authors, and tags.
- Category filter powered by the shared `SearchSelect` component with URL query parameter synchronization (`?q=...&category=...`).
- Marked `noindex, follow` for search engines to avoid thin index bloat.

### 2.6 Video Hub (`/videos`)
- Embedded playback for YouTube, Vimeo, and direct MP4/WebM links, plus safe external-link handling.
- Category filter, duration labels, and Schema.org `VideoObject` structured data.

### 2.7 Institutional & Legal Pages
- **About Us (`/about`)**: Publisher overview, editorial mission, active category directory, and institutional facts card.
- **Contact (`/contact`)**: Official email, office location, editorial/corrections contact guidance, and validated inquiry form.
- **Privacy Policy (`/privacy-policy`)** & **Terms & Conditions (`/terms-and-conditions`)**: Comprehensive Nepali & English-titled legal sections, executive Key Highlights summary box, interactive desktop/mobile table of contents, and print button.

---

## 3. Admin CMS Dashboard — Functional Requirements

### 3.1 Authentication & Access Control (`/admin/login`, `/admin/*`)
- Protected admin route group requiring an active authenticated session.
- Remember-me persistence option (persistent vs. session-scoped storage).
- Clean logout flow clearing active session state and redirecting to `/admin/login`.
- Note: Client-side auth is designed to be swapped directly with a server-issued JWT/HttpOnly cookie flow when connecting a live backend (see `docs/API.md`).

### 3.2 Dashboard Overview (`/admin`)
- KPI cards for Total Articles, Published Live, Draft/Unpublished, and Total Views, plus inventory counters for Categories, Videos, and Authors.
- Quick action links to create articles, manage news, upload media, and manage categories.
- Recent News table (with quick `ActionDropdown` row controls) and Popular News leaderboard.

### 3.3 News Management (`/admin/news`, `/admin/news/create`, `/admin/news/edit/:id`)
- Tabbed filtering (`All`, `Published`, `Drafts`, `Unpublished`, `Featured`, `Breaking`), category filter (`SearchSelect`), full-text search, sorting, pagination, and multi-select bulk actions (`Publish`, `Unpublish`, `Delete`).
- Rich text editor (`RichTextEditor`) with live word count, reading-time estimation, HTML sanitization, featured image picker, SEO title/description counters, scheduling date/time, and live newspaper preview modal.
- Unsaved-changes browser and dialog guards (`beforeunload` + `ConfirmDialog`).

### 3.4 Categories, Videos & Authors Management
- **Categories (`/admin/categories`)**: Dialog-based create/edit (`FormDialog`), active navigation toggle, unique slug enforcement, and safe deletion requiring article reassignment when articles belong to the deleted category.
- **Videos (`/admin/videos`)**: Dialog-based create/edit, live YouTube/Vimeo/MP4 embed preview, publish/draft toggle, and Table + Grid view toggle.
- **Authors (`/admin/authors`)**: Dialog-based create/edit with avatar picker, biography, designation, validated social links, article counts, and automatic byline syncing across linked articles.

### 3.5 Media Library (`/admin/media`)
- Multi-image upload (JPG, PNG, WebP, GIF) stored cleanly with metadata (name, size, MIME type, alt text, upload date).
- Grid and Table views, file-type filter tabs, alt-text editor dialog, reference copy action, and single/bulk delete.
- Shared `MediaPickerModal` accessible from Article Editor, Videos, Authors, Settings, and Profile.

### 3.6 Settings & Profile (`/admin/settings`, `/admin/profile`)
- Tabbed website configuration: General & Branding (with live multi-variant logo preview), Homepage layout, SEO defaults, Social links, Footer copy, and Backup/Restore (JSON export/import + reset to defaults).
- Admin profile customization: display name, avatar, contact email, and UI preferences (compact tables, collapsed sidebar, Nepali vs. English dates).

---

## 4. Shared UI Component Requirements

| Component | Path | Requirements |
| --- | --- | --- |
| `DataTable` | `src/components/admin/DataTable.tsx` | Search, tabs, `SearchSelect` filters, column sorting, pagination, bulk selection + `ActionDropdown`, Table/Grid view switcher, and responsive mobile cards. |
| `SearchSelect` | `src/components/common/SearchSelect.tsx` | Searchable combobox, portal positioning (never clipped in scroll containers/dialogs), keyboard navigation, grouping, badges, and clear button. |
| `ActionDropdown` | `src/components/common/ActionDropdown.tsx` | Label, description, color tone (`default`, `primary`, `success`, `warning`, `danger`, `info`, `muted`), icon, badges, dividers, React Router `Link`/external `href`/`onClick`, portal auto-flip positioning, and WAI-ARIA keyboard support. |
| `FormDialog` | `src/components/admin/FormDialog.tsx` | Accessible modal dialog for create/edit forms with sticky header/footer, backdrop/Escape close controls, and nested modal coordination. |
| `ConfirmDialog` | `src/components/admin/ConfirmDialog.tsx` | Standardized confirmation modal for destructive actions (deletes, discards, resets). |
| `BrandLogo` | `src/components/BrandLogo.tsx` | Centralized logo renderer supporting `primary`, `horizontal`, `compact`, `icon`, and `white` variants. |

---

## 5. Non-Functional Requirements

- **Performance**: Admin dashboard routes are lazy-loaded via `React.lazy` + `Suspense`; static images are fingerprinted by Vite; images use lazy loading and explicit aspect ratios to prevent Cumulative Layout Shift (CLS).
- **Security**: All rich HTML rendered via `dangerouslySetInnerHTML` passes through `sanitizeEditorialHtml()` (DOM allowlist stripping scripts, iframes, event handlers, and `javascript:` URLs). External URLs are validated with `isSafeUrl()`.
- **Accessibility**: Semantic landmarks (`header`, `nav`, `main`, `article`, `aside`, `footer`), ARIA roles (`combobox`, `listbox`, `menu`, `menuitem`, `dialog`), keyboard navigation, and accessible focus rings.
- **SEO**: Dynamic title, meta description, canonical URL, Open Graph, Twitter Card, and Schema.org `@graph` JSON-LD on every public page; admin, search, and 404 routes enforce `noindex`.
- **Deployment Portability**: Works seamlessly from a static `dist/` build at either domain root (`/`) or any configured subpath (`VITE_BASE_PATH`).
