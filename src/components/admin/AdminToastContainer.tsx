import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { TOAST_TIMING } from '../../config/constants';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { dismissToast } from '../../store/uiSlice';
import type { AdminToast } from '../../types/ui';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';

function ToastItem({ toast }: { toast: AdminToast }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const duration =
      toast.durationMs ??
      (toast.type === 'error' ? TOAST_TIMING.errorMs : TOAST_TIMING.defaultMs);
    const timer = window.setTimeout(() => {
      dispatch(dismissToast(toast.id));
    }, duration);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.type, toast.durationMs, dispatch]);

  const styles =
    toast.type === 'success'
      ? 'border-[#16A34A]/40 bg-[#F0FDF4] text-[#14532D]'
      : toast.type === 'error'
        ? 'border-[#F4750E]/40 bg-[#FEF2F2] text-[#7F1D1D]'
        : 'border-[#E5E5E5] bg-white text-[#061B38]';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      className={`pointer-events-auto flex items-start justify-between gap-3 border px-4 py-3 text-sm shadow-lg ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        {toast.type === 'success' ? (
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
            aria-hidden="true"
          />
        ) : toast.type === 'error' ? (
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#F4750E]"
            aria-hidden="true"
          />
        ) : (
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[#555555]"
            aria-hidden="true"
          />
        )}
        <span className="font-medium leading-snug">{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss notification"
        className="shrink-0 p-0.5 opacity-75 hover:opacity-100 cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}

export function AdminToastContainer() {
  const toasts = useAppSelector((state) => state.ui.toasts);

  return (
    <div
      aria-label="Admin notifications"
      className="pointer-events-none fixed bottom-4 right-4 sm:right-6 z-[9995] flex w-[calc(100vw-2rem)] max-w-md flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
