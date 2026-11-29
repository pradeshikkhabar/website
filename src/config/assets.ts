import newsEconomyImg from "../assets/images/news_economy_trade_1795671739112.jpg";
import newsEntertainmentImg from "../assets/images/news_entertainment_culture_1795671743344.jpg";
import newsInternationalImg from "../assets/images/news_international_diplomacy_1795671740623.jpg";
import newsNationalImg from "../assets/images/news_national_infrastructure_1795671740656.jpg";
import newsPoliticsImg from "../assets/images/news_politics_parliament_1795671738206.jpg";
import newsProvinceImg from "../assets/images/news_province_birgunj_1795671737158.jpg";
import newsSocietyImg from "../assets/images/news_society_community_1795671739015.jpg";
import newsSportsImg from "../assets/images/news_sports_cricket_1795671741902.jpg";

/**
 * Statically imported editorial photographs so Vite bundles, fingerprints,
 * and rewrites their URLs cleanly for any deployment base path.
 */
export const EDITORIAL_IMAGES = {
  province: newsProvinceImg,
  politics: newsPoliticsImg,
  economy: newsEconomyImg,
  society: newsSocietyImg,
  national: newsNationalImg,
  international: newsInternationalImg,
  sports: newsSportsImg,
  entertainment: newsEntertainmentImg,
} as const;

export const BUILTIN_EDITORIAL_ASSETS = [
  { label: "Birgunj Ghantaghar (Province)", path: EDITORIAL_IMAGES.province },
  { label: "Parliament Complex (Politics)", path: EDITORIAL_IMAGES.politics },
  { label: "Dry Port Customs (Economy)", path: EDITORIAL_IMAGES.economy },
  { label: "Community Library (Society)", path: EDITORIAL_IMAGES.society },
  { label: "National Highway (National)", path: EDITORIAL_IMAGES.national },
  {
    label: "Diplomatic Summit (International)",
    path: EDITORIAL_IMAGES.international,
  },
  { label: "Cricket Ground (Sports)", path: EDITORIAL_IMAGES.sports },
  {
    label: "Mithila Art Gallery (Culture)",
    path: EDITORIAL_IMAGES.entertainment,
  },
] as const;

/**
 * Backward-compatibility mapping for legacy `/src/assets/images/...` paths
 * that may already be persisted in localStorage or exported JSON backups.
 */
const LEGACY_ASSET_PATH_MAP: Record<string, string> = {
  "/src/assets/images/news_province_birgunj_1795671737158.jpg":
    EDITORIAL_IMAGES.province,
  "/src/assets/images/news_politics_parliament_1795671738206.jpg":
    EDITORIAL_IMAGES.politics,
  "/src/assets/images/news_economy_trade_1795671739112.jpg":
    EDITORIAL_IMAGES.economy,
  "/src/assets/images/news_society_community_1795671739015.jpg":
    EDITORIAL_IMAGES.society,
  "/src/assets/images/news_national_infrastructure_1795671740656.jpg":
    EDITORIAL_IMAGES.national,
  "/src/assets/images/news_international_diplomacy_1795671740623.jpg":
    EDITORIAL_IMAGES.international,
  "/src/assets/images/news_sports_cricket_1795671741902.jpg":
    EDITORIAL_IMAGES.sports,
  "/src/assets/images/news_entertainment_culture_1795671743344.jpg":
    EDITORIAL_IMAGES.entertainment,
};

const KNOWN_PUBLIC_FILES = new Set([
  "favicon.png",
  "logo.jpg",
  "logo-icon.png",
  "robots.txt",
  "sitemap.xml",
  "site.webmanifest",
]);

const LEGACY_LOGO_FILES = new Set([
  "logo.svg",
  "logo-horizontal.svg",
  "logo-white.svg",
]);

/**
 * Prefixes a file from `/public` with Vite's configured `BASE_URL` so it
 * resolves properly both at domain root (`/`) and under a subpath (`/portal/`).
 */
export function withBasePath(relativePath: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const cleanRelative = relativePath.replace(/^\/+/, "");
  return `${normalizedBase}${cleanRelative}`;
}

/**
 * Normalizes any stored asset reference into a production-safe URL:
 * - Maps legacy `/src/assets/images/...` references to Vite-bundled URLs
 * - Prefixes known `/public` brand files with `BASE_URL`
 * - Leaves absolute HTTP(S), data:, and blob: references intact
 */
export function resolveAssetUrl(src: string | undefined): string {
  if (!src) return "";
  const trimmed = src.trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  const normalizedKey = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (normalizedKey in LEGACY_ASSET_PATH_MAP) {
    return LEGACY_ASSET_PATH_MAP[normalizedKey];
  }

  const withoutLeadingSlash = trimmed.replace(/^\/+/, "");
  if (LEGACY_LOGO_FILES.has(withoutLeadingSlash)) {
    return withBasePath("logo.jpg");
  }
  if (withoutLeadingSlash === "logo-icon.svg") {
    return withBasePath("logo-icon.png");
  }
  if (withoutLeadingSlash === "favicon.svg") {
    return withBasePath("favicon.png");
  }
  if (KNOWN_PUBLIC_FILES.has(withoutLeadingSlash)) {
    return withBasePath(withoutLeadingSlash);
  }

  return trimmed;
}

export function useResolvedMediaUrl(src: string | undefined): string {
  return resolveAssetUrl(src);
}

/**
 * Resolves an asset path to a full absolute URL suitable for Open Graph,
 * Twitter Card, and Schema.org JSON-LD metadata.
 */
export function toAbsoluteAssetUrl(src: string | undefined): string {
  const resolved = resolveAssetUrl(src);
  if (!resolved || resolved.startsWith("blob:")) {
    return "";
  }
  if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
    return resolved;
  }
  if (typeof window === "undefined") {
    return resolved;
  }
  try {
    return new URL(resolved, window.location.href).href;
  } catch {
    return resolved;
  }
}
