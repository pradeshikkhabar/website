# API Reference & Backend Integration Guide — Pradeshik Khabar

Pradeshik Khabar uses **RTK Query** (`src/services/newsApi.ts`) for all public portal data fetching. It is designed to connect seamlessly to a REST API backend with zero UI changes.

---

## 1. Connecting to a Live Backend

Configure `.env` (or your hosting provider's build environment variables):

```bash
VITE_API_BASE_URL="https://api.pradeshikkhabar.com"
VITE_USE_DEMO_DATA="false"
```

### Runtime Resolution Behavior
- When `VITE_API_BASE_URL` is set **and** `VITE_USE_DEMO_DATA` is `"false"`, `newsApi` sends HTTP `GET` requests with `Accept: application/json` to `${VITE_API_BASE_URL}/api/...`.
- When `VITE_API_BASE_URL` is empty (or `VITE_USE_DEMO_DATA="true"`), requests are resolved transparently by the client-side data provider (`src/data/demoApiService.ts`) backed by the CMS store.

---

## 2. Public Portal REST API Contract (Implemented in `newsApi.ts`)

All endpoints return JSON (`Content-Type: application/json`).

### 2.1 Latest News
- **Endpoint**: `GET /api/news/latest`
- **Query Parameters**:
  - `page` (number, default `1`)
  - `limit` (number, default `10`)
- **Hook**: `useGetLatestNewsQuery({ page, limit })`
- **Response**: `PaginatedNewsResponse` (published articles sorted by `publishedAt` descending)

### 2.2 Featured News
- **Endpoint**: `GET /api/news/featured`
- **Hook**: `useGetFeaturedNewsQuery()`
- **Response**: `PaginatedNewsResponse` (published articles where `isFeatured === true`)

### 2.3 Breaking News
- **Endpoint**: `GET /api/news/breaking`
- **Hook**: `useGetBreakingNewsQuery()`
- **Response**: `PaginatedNewsResponse` (published articles where `isBreaking === true`)

### 2.4 Most Read News
- **Endpoint**: `GET /api/news/most-read`
- **Query Parameters**:
  - `limit` (number, default `5`)
- **Hook**: `useGetMostReadNewsQuery(limit)`
- **Response**: `PaginatedNewsResponse` (published articles sorted by `views` descending)

### 2.5 Category News
- **Endpoint**: `GET /api/news/category/:type`
- **Path Parameters**:
  - `type` — Category slug (e.g. `province`, `politics`, `economy`, `national`, `society`, `international`, `sports`, `entertainment`, or any custom slug)
- **Query Parameters**:
  - `page` (number, default `1`)
  - `limit` (number, default `12`)
- **Hook**: `useGetCategoryNewsQuery({ type, page, limit })`
- **Response**: `PaginatedNewsResponse`
- **Error (`404`)**: Returned when category slug does not exist.

### 2.6 Article Detail by Slug
- **Endpoint**: `GET /api/news/article/:slug`
- **Path Parameters**:
  - `slug` — Unique URL-safe article slug
- **Hook**: `useGetArticleBySlugQuery(slug)`
- **Response**: `ArticleDetailResponse`
- **Error (`404`)**: Returned when no published article matches `:slug`.

### 2.7 Search News
- **Endpoint**: `GET /api/news/search`
- **Query Parameters**:
  - `q` (string, required search term)
  - `category` (string, optional, default `"all"`)
  - `page` (number, default `1`)
  - `limit` (number, default `12`)
- **Hook**: `useSearchNewsQuery({ q, category, page, limit })`
- **Response**: `PaginatedNewsResponse`

### 2.8 Video News
- **Endpoint**: `GET /api/news/videos`
- **Query Parameters**:
  - `page` (number, default `1`)
  - `limit` (number, default `12`)
- **Hook**: `useGetVideoNewsQuery({ page, limit })`
- **Response**: `PaginatedNewsResponse` (published video reports)

---

## 3. Response Schemas & Data Models

### 3.1 `NewsArticle` (`src/types/news.ts`)

```json
{
  "id": "pk-prov-01",
  "title": "वीरगञ्ज–पर्सा सहरी पूर्वाधार र ट्राफिक व्यवस्थापनका लागि एकीकृत गुरुयोजनाको आवश्यकता",
  "englishTitle": "Integrated Masterplan for Birgunj-Parsa Urban Infrastructure",
  "slug": "birgunj-parsa-urban-infrastructure-planning",
  "summary": "व्यापारिक केन्द्रका रूपमा परिचित वीरगञ्जमा बढ्दो सहरीकरणसँगै सडक विस्तार...",
  "content": [
    "पहिलो अनुच्छेद...",
    "दोस्रो अनुच्छेद..."
  ],
  "contentHtml": "<p>पहिलो अनुच्छेद...</p><p>दोस्रो अनुच्छेद...</p>",
  "category": "province",
  "featuredImage": "https://cdn.pradeshikkhabar.com/images/birgunj.jpg",
  "imageCaption": "वीरगञ्जको प्रमुख सहरी क्षेत्र र घण्टाघर आसपासको बिहानी दृश्य।",
  "author": "प्रदेशिक खबर डेस्क",
  "authorId": "author-desk",
  "publishedAt": "2026-11-25T07:15:00+05:45",
  "updatedAt": "2026-11-25T08:00:00+05:45",
  "isFeatured": true,
  "isBreaking": true,
  "isPublished": true,
  "status": "published",
  "isVideo": false,
  "videoUrl": "",
  "videoDuration": "04:15",
  "tags": ["वीरगञ्ज", "पर्सा", "सहरी पूर्वाधार"],
  "views": 4820,
  "seoTitle": "वीरगञ्ज–पर्सा सहरी पूर्वाधार गुरुयोजना | प्रदेशिक खबर",
  "seoDescription": "वीरगञ्ज र पर्सा क्षेत्रमा व्यवस्थित सहरी पूर्वाधारबारे समाचार।"
}
```

### 3.2 `PaginatedNewsResponse`

```json
{
  "items": [ /* NewsArticle[] */ ],
  "page": 1,
  "limit": 12,
  "total": 42,
  "totalPages": 4,
  "hasMore": true,
  "isDemoMode": false
}
```

### 3.3 `ArticleDetailResponse`

```json
{
  "article": { /* NewsArticle */ },
  "related": [ /* NewsArticle[] (up to 4 items from same category) */ ],
  "previous": {
    "id": "pk-prov-02",
    "title": "Previous article title",
    "slug": "previous-article-slug",
    "category": "province"
  },
  "next": {
    "id": "pk-pol-01",
    "title": "Next article title",
    "slug": "next-article-slug",
    "category": "politics"
  },
  "isDemoMode": false
}
```

### 3.4 Standard Error Response

```json
{
  "message": "समाचार फेला परेन।",
  "code": "ARTICLE_NOT_FOUND"
}
```

| HTTP Status | Meaning |
| --- | --- |
| `400` | Invalid query parameter or payload validation failure |
| `401` | Unauthenticated admin request |
| `403` | Insufficient role permissions |
| `404` | Article, category, or resource not found |
| `409` | Duplicate unique slug |
| `500` | Internal server error |

---

## 4. Recommended Admin Backend API Specification

When transitioning the Admin CMS dashboard from client-side persistence (`src/store/cmsSlice.ts`) to a live server + database, implement the following REST endpoints protected by server-verified authentication (`HttpOnly` session cookies or `Authorization: Bearer <token>`):

### 4.1 Authentication
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Authenticate credentials (`identifier`, `password`, `rememberMe`) and issue session token/cookie. |
| `POST` | `/api/auth/logout` | Invalidate active session/refresh token. |
| `GET` | `/api/auth/me` | Return authenticated admin user profile and role. |

### 4.2 Articles
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/admin/articles` | List all articles (including drafts & unpublished) with filter/search/pagination. |
| `POST` | `/api/admin/articles` | Create article (`NewsArticle` payload; sanitize HTML server-side too). |
| `GET` | `/api/admin/articles/:id` | Fetch single article for editing. |
| `PUT` | `/api/admin/articles/:id` | Update article fields & SEO metadata. |
| `PATCH` | `/api/admin/articles/:id/status` | Change status (`published` \| `draft` \| `unpublished`). |
| `DELETE` | `/api/admin/articles/:id` | Permanently delete article. |

### 4.3 Categories, Videos, Authors, Media & Settings
| Resource | Endpoints |
| --- | --- |
| **Categories** | `GET /api/admin/categories`, `POST /api/admin/categories`, `PUT /api/admin/categories/:id`, `DELETE /api/admin/categories/:id?reassignToSlug=...` |
| **Videos** | `GET /api/admin/videos`, `POST /api/admin/videos`, `PUT /api/admin/videos/:id`, `DELETE /api/admin/videos/:id` |
| **Authors** | `GET /api/admin/authors`, `POST /api/admin/authors`, `PUT /api/admin/authors/:id`, `DELETE /api/admin/authors/:id` |
| **Media** | `GET /api/admin/media`, `POST /api/admin/media` (`multipart/form-data` returning CDN URL + `MediaMetaRecord`), `PATCH /api/admin/media/:id` (alt text), `DELETE /api/admin/media/:id` |
| **Settings** | `GET /api/settings`, `PUT /api/admin/settings` (`WebsiteSettings`) |
| **Backup** | `GET /api/admin/backup/export`, `POST /api/admin/backup/import` (`PortalBackupBundle`) |

---

## 5. CORS & Caching Recommendations

- **CORS**: Allow your production frontend origin (e.g., `https://pradeshikkhabar.com`) with `GET, POST, PUT, PATCH, DELETE, OPTIONS` and `Authorization, Content-Type, Accept` headers.
- **Public GET Caching**: Set `Cache-Control: public, max-age=60, stale-while-revalidate=300` on public news list endpoints and `no-store` on `/api/admin/*` and `/api/auth/*`.
- **RTK Query Cache**: `newsApi` currently caches unused public query results for `300` seconds (`keepUnusedDataFor: 300`).
