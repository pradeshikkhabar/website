import { useEffect } from 'react';
import { toAbsoluteAssetUrl } from '../config/assets';
import { BRAND } from '../config/brand';

export interface ArticleSeoMeta {
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  author?: string;
  tags?: string[];
}

export interface SeoConfig {
  title: string;
  description: string;
  type?: 'website' | 'article';
  image?: string;
  imageAlt?: string;
  keywords?: string | string[];
  noIndex?: boolean;
  article?: ArticleSeoMeta;
  structuredData?:
    | Record<string, unknown>
    | Record<string, unknown>[]
    | null;
}

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_ROBOTS = 'noindex, nofollow';
const ARTICLE_TAG_SELECTOR = 'meta[data-pk-article-meta="true"]';

function upsertMeta(
  attr: 'name' | 'property',
  key: string,
  content: string,
  isArticleMeta = false
): void {
  let element = document.head.querySelector(
    `meta[${attr}="${key}"]`
  ) as HTMLMetaElement | null;
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  if (isArticleMeta) {
    element.setAttribute('data-pk-article-meta', 'true');
  }
  element.setAttribute('content', content);
}

function removeMeta(attr: 'name' | 'property', key: string): void {
  const element = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (element) {
    element.remove();
  }
}

function clearArticleMetaTags(): void {
  document.head
    .querySelectorAll(ARTICLE_TAG_SELECTOR)
    .forEach((node) => node.remove());
}

function upsertCanonical(href: string | null): void {
  const existing = document.head.querySelector(
    'link[rel="canonical"]'
  ) as HTMLLinkElement | null;
  if (!href) {
    existing?.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('href', href);
    return;
  }
  const link = document.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  document.head.appendChild(link);
}

/**
 * Returns the site's base URL including Vite's configured `BASE_URL`
 * (e.g. `https://example.com` or `https://example.com/portal`).
 */
export function getSiteBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase =
    base === '/' || base === './' ? '' : `/${base.replace(/^\/+|\/+$/g, '')}`;
  return `${window.location.origin}${normalizedBase}`;
}

/**
 * Resolves a route path (e.g. `/category/politics`) into a full absolute URL
 * respecting the current origin and Vite `BASE_URL`.
 */
export function buildAbsoluteRouteUrl(routePath: string): string {
  const baseUrl = getSiteBaseUrl();
  const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
  if (!baseUrl) return cleanPath;
  return cleanPath === '/' ? `${baseUrl}/` : `${baseUrl}${cleanPath}`;
}

/**
 * Reusable Schema.org `NewsMediaOrganization` entity for JSON-LD `@graph`.
 */
export function buildOrganizationSchema(options?: {
  email?: string;
  location?: string;
  sameAs?: string[];
}): Record<string, unknown> {
  const siteUrl = getSiteBaseUrl();
  const logoUrl = toAbsoluteAssetUrl(BRAND.logos.icon);
  const sameAs = (options?.sameAs ?? []).filter((url) =>
    Boolean(url && /^https?:\/\//i.test(url))
  );

  return {
    '@type': 'NewsMediaOrganization',
    ...(siteUrl ? { '@id': `${siteUrl}/#organization`, url: `${siteUrl}/` } : {}),
    name: BRAND.company,
    alternateName: [BRAND.nepaliName, BRAND.englishName],
    slogan: BRAND.tagline,
    description: BRAND.positioning,
    email: options?.email || BRAND.email,
    ...(logoUrl
      ? {
          logo: {
            '@type': 'ImageObject',
            url: logoUrl,
            width: 512,
            height: 512,
          },
        }
      : {}),
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Birgunj',
      addressRegion: 'Parsa, Madhesh Province',
      addressCountry: 'NP',
    },
    areaServed: {
      '@type': 'Country',
      name: 'Nepal',
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

/**
 * Reusable Schema.org `BreadcrumbList` entity for rich breadcrumb search snippets.
 */
export function buildBreadcrumbSchema(
  items: { name: string; path: string }[]
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteRouteUrl(item.path),
    })),
  };
}

export function useDocumentSeo({
  title,
  description,
  type = 'website',
  image,
  imageAlt,
  keywords,
  noIndex = false,
  article,
  structuredData,
}: SeoConfig): void {
  const serializedKeywords = Array.isArray(keywords)
    ? keywords.filter(Boolean).join(', ')
    : (keywords ?? '').trim();
  const serializedArticle = article ? JSON.stringify(article) : '';
  const serializedStructuredData = structuredData
    ? JSON.stringify(structuredData)
    : '';

  useEffect(() => {
    const fullTitle = title || `${BRAND.nepaliName} | ${BRAND.englishName}`;
    const cleanDescription = description.trim();
    document.title = fullTitle;

    const currentUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';

    upsertMeta('name', 'description', cleanDescription);
    upsertMeta('name', 'robots', noIndex ? NOINDEX_ROBOTS : DEFAULT_ROBOTS);

    if (serializedKeywords) {
      upsertMeta('name', 'keywords', serializedKeywords);
    } else {
      removeMeta('name', 'keywords');
    }

    // OpenGraph tags
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', cleanDescription);
    upsertMeta('property', 'og:type', type);
    upsertMeta(
      'property',
      'og:site_name',
      `${BRAND.englishName} – ${BRAND.nepaliName}`
    );
    upsertMeta('property', 'og:locale', 'ne_NP');
    upsertMeta('property', 'og:locale:alternate', 'en_US');

    if (currentUrl) {
      upsertMeta('property', 'og:url', currentUrl);
      upsertCanonical(noIndex ? null : currentUrl);
    }

    const resolvedImage =
      toAbsoluteAssetUrl(image) || toAbsoluteAssetUrl(BRAND.logos.primary);
    const resolvedImageAlt =
      imageAlt?.trim() || `${BRAND.nepaliName} (${BRAND.englishName}) — ${BRAND.tagline}`;

    if (resolvedImage) {
      upsertMeta('property', 'og:image', resolvedImage);
      upsertMeta('property', 'og:image:alt', resolvedImageAlt);
      upsertMeta('name', 'twitter:image', resolvedImage);
      upsertMeta('name', 'twitter:image:alt', resolvedImageAlt);
    }

    // Twitter / X Card tags
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', cleanDescription);

    // Article-specific OpenGraph tags (cleaned up on every navigation)
    clearArticleMetaTags();
    if (type === 'article' && serializedArticle) {
      const parsedArticle = JSON.parse(serializedArticle) as ArticleSeoMeta;
      if (parsedArticle.publishedTime) {
        upsertMeta(
          'property',
          'article:published_time',
          parsedArticle.publishedTime,
          true
        );
      }
      if (parsedArticle.modifiedTime) {
        upsertMeta(
          'property',
          'article:modified_time',
          parsedArticle.modifiedTime,
          true
        );
      }
      if (parsedArticle.section) {
        upsertMeta('property', 'article:section', parsedArticle.section, true);
      }
      if (parsedArticle.author) {
        upsertMeta('property', 'article:author', parsedArticle.author, true);
      }
      if (parsedArticle.tags?.length) {
        parsedArticle.tags.forEach((tag) => {
          if (!tag.trim()) return;
          const meta = document.createElement('meta');
          meta.setAttribute('property', 'article:tag');
          meta.setAttribute('content', tag.trim());
          meta.setAttribute('data-pk-article-meta', 'true');
          document.head.appendChild(meta);
        });
      }
    }

    // Structured data (JSON-LD) supporting single schema or @graph array
    const scriptId = 'pk-dynamic-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (existingScript) {
      existingScript.remove();
    }

    if (serializedStructuredData) {
      const parsedData = JSON.parse(serializedStructuredData) as
        | Record<string, unknown>
        | Record<string, unknown>[];
      const payload = Array.isArray(parsedData)
        ? {
            '@context': 'https://schema.org',
            '@graph': parsedData.map((entry) => {
              const { '@context': _ignored, ...rest } = entry;
              return rest;
            }),
          }
        : parsedData;

      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(payload);
      document.head.appendChild(script);
    }

    return () => {
      clearArticleMetaTags();
      const activeScript = document.getElementById(scriptId);
      if (activeScript) {
        activeScript.remove();
      }
    };
  }, [
    title,
    description,
    type,
    image,
    imageAlt,
    serializedKeywords,
    noIndex,
    serializedArticle,
    serializedStructuredData,
  ]);
}
