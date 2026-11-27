import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ArticleFontScale = 'base' | 'lg' | 'xl';

interface UiState {
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  articleFontScale: ArticleFontScale;
}

const initialState: UiState = {
  isMobileMenuOpen: false,
  isSearchOpen: false,
  articleFontScale: 'base',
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
  },
});

export const {
  toggleMobileMenu,
  toggleSearchOpen,
  setArticleFontScale,
  closeAllOverlays,
} = uiSlice.actions;

export default uiSlice.reducer;
