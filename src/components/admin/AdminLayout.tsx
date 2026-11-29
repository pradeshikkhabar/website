import { useEffect, useState, type FormEvent } from "react";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Film,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { adminApi } from "../../services/apiClient";
import { hydrateAdminCmsData, updateProfile } from "../../store/cmsSlice";
import { useResolvedMediaUrl } from "../../config/assets";
import { EDITORIAL_EASE, MOTION_TIMING } from "../../utils/motionConfig";
import { AdminWorkspaceSkeleton } from "../common/StateFeedback";
import {
  formatEnglishFullDate,
  formatNepaliFullDate,
} from "../../utils/nepaliDate";
import { useDocumentSeo } from "../../utils/seo";
import { BrandLogo } from "../BrandLogo";
import { ActionDropdown } from "../common/ActionDropdown";
import { AdminToastContainer } from "./AdminToastContainer";

interface AdminNavItem {
  label: string;
  nepaliLabel: string;
  path: string;
  end?: boolean;
  icon: typeof LayoutDashboard;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    label: "Dashboard",
    nepaliLabel: "ड्यासबोर्ड",
    path: "/admin",
    end: true,
    icon: LayoutDashboard,
  },
  { label: "News", nepaliLabel: "समाचार", path: "/admin/news", icon: FileText },
  {
    label: "Categories",
    nepaliLabel: "वर्गहरू",
    path: "/admin/categories",
    icon: FolderTree,
  },
  { label: "Videos", nepaliLabel: "भिडियो", path: "/admin/videos", icon: Film },
  {
    label: "Authors",
    nepaliLabel: "लेखकहरू",
    path: "/admin/authors",
    icon: Users,
  },
  {
    label: "Media Library",
    nepaliLabel: "मिडिया",
    path: "/admin/media",
    icon: ImageIcon,
  },
  {
    label: "Enquiries",
    nepaliLabel: "सोधपुछ",
    path: "/admin/enquiries",
    icon: MessageSquare,
  },
  {
    label: "Users",
    nepaliLabel: "प्रयोगकर्ता",
    path: "/admin/users",
    icon: ShieldCheck,
  },
  {
    label: "Settings",
    nepaliLabel: "सेटिङ्स",
    path: "/admin/settings",
    icon: Settings,
  },
  {
    label: "Profile",
    nepaliLabel: "प्रोफाइल",
    path: "/admin/profile",
    icon: User,
  },
];

interface RouteMeta {
  title: string;
  breadcrumbs: { label: string; to?: string }[];
}

function resolveAdminRouteMeta(pathname: string): RouteMeta {
  if (pathname === "/admin") {
    return {
      title: "Dashboard Overview",
      breadcrumbs: [{ label: "Admin" }, { label: "Dashboard" }],
    };
  }
  if (pathname === "/admin/news") {
    return {
      title: "News Management",
      breadcrumbs: [{ label: "Admin", to: "/admin" }, { label: "News" }],
    };
  }
  if (pathname === "/admin/news/create") {
    return {
      title: "Create News Article",
      breadcrumbs: [
        { label: "Admin", to: "/admin" },
        { label: "News", to: "/admin/news" },
        { label: "Create" },
      ],
    };
  }
  if (pathname.startsWith("/admin/news/edit/")) {
    return {
      title: "Edit News Article",
      breadcrumbs: [
        { label: "Admin", to: "/admin" },
        { label: "News", to: "/admin/news" },
        { label: "Edit" },
      ],
    };
  }
  if (pathname === "/admin/categories") {
    return {
      title: "Category Management",
      breadcrumbs: [{ label: "Admin", to: "/admin" }, { label: "Categories" }],
    };
  }
  if (pathname === "/admin/videos") {
    return {
      title: "Video Management",
      breadcrumbs: [{ label: "Admin", to: "/admin" }, { label: "Videos" }],
    };
  }
  if (pathname === "/admin/authors") {
    return {
      title: "Author Management",
      breadcrumbs: [{ label: "Admin", to: "/admin" }, { label: "Authors" }],
    };
  }
  if (pathname === "/admin/media") {
    return {
      title: "Media Library",
      breadcrumbs: [
        { label: "Admin", to: "/admin" },
        { label: "Media Library" },
      ],
    };
  }
  if (pathname === "/admin/enquiries") {
    return {
      title: "Enquiries & Messages",
      breadcrumbs: [
        { label: "Admin", to: "/admin" },
        { label: "Enquiries" },
      ],
    };
  }
  if (pathname === "/admin/users") {
    return {
      title: "User Management",
      breadcrumbs: [
        { label: "Admin", to: "/admin" },
        { label: "Users" },
      ],
    };
  }
  if (pathname === "/admin/settings") {
    return {
      title: "Website Settings",
      breadcrumbs: [{ label: "Admin", to: "/admin" }, { label: "Settings" }],
    };
  }
  if (pathname === "/admin/profile") {
    return {
      title: "Admin Profile",
      breadcrumbs: [{ label: "Admin", to: "/admin" }, { label: "Profile" }],
    };
  }
  return {
    title: "Admin Dashboard",
    breadcrumbs: [{ label: "Admin", to: "/admin" }],
  };
}

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { logout, session } = useAuth();

  const profile = useAppSelector((state) => state.cms.profile);
  const counts = useAppSelector((state) => ({
    "/admin/news": state.cms.articles.length,
    "/admin/categories": state.cms.categories.length,
    "/admin/videos": state.cms.videos.length,
    "/admin/authors": state.cms.authors.length,
    "/admin/media": state.cms.mediaMeta.length,
  }));
  const resolvedAvatar = useResolvedMediaUrl(profile.profileImage);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [isHydrating, setIsHydrating] = useState(true);

  const sidebarCollapsed = profile.appearance.sidebarCollapsed;
  const meta = resolveAdminRouteMeta(location.pathname);

  useDocumentSeo({
    title: `${meta.title} | Admin – Pradeshik Khabar`,
    description: "Pradeshik Khabar editorial administration console.",
    noIndex: true,
  });

  const now = new Date();
  const dateLabel = profile.appearance.showNepaliDates
    ? formatNepaliFullDate(now)
    : formatEnglishFullDate(now);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminApi.listArticles(1, 100),
      adminApi.listCategories(),
      adminApi.listVideos(),
      adminApi.listAuthors(),
      adminApi.listMedia(),
      adminApi.getProfile(),
    ])
      .then(
        ([
          articlesRes,
          categoriesRes,
          videosRes,
          authorsRes,
          mediaRes,
          profileRes,
        ]) => {
          if (cancelled) return;
          dispatch(
            hydrateAdminCmsData({
              articles: articlesRes.items,
              categories: categoriesRes.items,
              videos: videosRes.items,
              authors: authorsRes.items,
              mediaMeta: mediaRes.items,
              profile: profileRes.profile,
            }),
          );
        },
      )
      .catch((err) => {
        console.error("[Admin CMS] Failed to hydrate data from backend:", err);
      })
      .finally(() => {
        if (!cancelled) setIsHydrating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  // Escape key handling for mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = searchInput.trim();
    navigate(q ? `/admin/news?q=${encodeURIComponent(q)}` : "/admin/news");
  };

  const toggleSidebarCollapse = () => {
    dispatch(
      updateProfile({
        ...profile,
        appearance: {
          ...profile.appearance,
          sidebarCollapsed: !sidebarCollapsed,
        },
      }),
    );
  };

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate("/admin/login", { replace: true });
  };

  const renderNavLinks = (compact: boolean) => (
    <nav
      aria-label="Admin sidebar navigation"
      className="flex flex-1 flex-col px-3 py-4 overflow-y-auto"
    >
      <div className="space-y-1">
        {ADMIN_NAV_ITEMS.filter(
          (item) =>
            item.path !== "/admin/users" || session?.user.role === "admin",
        ).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              title={compact ? `${item.label} (${item.nepaliLabel})` : undefined}
              className={({ isActive }) =>
                `flex min-h-[42px] items-center gap-3 px-3 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-[#F4750E] text-white"
                    : "text-[#252525] hover:bg-[#F5F6F7] hover:text-[#F4750E]"
                } ${compact ? "justify-center px-0" : ""}`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!compact && (
                <span className="flex flex-1 items-baseline justify-between gap-2 truncate">
                  <span className="font-[family-name:var(--font-english)] font-semibold">
                    {item.label}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] opacity-80 tabular-nums">
                    <span>{item.nepaliLabel}</span>
                    {item.path in counts && (
                      <span className="font-[family-name:var(--font-english)] font-semibold">
                        ({counts[item.path as keyof typeof counts]})
                      </span>
                    )}
                  </span>
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      <div className="mt-auto pt-4 border-t border-[#E5E5E5] space-y-2">
        <Link
          to="/"
          title={compact ? "View Website" : undefined}
          className={`flex min-h-[42px] items-center gap-3 px-3 text-sm font-semibold text-[#061B38] border border-[#E5E5E5] bg-[#F5F6F7] transition-colors hover:border-[#061B38] hover:bg-white ${
            compact ? "justify-center px-0" : ""
          }`}
        >
          <ExternalLink
            className="h-4 w-4 text-[#F4750E] shrink-0"
            aria-hidden="true"
          />
          {!compact && (
            <span className="font-[family-name:var(--font-english)] whitespace-nowrap">
              View Website
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          title={compact ? "Logout" : undefined}
          className={`flex min-h-[42px] w-full items-center gap-3 px-3 text-sm font-semibold text-[#D45F00] border border-[#E5E5E5] bg-white transition-colors hover:border-[#F4750E] hover:bg-red-50 ${
            compact ? "justify-center px-0" : ""
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact && (
            <span className="flex flex-1 items-baseline justify-between gap-2">
              <span className="font-[family-name:var(--font-english)] whitespace-nowrap">
                Logout
              </span>
              <span className="text-[11px] font-medium opacity-80">लगआउट</span>
            </span>
          )}
        </button>
      </div>
    </nav>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-[#F5F6F7] text-[#252525]">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex lg:flex-col shrink-0 border-r border-[#E5E5E5] bg-white sticky top-0 h-screen transition-[width] duration-200 ${
            sidebarCollapsed ? "w-[76px]" : "w-[260px]"
          }`}
        >
          <div
            className={`flex h-16 items-center border-b border-[#E5E5E5] ${
              sidebarCollapsed
                ? "justify-center px-2"
                : "justify-between gap-2 px-4"
            }`}
          >
            {sidebarCollapsed ? (
              <BrandLogo variant="icon" size="small" to="/admin" />
            ) : (
              <BrandLogo
                variant="compact"
                size="small"
                to="/admin"
                subtitleOverride="ADMIN CONSOLE"
                className="min-w-0 overflow-hidden"
              />
            )}

            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebarCollapse}
                aria-label="Collapse sidebar"
                className="inline-flex h-8 w-8 items-center justify-center text-[#777777] hover:bg-[#F5F6F7] hover:text-[#061B38]"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <div className="flex justify-center border-b border-[#E5E5E5] py-2">
              <button
                type="button"
                onClick={toggleSidebarCollapse}
                aria-label="Expand sidebar"
                className="inline-flex h-8 w-8 items-center justify-center text-[#777777] hover:bg-[#F5F6F7] hover:text-[#061B38]"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {renderNavLinks(sidebarCollapsed)}
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <div
              className="fixed inset-0 z-50 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Admin mobile menu"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: MOTION_TIMING.micro }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-black/50"
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{
                  duration: MOTION_TIMING.drawer,
                  ease: EDITORIAL_EASE,
                }}
                className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white border-r border-[#E5E5E5] shadow-xl"
              >
                <div className="flex h-16 items-center justify-between gap-2 border-b border-[#E5E5E5] px-4">
                  <BrandLogo
                    variant="compact"
                    size="small"
                    to="/admin"
                    subtitleOverride="ADMIN CONSOLE"
                    onClick={() => setMobileOpen(false)}
                    className="min-w-0 overflow-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close sidebar"
                    className="inline-flex h-9 w-9 items-center justify-center border border-[#E5E5E5] text-[#061B38]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {renderNavLinks(false)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5E5E5] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-10 w-10 items-center justify-center border border-[#E5E5E5] text-[#061B38] lg:hidden shrink-0"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>

              <BrandLogo
                variant="icon"
                size="small"
                to="/admin"
                className="lg:hidden shrink-0"
              />

              <div className="min-w-0">
                <nav
                  aria-label="Admin breadcrumbs"
                  className="hidden sm:flex items-center gap-1.5 text-[11px] font-[family-name:var(--font-english)] text-[#777777]"
                >
                  {meta.breadcrumbs.map((crumb, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5"
                    >
                      {idx > 0 && (
                        <ChevronRight className="h-3 w-3" aria-hidden="true" />
                      )}
                      {crumb.to ? (
                        <Link to={crumb.to} className="hover:text-[#F4750E]">
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="font-semibold text-[#061B38]">
                          {crumb.label}
                        </span>
                      )}
                    </span>
                  ))}
                </nav>
                <h1 className="truncate font-[family-name:var(--font-english)] text-base sm:text-lg font-bold text-[#061B38] leading-tight">
                  {meta.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* Quick Search */}
              <form
                onSubmit={handleSearch}
                className="hidden md:flex items-center border border-[#E5E5E5] bg-[#F5F6F7] focus-within:border-[#F4750E] focus-within:bg-white"
              >
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search articles..."
                  className="h-9 w-48 lg:w-56 bg-transparent px-3 text-xs text-[#061B38] placeholder:text-[#777777] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search news"
                  className="inline-flex h-9 w-9 items-center justify-center text-[#555555] hover:text-[#F4750E]"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              {/* Current Date */}
              <span className="hidden xl:inline text-xs font-medium text-[#555555] tabular-nums whitespace-nowrap">
                {dateLabel}
              </span>

              {/* Admin Profile Action Dropdown */}
              <ActionDropdown
                ariaLabel="Admin account menu"
                align="right"
                minWidth={240}
                header={
                  <div>
                    <p className="truncate text-sm font-bold text-[#061B38]">
                      {profile.displayName}
                    </p>
                    <p className="truncate font-[family-name:var(--font-english)] text-xs text-[#777777]">
                      {session?.user.email || profile.contactEmail}
                    </p>
                    {session && (
                      <p className="mt-1 font-[family-name:var(--font-english)] text-[11px] text-[#777777]">
                        Active session ·{" "}
                        {session.rememberMe ? "Remembered" : "Current session"}
                      </p>
                    )}
                  </div>
                }
                renderTrigger={({
                  open,
                  toggle,
                  triggerRef,
                  ariaProps,
                  onKeyDown,
                }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    onClick={toggle}
                    onKeyDown={onKeyDown}
                    {...ariaProps}
                    className={`inline-flex items-center gap-2 border bg-white px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                      open
                        ? "border-[#F4750E]"
                        : "border-[#E5E5E5] hover:border-[#061B38]"
                    }`}
                  >
                    {resolvedAvatar ? (
                      <img
                        src={resolvedAvatar}
                        alt={profile.displayName}
                        className="h-7 w-7 object-cover bg-[#F5F6F7]"
                      />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center bg-[#061B38] text-xs font-bold text-white">
                        {profile.displayName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="hidden sm:block max-w-[130px] truncate text-xs font-semibold text-[#061B38]">
                      {profile.displayName}
                    </span>
                    <ChevronDown
                      className={`hidden sm:block h-3.5 w-3.5 text-[#777777] transition-transform duration-150 ${
                        open ? "rotate-180 text-[#F4750E]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )}
                items={[
                  {
                    id: "profile",
                    label: "Profile & Preferences",
                    icon: User,
                    color: "default",
                    to: "/admin/profile",
                  },
                  {
                    id: "settings",
                    label: "Website Settings",
                    icon: Settings,
                    color: "default",
                    to: "/admin/settings",
                  },
                  {
                    id: "public-site",
                    label: "View Public Website",
                    icon: ExternalLink,
                    color: "info",
                    dividerBefore: true,
                    to: "/",
                  },
                  {
                    id: "logout",
                    label: "Logout",
                    icon: LogOut,
                    color: "danger",
                    dividerBefore: true,
                    onClick: handleLogout,
                  },
                ]}
              />
            </div>
          </header>

          {/* Main Admin Page Outlet */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full mx-auto">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: MOTION_TIMING.contentReveal,
                ease: EDITORIAL_EASE,
              }}
            >
              {isHydrating ? <AdminWorkspaceSkeleton /> : <Outlet />}
            </motion.div>
          </main>
        </div>
      </div>
      <AdminToastContainer />
    </MotionConfig>
  );
}
