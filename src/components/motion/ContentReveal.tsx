import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';

interface ContentRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Gentle GPU-friendly fade-and-rise reveal used when loaded news content
 * transitions in from skeleton placeholders.
 */
export function ContentReveal({
  children,
  className = '',
  delay = 0,
}: ContentRevealProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reducedMotion ? 0 : MOTION_TIMING.contentReveal,
        delay: reducedMotion ? 0 : delay,
        ease: EDITORIAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
