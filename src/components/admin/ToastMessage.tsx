import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TOAST_TIMING } from '../../config/constants';
import type { FeedbackNotice } from '../../types/ui';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';

export type { FeedbackNotice };

interface ToastMessageProps {
  notice: FeedbackNotice | null;
  onDismiss: () => void;
  durationMs?: number;
}

export function ToastMessage({
  notice,
  onDismiss,
  durationMs,
}: ToastMessageProps) {
  useEffect(() => {
    if (!notice) return;
    const timeout =
      durationMs ??
      (notice.type === 'error' ? TOAST_TIMING.errorMs : TOAST_TIMING.defaultMs);
    const timer = window.setTimeout(onDismiss, timeout);
    return () => window.clearTimeout(timer);
  }, [notice, durationMs, onDismiss]);

  const styles =
    notice?.type === 'success'
      ? 'border-[#16A34A]/40 bg-[#F0FDF4] text-[#14532D]'
      : notice?.type === 'error'
        ? 'border-[#C62828]/40 bg-[#FEF2F2] text-[#7F1D1D]'
        : 'border-[#E5E5E5] bg-white text-[#202124]';

  return (
    <AnimatePresence>
      {notice && (
        <motion.div
          key={`${notice.type}:${notice.message}`}
          initial={{ opacity: 0, y: -12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
          role={notice.type === 'error' ? 'alert' : 'status'}
          aria-live={notice.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed top-20 right-4 sm:right-6 z-[9990] flex w-[calc(100vw-2rem)] max-w-md items-start justify-between gap-3 border px-4 py-3 text-sm shadow-lg ${styles}`}
        >
          <div className="flex items-start gap-2.5">
            {notice.type === 'success' ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
                aria-hidden="true"
              />
            ) : notice.type === 'error' ? (
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C62828]"
                aria-hidden="true"
              />
            ) : (
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#555555]"
                aria-hidden="true"
              />
            )}
            <span className="font-medium leading-snug">{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="shrink-0 p-0.5 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
