import { cloneElement, isValidElement } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import {
  EDITORIAL_EASE,
  MOTION_TIMING,
  scrollToAnchorSmooth,
} from '../../utils/motionConfig';

/**
 * Route-aware editorial page transition container.
 * Uses useOutlet() so outgoing views fade out cleanly before the next view
 * enters, while keeping same-pathname query updates (such as /search?q=...)
 * mounted without flickering.
 */
export function AnimatedRouteOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  const reducedMotion = useReducedMotion();

  const handleExitComplete = () => {
    if (location.hash) {
      window.requestAnimationFrame(() => {
        scrollToAnchorSmooth(location.hash);
      });
    }
  };

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={handleExitComplete}>
      <motion.div
        key={location.pathname}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
        transition={{
          duration: reducedMotion ? 0 : MOTION_TIMING.pageEnter,
          ease: EDITORIAL_EASE,
        }}
        className="w-full"
      >
        {isValidElement(outlet)
          ? cloneElement(outlet, { key: location.pathname })
          : outlet}
      </motion.div>
    </AnimatePresence>
  );
}
