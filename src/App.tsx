import { Suspense, lazy, useEffect, type ComponentType } from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/admin/ProtectedRoute";
import {
  ErrorBoundary,
  isChunkLoadError,
  triggerChunkReloadOnce,
} from "./components/common/ErrorBoundary";
import { GlobalErrorToast } from "./components/common/GlobalErrorToast";
import { PageRouteSkeleton } from "./components/common/StateFeedback";
import { Layout } from "./components/layout/Layout";
import { AuthProvider } from "./context/AuthContext";
import { AboutPage } from "./pages/AboutPage";
import { ArticlePage } from "./pages/ArticlePage";
import { CategoryPage } from "./pages/CategoryPage";
import { ContactPage } from "./pages/ContactPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PrivacyPolicyPage } from "./pages/PrivacyPolicyPage";
import { SearchPage } from "./pages/SearchPage";
import { TeamPage } from "./pages/TeamPage";
import { TermsPage } from "./pages/TermsPage";
import { VideoDetailPage } from "./pages/VideoDetailPage";
import { VideosPage } from "./pages/VideosPage";
import { publicApi } from "./services/apiClient";
import { hydratePublicCmsData } from "./store/cmsSlice";
import { useAppDispatch } from "./store/hooks";
import { store } from "./store/store";

function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(() =>
    importer().catch((err) => {
      if (isChunkLoadError(err) && triggerChunkReloadOnce()) {
        // Keep promise pending while the page reloads with fresh asset manifest
        return new Promise<{ default: T }>(() => {});
      }
      throw err;
    }),
  );
}

// Code-split the Admin CMS workspace so public readers do not download admin bundles
const AdminLayout = lazyWithRetry(() =>
  import("./components/admin/AdminLayout").then((m) => ({
    default: m.AdminLayout,
  })),
);
const AdminLoginPage = lazyWithRetry(() =>
  import("./pages/admin/AdminLoginPage").then((m) => ({
    default: m.AdminLoginPage,
  })),
);
const AdminDashboardPage = lazyWithRetry(() =>
  import("./pages/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminNewsListPage = lazyWithRetry(() =>
  import("./pages/admin/AdminNewsListPage").then((m) => ({
    default: m.AdminNewsListPage,
  })),
);
const AdminNewsEditorPage = lazyWithRetry(() =>
  import("./pages/admin/AdminNewsEditorPage").then((m) => ({
    default: m.AdminNewsEditorPage,
  })),
);
const AdminCategoriesPage = lazyWithRetry(() =>
  import("./pages/admin/AdminCategoriesPage").then((m) => ({
    default: m.AdminCategoriesPage,
  })),
);
const AdminVideosPage = lazyWithRetry(() =>
  import("./pages/admin/AdminVideosPage").then((m) => ({
    default: m.AdminVideosPage,
  })),
);
const AdminAuthorsPage = lazyWithRetry(() =>
  import("./pages/admin/AdminAuthorsPage").then((m) => ({
    default: m.AdminAuthorsPage,
  })),
);
const AdminMediaPage = lazyWithRetry(() =>
  import("./pages/admin/AdminMediaPage").then((m) => ({
    default: m.AdminMediaPage,
  })),
);
const AdminEnquiriesPage = lazyWithRetry(() =>
  import("./pages/admin/AdminEnquiriesPage").then((m) => ({
    default: m.AdminEnquiriesPage,
  })),
);
const AdminUsersPage = lazyWithRetry(() =>
  import("./pages/admin/AdminUsersPage").then((m) => ({
    default: m.AdminUsersPage,
  })),
);
const AdminSettingsPage = lazyWithRetry(() =>
  import("./pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  })),
);
const AdminProfilePage = lazyWithRetry(() =>
  import("./pages/admin/AdminProfilePage").then((m) => ({
    default: m.AdminProfilePage,
  })),
);

function ApiBootstrapListener() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const onPreloadError = () => {
      triggerChunkReloadOnce();
    };
    window.addEventListener("vite:preloadError", onPreloadError);
    return () => window.removeEventListener("vite:preloadError", onPreloadError);
  }, []);

  useEffect(() => {
    Promise.all([publicApi.getSettings(), publicApi.getCategories()])
      .then(([rawSettings, categoriesRes]) => {
        const unwrappedSettings =
          rawSettings &&
          typeof rawSettings === "object" &&
          "settings" in rawSettings &&
          (rawSettings as { settings?: unknown }).settings
            ? (rawSettings as { settings: typeof rawSettings }).settings
            : rawSettings;

        dispatch(
          hydratePublicCmsData({
            settings: unwrappedSettings,
            categories: Array.isArray(categoriesRes?.items)
              ? categoriesRes.items
              : undefined,
          }),
        );
      })
      .catch((err) => {
        console.error(
          "[Public API] Failed to load initial settings/categories:",
          err,
        );
      });
  }, [dispatch]);

  return null;
}

function RouteLoadingFallback() {
  return <PageRouteSkeleton />;
}

const rawBaseUrl = import.meta.env.BASE_URL || "/";
const routerBasename =
  rawBaseUrl === "/" || rawBaseUrl === "./"
    ? undefined
    : rawBaseUrl.replace(/\/+$/, "");

export default function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <ApiBootstrapListener />
        <GlobalErrorToast />
        <AuthProvider>
          <BrowserRouter basename={routerBasename}>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* Public News Portal Routes (Always accessible without login) */}
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  {/* Single dynamic category route handling all supported & custom category slugs */}
                  <Route path="/category/:type" element={<CategoryPage />} />
                  <Route path="/news/:slug" element={<ArticlePage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/videos" element={<VideosPage />} />
                  <Route path="/videos/:slug" element={<VideoDetailPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/team" element={<TeamPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route
                    path="/privacy-policy"
                    element={<PrivacyPolicyPage />}
                  />
                  <Route path="/terms-and-conditions" element={<TermsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Unprotected Admin Login Route */}
                <Route path="/admin/login" element={<AdminLoginPage />} />

                {/* Protected Admin Dashboard Routes (Requires active authenticated session) */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboardPage />} />
                    <Route path="news" element={<AdminNewsListPage />} />
                    <Route
                      path="news/create"
                      element={<AdminNewsEditorPage />}
                    />
                    <Route
                      path="news/edit/:id"
                      element={<AdminNewsEditorPage />}
                    />
                    <Route
                      path="categories"
                      element={<AdminCategoriesPage />}
                    />
                    <Route path="videos" element={<AdminVideosPage />} />
                    <Route path="authors" element={<AdminAuthorsPage />} />
                    <Route path="media" element={<AdminMediaPage />} />
                    <Route path="enquiries" element={<AdminEnquiriesPage />} />
                    <Route path="users" element={<AdminUsersPage />} />
                    <Route path="settings" element={<AdminSettingsPage />} />
                    <Route path="profile" element={<AdminProfilePage />} />
                  </Route>
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </Provider>
    </ErrorBoundary>
  );
}
