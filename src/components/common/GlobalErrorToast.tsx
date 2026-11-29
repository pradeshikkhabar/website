import { useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { clearGlobalError } from '../../store/uiSlice';

export function GlobalErrorToast() {
  const dispatch = useAppDispatch();
  const globalError = useAppSelector((state) => state.ui.globalError);

  useEffect(() => {
    if (!globalError) return;
    const timer = window.setTimeout(() => {
      dispatch(clearGlobalError());
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [globalError, dispatch]);

  if (!globalError) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed bottom-4 right-4 z-[9999] flex max-w-md items-start gap-3 border border-[#F4750E]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] shadow-lg"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F4750E]" aria-hidden="true" />
      <p className="flex-1 leading-snug">{globalError}</p>
      <button
        type="button"
        onClick={() => dispatch(clearGlobalError())}
        aria-label="त्रुटि सन्देश बन्द गर्नुहोस्"
        className="shrink-0 p-0.5 text-[#991B1B]/70 hover:text-[#991B1B] cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
