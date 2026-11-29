import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';

type FormDialogSize = 'md' | 'lg' | 'xl' | '2xl';

interface FormDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  size?: FormDialogSize;
  onClose: () => void;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

const SIZE_CLASSES: Record<FormDialogSize, string> = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
  '2xl': 'max-w-4xl',
};

export function FormDialog({
  open,
  title,
  subtitle,
  size = 'lg',
  onClose,
  closeOnEscape = true,
  closeOnBackdrop = true,
  footer,
  children,
}: FormDialogProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && closeOnEscape) {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeOnEscape, onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_TIMING.micro }}
            onClick={closeOnBackdrop ? onClose : undefined}
            className="fixed inset-0 bg-black/55"
          />

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
            className={`relative z-10 flex max-h-[90vh] w-full flex-col border border-[#E5E5E5] bg-white shadow-xl ${SIZE_CLASSES[size]}`}
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E5E5E5] px-5 py-4">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-[family-name:var(--font-english)] text-base font-bold text-[#061B38] leading-snug"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[#666666] leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-[#777777] transition-colors hover:border-[#E5E5E5] hover:text-[#061B38] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>

            {/* Optional Sticky Footer */}
            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-[#E5E5E5] bg-[#FAFAFA] px-5 py-3.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
