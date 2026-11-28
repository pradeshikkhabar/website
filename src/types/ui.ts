export type ArticleFontScale = 'base' | 'lg' | 'xl';

export type NoticeType = 'success' | 'error' | 'info';

export interface FeedbackNotice {
  type: NoticeType;
  message: string;
}

export interface AdminToast extends FeedbackNotice {
  id: string;
  durationMs?: number;
}

export interface UiState {
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  articleFontScale: ArticleFontScale;
  globalError: string | null;
  toasts: AdminToast[];
}
