import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { newsApi } from '../services/newsApi';
import cmsReducer from './cmsSlice';
import uiReducer from './uiSlice';

/**
 * Automatically invalidates RTK Query public caches whenever local CMS state
 * mutates so the public news portal reflects admin edits immediately.
 */
const cmsSyncMiddleware: Middleware = (storeApi) => (next) => (action) => {
  const result = next(action);
  if (
    typeof action === 'object' &&
    action !== null &&
    'type' in action &&
    typeof action.type === 'string' &&
    action.type.startsWith('cms/') &&
    action.type !== 'cms/incrementArticleViews'
  ) {
    storeApi.dispatch(
      newsApi.util.invalidateTags(['News', 'Category', 'Article', 'Videos'])
    );
  }
  return result;
};

export const store = configureStore({
  reducer: {
    [newsApi.reducerPath]: newsApi.reducer,
    ui: uiReducer,
    cms: cmsReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(newsApi.middleware, cmsSyncMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
