# Deployment & Production Guide — Pradeshik Khabar

This guide covers building the production `dist/` bundle, hosting on static platforms or traditional web servers, configuring environment variables, and completing the pre-launch SEO and security checklist.

---

## 1. Building for Production

### Root Domain Deployment (e.g., `https://pradeshikkhabar.com`)
```bash
npm ci
npm run lint
npm run build
```

### Subpath Deployment (e.g., `https://example.com/pradeshik-khabar/`)
Set `VITE_BASE_PATH` with both leading and trailing slashes before building:
```bash
VITE_BASE_PATH="/pradeshik-khabar/" npm run build
```
Vite automatically rewrites bundled assets, `/public` logos (`withBasePath()`), and React Router's `basename` to match `VITE_BASE_PATH`.

### Local Production Preview
Verify the built `dist/` folder before uploading:
```bash
npm run preview
```

---

## 2. Hosting Configurations Included

Because Pradeshik Khabar uses client-side routing (`BrowserRouter`), your host must serve `index.html` for all non-file routes so direct visits to `/category/province`, `/news/...`, or `/admin` never return `404`.

### 2.1 Vercel (`vercel.json` — pre-configured)
- Rewrites all non-asset routes to `/index.html`.
- Sets long-term immutable caching (`max-age=31536000, immutable`) on `/assets/*` and appropriate headers on `index.html` and static files.
- Simply connect the repository or run `vercel --prod`.

### 2.2 Netlify / Cloudflare Pages (`public/_redirects` — pre-configured)
- `public/_redirects` is copied directly into `dist/_redirects`:
  ```text
  /* /index.html 200
  ```
- Build command: `npm run build`
- Publish directory: `dist`

### 2.3 Apache / cPanel Shared Hosting (`public/.htaccess` — pre-configured)
- Upload the contents of `dist/` to `public_html/`.
- `dist/.htaccess` includes `mod_rewrite` SPA fallback rules, gzip/deflate compression, and cache control headers for hashed assets and SVGs.
- Ensure `mod_rewrite` and `AllowOverride All` are enabled on your Apache server.

### 2.4 Nginx (Reference Config)
```nginx
server {
    listen 80;
    server_name pradeshikkhabar.com www.pradeshikkhabar.com;
    root /var/www/pradeshik-khabar/dist;
    index index.html;

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location ~* \.(svg|png|jpg|jpeg|webp|ico|webmanifest)$ {
        expires 7d;
        add_header Cache-Control "public";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 3. Pre-Launch Configuration Checklist

### 3.1 Domain & SEO Files
Before deploying to your production domain, update the placeholder domain (`https://pradeshikkhabar.com`) if your live domain differs in:
- `index.html` (`og:url`, `og:image`, `twitter:image`, fallback JSON-LD URLs)
- `public/robots.txt` (`Sitemap:` URL)
- `public/sitemap.xml` (`<loc>` URLs and `<lastmod>` dates)

### 3.2 Backend & Authentication Hardening
- Point `VITE_API_BASE_URL` to your production API and set `VITE_USE_DEMO_DATA="false"`.
- Replace client-side mock credentials (`src/config/mockCredentials.ts` and `src/utils/authUtils.ts`) with real server-side authentication (hashed passwords + `HttpOnly` secure cookies or short-lived JWTs) before granting multi-editor production access.
- Enforce HTTPS (TLS) with HTTP-to-HTTPS redirect and HSTS headers at your CDN or reverse proxy.

### 3.3 Post-Deployment Verification
1. Open the deployed root URL (`/`) and verify logos, bundled photographs, Nepali fonts, and navigation links load with HTTP `200`.
2. Hard-refresh deep routes (`/category/province`, `/news/...`, `/videos`, `/about`, `/privacy-policy`, `/terms-and-conditions`, `/admin/login`) to confirm SPA rewrites work.
3. Verify `/robots.txt`, `/sitemap.xml`, `/site.webmanifest`, and `/favicon.svg` are publicly reachable.
4. Submit `https://<your-domain>/sitemap.xml` in Google Search Console and validate a live article URL with Google's Rich Results Test and Facebook/WhatsApp Open Graph debuggers.
