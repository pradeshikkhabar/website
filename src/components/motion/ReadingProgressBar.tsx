import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

/**
 * Lightweight, compositor-only (`scaleX`) reading progress indicator
 * pinned along the top viewport edge on article pages.
 */
export function ReadingProgressBar() {
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent no-print"
    >
      <motion.div
        style={{
          scaleX: reducedMotion ? scrollYProgress : smoothProgress,
          transformOrigin: '0% 50%',
        }}
        className="h-full w-full bg-[#C62828]"
      />
    </div>
  );
}
