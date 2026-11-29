import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  EDITORIAL_EASE,
  MOTION_TIMING,
  scrollToTopSmooth,
} from '../../utils/motionConfig';

const SHOW_THRESHOLD_PX = 380;

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setVisible(window.scrollY > SHOW_THRESHOLD_PX);
        ticking = false;
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={() => scrollToTopSmooth(false)}
          aria-label="पृष्ठको माथि जानुहोस्"
          title="माथि जानुहोस्"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          transition={{
            duration: reducedMotion ? 0 : MOTION_TIMING.micro,
            ease: EDITORIAL_EASE,
          }}
          className="no-print fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 inline-flex h-11 w-11 items-center justify-center border border-[#061B38] bg-[#061B38] text-white shadow-sm transition-colors duration-150 hover:border-[#F4750E] hover:bg-[#F4750E] cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
