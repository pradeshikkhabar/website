import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ArticleFontScale = 'base' | 'lg' | 'xl';

export interface AdminToast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
  durationMs?: number;
}

interface UiState {
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  articleFontScale: ArticleFontScale;
  globalError: string | null;
  toasts: AdminToast[];
}

const initialState: UiState = {
  isMobileMenuOpen: false,
  isSearchOpen: false,
  articleFontScale: 'base',
  globalError: null,
  toasts: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleMobileMenu(state) {
      state.isMobileMenuOpen = !state.isMobileMenuOpen;
      if (state.isMobileMenuOpen) {
        state.isSearchOpen = false;
      }
    },
    toggleSearchOpen(state) {
      state.isSearchOpen = !state.isSearchOpen;
      if (state.isSearchOpen) {
        state.isMobileMenuOpen = false;
      }
    },
    setArticleFontScale(state, action: PayloadAction<ArticleFontScale>) {
      state.articleFontScale = action.payload;
    },
    closeAllOverlays(state) {
      state.isMobileMenuOpen = false;
      state.isSearchOpen = false;
    },
    setGlobalError(state, action: PayloadAction<string | null>) {
      state.globalError = action.payload;
    },
    clearGlobalError(state) {
      state.globalError = null;
    },
    pushToast(state, action: PayloadAction<Omit<AdminToast, 'id'> & { id?: string }>) {
      const id =
        action.payload.id ||
        `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      state.toasts = [
        ...state.toasts.slice(-4),
        {
          id,
          type: action.payload.type,
          message: action.payload.message,
          durationMs: action.payload.durationMs,
        },
      ];
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  toggleMobileMenu,
  toggleSearchOpen,
  setArticleFontScale,
  closeAllOverlays,
  setGlobalError,
  clearGlobalError,
  pushToast,
  dismissToast,
} = uiSlice.actions;

export default uiSlice.reducer;
