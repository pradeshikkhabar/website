import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppSelector } from '../../store/hooks';
import { EDITORIAL_EASE } from '../../utils/motionConfig';

/**
 * Refined top progress hairline tied directly to RTK Query pending state.
 * Renders seamlessly along the bottom edge of the sticky navigation bar
 * without shifting page layout.
 */
export function TopProgressBar() {
  const reducedMotion = useReducedMotion();
  const isFetchingAny = useAppSelector((state) =>
    Object.values(state.newsApi.queries).some(
      (query) => query?.status === 'pending'
    )
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
    >
      <AnimatePresence>
        {isFetchingAny && (
          <motion.div
            initial={{ opacity: 0, scaleX: 0.12 }}
            animate={
              reducedMotion
                ? { opacity: 1, scaleX: 1 }
                : { opacity: 1, scaleX: [0.15, 0.65, 0.9] }
            }
            exit={{ opacity: 0, scaleX: 1 }}
            transition={{
              duration: reducedMotion ? 0.1 : 0.7,
              ease: EDITORIAL_EASE,
            }}
            style={{ transformOrigin: '0% 50%' }}
            className="h-full w-full bg-[#C62828]"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
