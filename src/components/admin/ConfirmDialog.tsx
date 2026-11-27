import { AlertTriangle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_TIMING.micro }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/50"
          />
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
            className="relative z-10 w-full max-w-md border border-[#E5E5E5] bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    destructive ? 'text-[#C62828]' : 'text-[#202124]'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <h2
                    id="confirm-dialog-title"
                    className="text-base font-bold text-[#202124]"
                  >
                    {title}
                  </h2>
                  <p className="mt-2 text-sm text-[#555555] leading-relaxed">
                    {description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close dialog"
                className="p-1 text-[#777777] hover:text-[#202124]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E5E5E5] pt-4">
              <button
                type="button"
                onClick={onCancel}
                className="min-h-[40px] border border-[#CCCCCC] bg-white px-4 text-sm font-semibold text-[#202124] hover:border-[#202124]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`min-h-[40px] px-4 text-sm font-semibold text-white transition-colors ${
                  destructive
                    ? 'bg-[#C62828] hover:bg-[#A31F1F]'
                    : 'bg-[#202124] hover:bg-[#C62828]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
