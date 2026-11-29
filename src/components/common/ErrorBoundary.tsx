import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

const CHUNK_RELOAD_KEY = 'pk_chunk_reload_ts';

export function isChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('Loading chunk')
  );
}

export function triggerChunkReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    if (Date.now() - last < 10_000) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // Ignore sessionStorage errors in restricted environments
  }
  window.location.reload();
  return true;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'अप्रत्याशित प्राविधिक त्रुटि देखियो।',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[ErrorBoundary] Uncaught render error:', error, errorInfo);
    if (isChunkLoadError(error)) {
      triggerChunkReloadOnce();
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6F7] px-4 py-12">
        <div
          role="alert"
          className="w-full max-w-lg border border-[#E5E5E5] bg-white p-8 text-center shadow-sm"
        >
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center bg-[#FEF2F2] text-[#F4750E]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#061B38]">
            केही प्राविधिक समस्या देखियो
          </h1>
          <p className="mt-2 text-sm text-[#555555] leading-relaxed">
            पृष्ठ लोड गर्दा अप्रत्याशित त्रुटि भयो। कृपया पृष्ठ पुनः लोड गर्नुहोस् वा गृहपृष्ठमा फर्कनुहोस्।
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 font-[family-name:var(--font-english)] text-xs text-[#777777] break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex min-h-[40px] items-center gap-2 bg-[#F4750E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#D45F00] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>पुनः लोड गर्नुहोस्</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex min-h-[40px] items-center gap-2 border border-[#E5E5E5] bg-white px-5 text-sm font-semibold text-[#061B38] transition-colors hover:bg-[#F5F6F7] cursor-pointer"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>गृहपृष्ठ</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
