import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { syncCmsActionToBackend } from '../services/cmsApiSync';
import { newsApi } from '../services/newsApi';
import cmsReducer from './cmsSlice';
import uiReducer from './uiSlice';

/**
 * Automatically invalidates RTK Query public caches whenever CMS state mutates
 * and persists CMS mutations to the live backend API when configured.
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
    syncCmsActionToBackend(
      action as { type: string; payload?: unknown },
      storeApi.getState() as RootState,
      storeApi.dispatch as AppDispatch
    );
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
