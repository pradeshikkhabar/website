import { Suspense, lazy, useEffect } from "react";
import { Provider } from "react-redux";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./components/admin/ProtectedRoute";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { GlobalErrorToast } from "./components/common/GlobalErrorToast";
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
import { TermsPage } from "./pages/TermsPage";
import { VideosPage } from "./pages/VideosPage";
import { publicApi } from "./services/apiClient";
import { hydratePublicCmsData } from "./store/cmsSlice";
import { useAppDispatch } from "./store/hooks";
import { store } from "./store/store";

// Code-split the Admin CMS workspace so public readers do not download admin bundles
const AdminLayout = lazy(() =>
  import("./components/admin/AdminLayout").then((m) => ({
    default: m.AdminLayout,
  })),
);
const AdminLoginPage = lazy(() =>
  import("./pages/admin/AdminLoginPage").then((m) => ({
    default: m.AdminLoginPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import("./pages/admin/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminNewsListPage = lazy(() =>
  import("./pages/admin/AdminNewsListPage").then((m) => ({
    default: m.AdminNewsListPage,
  })),
);
const AdminNewsEditorPage = lazy(() =>
  import("./pages/admin/AdminNewsEditorPage").then((m) => ({
    default: m.AdminNewsEditorPage,
  })),
);
const AdminCategoriesPage = lazy(() =>
  import("./pages/admin/AdminCategoriesPage").then((m) => ({
    default: m.AdminCategoriesPage,
  })),
);
const AdminVideosPage = lazy(() =>
  import("./pages/admin/AdminVideosPage").then((m) => ({
    default: m.AdminVideosPage,
  })),
);
const AdminAuthorsPage = lazy(() =>
  import("./pages/admin/AdminAuthorsPage").then((m) => ({
    default: m.AdminAuthorsPage,
  })),
);
const AdminMediaPage = lazy(() =>
  import("./pages/admin/AdminMediaPage").then((m) => ({
    default: m.AdminMediaPage,
  })),
);
const AdminSettingsPage = lazy(() =>
  import("./pages/admin/AdminSettingsPage").then((m) => ({
    default: m.AdminSettingsPage,
  })),
);
const AdminProfilePage = lazy(() =>
  import("./pages/admin/AdminProfilePage").then((m) => ({
    default: m.AdminProfilePage,
  })),
);

function ApiBootstrapListener() {
  const dispatch = useAppDispatch();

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
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-white px-4">
      <div className="flex items-center gap-3 text-sm font-medium text-[#555555]">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#C8102E]"
          aria-hidden="true"
        />
        <span>लोड हुँदैछ...</span>
      </div>
    </div>
  );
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
                  <Route path="/about" element={<AboutPage />} />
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
