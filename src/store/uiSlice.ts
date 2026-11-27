import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ArticleFontScale = 'base' | 'lg' | 'xl';

interface UiState {
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  articleFontScale: ArticleFontScale;
  globalError: string | null;
}

const initialState: UiState = {
  isMobileMenuOpen: false,
  isSearchOpen: false,
  articleFontScale: 'base',
  globalError: null,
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
  },
});

export const {
  toggleMobileMenu,
  toggleSearchOpen,
  setArticleFontScale,
  closeAllOverlays,
  setGlobalError,
  clearGlobalError,
} = uiSlice.actions;

export default uiSlice.reducer;
