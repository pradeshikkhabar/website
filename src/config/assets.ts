const KNOWN_PUBLIC_FILES = new Set([
  "favicon.ico",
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
 * - Prefixes known `/public` brand files with `BASE_URL`
 * - Leaves absolute HTTP(S), data:, blob:, and `/api/media/...` references intact
 * - Returns `""` for removed legacy `/src/assets/images/...` static paths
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

  if (trimmed.startsWith("/src/assets/images/") || trimmed.startsWith("src/assets/images/")) {
    return "";
  }

  const withoutLeadingSlash = trimmed.replace(/^\/+/, "");
  if (LEGACY_LOGO_FILES.has(withoutLeadingSlash)) {
    return withBasePath("logo.jpg");
  }
  if (withoutLeadingSlash === "logo-icon.svg") {
    return withBasePath("logo-icon.png");
  }
  if (withoutLeadingSlash === "favicon.svg") {
    return withBasePath("favicon.ico");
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
