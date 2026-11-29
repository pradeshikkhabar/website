const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'STRIKE',
  'DEL',
  'SUB',
  'SUP',
  'HR',
  'H2',
  'H3',
  'H4',
  'UL',
  'OL',
  'LI',
  'A',
  'IMG',
  'BLOCKQUOTE',
  'DIV',
  'SPAN',
]);

const ALLOWED_ALIGNMENTS = new Set(['left', 'center', 'right', 'justify']);

const LEGACY_FONT_SIZE_MAP: Record<string, string> = {
  '1': '12px',
  '2': '14px',
  '3': '16px',
  '4': '18px',
  '5': '22px',
  '6': '26px',
  '7': '32px',
};

function sanitizeCssColor(raw: string | undefined): string | null {
  if (!raw) return null;
  const val = raw.trim();
  if (/^#[0-9a-fA-F]{3,6}$/.test(val)) return val;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/.test(val)) {
    return val;
  }
  if (val === 'transparent') return val;
  return null;
}

function sanitizeCssFontSize(raw: string | undefined): string | null {
  if (!raw) return null;
  const val = raw.trim().toLowerCase();
  const pxMatch = val.match(/^(\d+(?:\.\d+)?)px$/);
  if (pxMatch) {
    const num = Number(pxMatch[1]);
    if (num >= 10 && num <= 48) return `${num}px`;
  }
  const remMatch = val.match(/^(\d+(?:\.\d+)?)(rem|em)$/);
  if (remMatch) {
    const num = Number(remMatch[1]);
    if (num >= 0.75 && num <= 3) return `${num}${remMatch[2]}`;
  }
  return null;
}

function sanitizeCssFontFamily(raw: string | undefined): string | null {
  if (!raw) return null;
  const val = raw.trim();
  if (val.length > 0 && val.length <= 120 && /^[a-zA-Z0-9\s,'"-]+$/.test(val)) {
    return val;
  }
  return null;
}

export function isSafeUrl(url: string, _unused = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed, 'https://pradeshikkhabar.local');
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

/**
 * Sanitizes rich-text HTML using browser DOMParser so only safe editorial
 * formatting elements and attributes remain.
 */
export function sanitizeEditorialHtml(rawHtml: string): string {
  if (!rawHtml || typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return '';
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const cleanNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent ?? '');
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const element = node as HTMLElement;
    const tagName = element.tagName.toUpperCase();

    if (tagName === 'SCRIPT' || tagName === 'STYLE' || tagName === 'IFRAME' || tagName === 'OBJECT') {
      return null;
    }

    const targetTag = ALLOWED_TAGS.has(tagName) ? tagName.toLowerCase() : 'span';
    const cleanEl = document.createElement(targetTag);

    // Preserve safe inline editorial styles (alignment, color, background, font size, font family)
    const textAlign = element.style?.textAlign?.toLowerCase();
    if (textAlign && ALLOWED_ALIGNMENTS.has(textAlign)) {
      cleanEl.style.textAlign = textAlign;
    }

    const safeColor = sanitizeCssColor(
      element.style?.color || (tagName === 'FONT' ? element.getAttribute('color') ?? undefined : undefined)
    );
    if (safeColor) {
      cleanEl.style.color = safeColor;
    }

    const safeBg = sanitizeCssColor(element.style?.backgroundColor);
    if (safeBg) {
      cleanEl.style.backgroundColor = safeBg;
    }

    const legacyFontSize =
      tagName === 'FONT'
        ? LEGACY_FONT_SIZE_MAP[element.getAttribute('size') ?? '']
        : undefined;
    const safeFontSize = sanitizeCssFontSize(element.style?.fontSize || legacyFontSize);
    if (safeFontSize) {
      cleanEl.style.fontSize = safeFontSize;
    }

    const safeFontFamily = sanitizeCssFontFamily(
      element.style?.fontFamily || (tagName === 'FONT' ? element.getAttribute('face') ?? undefined : undefined)
    );
    if (safeFontFamily) {
      cleanEl.style.fontFamily = safeFontFamily;
    }

    if (targetTag === 'a') {
      const href = element.getAttribute('href') ?? '';
      if (isSafeUrl(href, false)) {
        cleanEl.setAttribute('href', href.trim());
        cleanEl.setAttribute('target', '_blank');
        cleanEl.setAttribute('rel', 'noopener noreferrer');
      }
    }

    if (targetTag === 'img') {
      const src = element.getAttribute('src') ?? '';
      const alt = element.getAttribute('alt') ?? '';
      if (isSafeUrl(src, true)) {
        cleanEl.setAttribute('src', src.trim());
        cleanEl.setAttribute('alt', alt.trim());
        cleanEl.setAttribute('loading', 'lazy');
        cleanEl.setAttribute('referrerpolicy', 'no-referrer');
      } else {
        return null;
      }
    }

    for (const child of Array.from(element.childNodes)) {
      const cleanedChild = cleanNode(child);
      if (cleanedChild) {
        cleanEl.appendChild(cleanedChild);
      }
    }

    return cleanEl;
  };

  const container = document.createElement('div');
  for (const child of Array.from(doc.body.childNodes)) {
    const cleaned = cleanNode(child);
    if (cleaned) {
      container.appendChild(cleaned);
    }
  }

  return container.innerHTML;
}

export function htmlToPlainParagraphs(rawHtml: string): string[] {
  if (!rawHtml.trim()) return [];
  if (typeof DOMParser === 'undefined') {
    return rawHtml
      .replace(/<[^>]+>/g, '\n')
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const blocks = Array.from(
    doc.body.querySelectorAll('p, h2, h3, h4, li, blockquote, div')
  )
    .map((el) => (el.textContent ?? '').trim())
    .filter(Boolean);

  if (blocks.length > 0) {
    return Array.from(new Set(blocks));
  }

  const fallback = (doc.body.textContent ?? '').trim();
  return fallback ? [fallback] : [];
}

export function paragraphsToHtml(paragraphs: string[]): string {
  return paragraphs
    .filter((p) => p.trim().length > 0)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateSlug(input: string, fallbackPrefix = 'item'): string {
  const ascii = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  if (ascii.length >= 3) {
    return ascii.slice(0, 72);
  }

  const suffix = Math.random().toString(36).slice(2, 7);
  return `${fallbackPrefix}-${Date.now().toString(36)}-${suffix}`;
}

export function ensureUniqueSlug(
  candidate: string,
  existingSlugs: string[],
  currentSlug?: string
): string {
  const base = generateSlug(candidate, 'news');
  const taken = new Set(
    existingSlugs.filter((s) => s !== currentSlug).map((s) => s.toLowerCase())
  );

  if (!taken.has(base.toLowerCase())) {
    return base;
  }

  let counter = 2;
  while (taken.has(`${base}-${counter}`.toLowerCase())) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

/**
 * Extracts an embeddable player URL for common external video platforms
 * (YouTube, Vimeo) or identifies direct MP4/WebM video streams.
 */
export function resolveExternalVideoEmbed(url: string): {
  type: 'youtube' | 'vimeo' | 'direct' | 'external' | 'none';
  src: string;
} {
  const trimmed = url.trim();
  if (!trimmed || !isSafeUrl(trimmed, false)) {
    return { type: 'none', src: '' };
  }

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    return {
      type: 'youtube',
      src: `https://www.youtube.com/embed/${ytMatch[1]}`,
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      type: 'vimeo',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { type: 'direct', src: trimmed };
  }

  return { type: 'external', src: trimmed };
}
