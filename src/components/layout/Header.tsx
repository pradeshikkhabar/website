import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BRAND, INFO_NAV_ITEMS } from '../../config/brand';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  closeAllOverlays,
  toggleMobileMenu,
  toggleSearchOpen,
} from '../../store/uiSlice';
import { EDITORIAL_EASE, MOTION_TIMING } from '../../utils/motionConfig';
import { BrandLogo } from '../BrandLogo';
import { TopProgressBar } from '../motion/TopProgressBar';

export function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isMobileMenuOpen, isSearchOpen } = useAppSelector((state) => state.ui);
  const categories = useAppSelector((state) => state.cms.categories);
  const general = useAppSelector((state) => state.cms.settings.general);
  const [query, setQuery] = useState('');
  const [isNavScrolled, setIsNavScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const navItems = useMemo(
    () => [
      { label: 'गृहपृष्ठ', englishLabel: 'Home', path: '/' },
      ...categories
        .filter((cat) => cat.isActive)
        .map((cat) => ({
          label: cat.nepaliName,
          englishLabel: cat.englishName,
          path: `/category/${cat.slug}`,
        })),
      { label: 'भिडियो', englishLabel: 'Videos', path: '/videos' },
    ],
    [categories]
  );

  useEffect(() => {
    dispatch(closeAllOverlays());
  }, [location.pathname, location.search, dispatch]);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setIsNavScrolled(window.scrollY > 110);
        ticking = false;
      });
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch(closeAllOverlays());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSearchOpen, dispatch]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch(closeAllOverlays());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen, dispatch]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    dispatch(closeAllOverlays());
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/search');
    }
  };

  return (
    <>
      {/* Main Broadsheet Masthead (non-sticky so mobile sticky height remains minimal) */}
      <header className="bg-white border-b border-[#E5E5E5]">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-3 sm:gap-4 px-4 sm:px-6 py-3 sm:py-5">
          <BrandLogo
            variant="horizontal"
            size="large"
            showTagline
            className="min-w-0"
          />

          {/* Masthead Utility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => dispatch(toggleSearchOpen())}
              aria-expanded={isSearchOpen}
              aria-label="समाचार खोज्नुहोस्"
              className={`inline-flex h-11 items-center gap-2 border px-3 sm:px-4 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isSearchOpen
                  ? 'border-[#F4750E] bg-[#F4750E] text-white'
                  : 'border-[#E5E5E5] bg-white text-[#061B38] hover:border-[#061B38]'
              }`}
            >
              {isSearchOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">खोज्नुहोस्</span>
            </button>

            <button
              type="button"
              onClick={() => dispatch(toggleMobileMenu())}
              aria-expanded={isMobileMenuOpen}
              aria-label="मेनु खोल्नुहोस्"
              className="inline-flex h-11 w-11 items-center justify-center border border-[#E5E5E5] bg-white text-[#061B38] transition-colors hover:border-[#061B38] lg:hidden cursor-pointer shrink-0"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Quick Search Panel */}
        <AnimatePresence initial={false}>
          {isSearchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
              className="border-t border-[#E5E5E5] bg-[#F5F6F7]"
            >
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                className="mx-auto flex max-w-[1240px] items-center gap-2 px-4 sm:px-6 py-3"
              >
                <label htmlFor="header-search-input" className="sr-only">
                  समाचार खोज्नुहोस्
                </label>
                <input
                  id="header-search-input"
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="शीर्षक, विषय वा किवर्ड लेखेर समाचार खोज्नुहोस्..."
                  className="h-11 flex-1 border border-[#E5E5E5] bg-white px-4 text-sm text-[#061B38] placeholder:text-[#777777] focus:border-[#F4750E] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-11 bg-[#F4750E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#D45F00] cursor-pointer whitespace-nowrap shrink-0"
                >
                  खोज्नुहोस्
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Slim Sticky Primary Navigation Bar */}
      <nav
        aria-label="मुख्य समाचार वर्गहरू"
        className={`sticky top-0 z-30 border-b border-[#E5E5E5] bg-white/98 backdrop-blur-xs transition-shadow duration-200 ${
          isNavScrolled ? 'shadow-[0_2px_12px_-4px_rgba(32,33,36,0.12)]' : ''
        }`}
      >
        <div className="relative mx-auto flex max-w-[1240px] items-center px-4 sm:px-6">
          {isNavScrolled && (
            <BrandLogo
              variant="icon"
              size="small"
              className="mr-2 sm:mr-3 shrink-0"
            />
          )}
          <LayoutGroup id="primary-nav">
            <ul className="flex flex-1 items-center gap-1 sm:gap-2 overflow-x-auto pr-6 sm:pr-0">
              {navItems.map((item) => (
                <li key={item.path} className="shrink-0">
                  <NavLink
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `group relative inline-flex h-11 sm:h-12 items-center px-2.5 sm:px-3 text-sm sm:text-[15px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                        isActive
                          ? 'text-[#F4750E]'
                          : 'text-[#061B38] hover:text-[#F4750E]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span>{item.label}</span>
                        {!isActive && (
                          <span
                            className="pointer-events-none absolute inset-x-2.5 bottom-0 h-[2px] origin-center scale-x-0 bg-[#F4750E]/45 transition-transform duration-200 ease-out group-hover:scale-x-100"
                            aria-hidden="true"
                          />
                        )}
                        {isActive && (
                          <motion.span
                            layoutId="pk-active-nav-indicator"
                            transition={{
                              duration: MOTION_TIMING.navIndicator,
                              ease: EDITORIAL_EASE,
                            }}
                            className="absolute inset-x-2 bottom-0 h-[3px] bg-[#F4750E]"
                            aria-hidden="true"
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </LayoutGroup>
          {/* Subtle scroll-continuation fade on narrow screens */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent sm:hidden"
          />
        </div>
        <TopProgressBar />
      </nav>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="मोबाइल नेभिगेसन मेनु">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: MOTION_TIMING.micro, ease: EDITORIAL_EASE }}
              onClick={() => dispatch(closeAllOverlays())}
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: MOTION_TIMING.drawer, ease: EDITORIAL_EASE }}
              className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col bg-white border-l border-[#E5E5E5] shadow-xl overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
                <BrandLogo
                  variant="compact"
                  size="small"
                  onClick={() => dispatch(closeAllOverlays())}
                  className="min-w-0"
                />
                <button
                  type="button"
                  onClick={() => dispatch(closeAllOverlays())}
                  aria-label="मेनु बन्द गर्नुहोस्"
                  className="inline-flex h-10 w-10 items-center justify-center border border-[#E5E5E5] text-[#061B38] hover:border-[#061B38] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-5 border-b border-[#E5E5E5]">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="समाचार खोज्नुहोस्..."
                    className="h-11 flex-1 border border-[#E5E5E5] bg-[#F5F6F7] px-3 text-sm text-[#061B38] focus:border-[#F4750E] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="खोज्नुहोस्"
                    className="inline-flex h-11 w-11 items-center justify-center bg-[#F4750E] text-white shrink-0 cursor-pointer"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>

              <nav className="flex-1 px-5 py-4" aria-label="मोबाइल वर्ग मेनु">
                <p className="mb-2 text-xs font-semibold text-[#777777]">
                  समाचार वर्गहरू
                </p>
                <ul className="divide-y divide-[#E5E5E5]">
                  {navItems.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.path === '/'}
                        className={({ isActive }) =>
                          `flex min-h-[44px] items-center justify-between py-2.5 text-[15px] font-semibold transition-colors ${
                            isActive
                              ? 'text-[#F4750E]'
                              : 'text-[#061B38] hover:text-[#F4750E]'
                          }`
                        }
                      >
                        <span>{item.label}</span>
                        <span className="font-[family-name:var(--font-english)] text-xs font-normal text-[#777777]">
                          {item.englishLabel}
                        </span>
                      </NavLink>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-5 border-t border-[#E5E5E5]">
                  <p className="mb-2 text-xs font-semibold text-[#777777]">
                    संस्थागत जानकारी
                  </p>
                  <ul className="space-y-1">
                    {INFO_NAV_ITEMS.map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className="flex min-h-[40px] items-center text-sm text-[#555555] hover:text-[#F4750E]"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </nav>

              <div className="border-t border-[#E5E5E5] bg-[#F5F6F7] px-5 py-4 text-xs text-[#777777]">
                <p className="font-semibold text-[#061B38]">{BRAND.company}</p>
                <p className="mt-0.5">{general.location || BRAND.location}</p>
                <p className="mt-0.5 font-[family-name:var(--font-english)]">
                  {general.contactEmail || BRAND.email}
                </p>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
