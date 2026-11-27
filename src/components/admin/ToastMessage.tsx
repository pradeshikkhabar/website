import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface FeedbackNotice {
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastMessageProps {
  notice: FeedbackNotice | null;
  onDismiss: () => void;
}

export function ToastMessage({ notice, onDismiss }: ToastMessageProps) {
  if (!notice) return null;

  const styles =
    notice.type === 'success'
      ? 'border-[#16A34A]/40 bg-[#F0FDF4] text-[#14532D]'
      : notice.type === 'error'
        ? 'border-[#C62828]/40 bg-[#FEF2F2] text-[#7F1D1D]'
        : 'border-[#E5E5E5] bg-[#F5F6F7] text-[#202124]';

  return (
    <div
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`mb-5 flex items-center justify-between gap-3 border px-4 py-3 text-sm ${styles}`}
    >
      <div className="flex items-center gap-2.5">
        {notice.type === 'success' ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
        ) : notice.type === 'error' ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-[#C62828]" aria-hidden="true" />
        ) : (
          <Info className="h-4 w-4 shrink-0 text-[#555555]" aria-hidden="true" />
        )}
        <span className="font-medium">{notice.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 opacity-75 hover:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
