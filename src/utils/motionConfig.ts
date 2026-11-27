export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_TIMING = {
  pageEnter: 0.24,
  pageExit: 0.14,
  contentReveal: 0.22,
  micro: 0.18,
  drawer: 0.24,
  navIndicator: 0.22,
} as const;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function scrollToTopSmooth(instant = false): void {
  if (typeof window === 'undefined') return;
  const behavior: ScrollBehavior =
    instant || prefersReducedMotion() ? 'auto' : 'smooth';
  window.scrollTo({ top: 0, left: 0, behavior });
}

export function scrollToAnchorSmooth(hash: string): boolean {
  if (typeof window === 'undefined' || !hash) return false;
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  if (!id) return false;
  const target = document.getElementById(id);
  if (!target) return false;

  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  target.scrollIntoView({ behavior, block: 'start' });
  return true;
}
