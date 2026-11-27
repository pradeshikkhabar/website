import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { scrollToAnchorSmooth, scrollToTopSmooth } from '../../utils/motionConfig';

/**
 * Coordinates smooth anchor scrolling and route-change scroll behavior while
 * preserving native browser back/forward scroll restoration.
 */
export function ScrollManager() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const prevPathRef = useRef(pathname);

  // Handle hash-only anchor navigation on the same page or initial hash load
  useEffect(() => {
    if (!hash) return;
    const timer = window.setTimeout(() => {
      scrollToAnchorSmooth(hash);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);

  // Smooth scroll to top when navigating to a new route without a hash
  useEffect(() => {
    const pathChanged = prevPathRef.current !== pathname;
    prevPathRef.current = pathname;

    if (!pathChanged || hash) return;

    // Do not hijack scroll when the user clicks browser Back / Forward
    if (navigationType === 'POP') return;

    scrollToTopSmooth(false);
  }, [pathname, hash, navigationType]);

  return null;
}
