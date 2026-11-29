import { LayoutDashboard, Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND, INFO_NAV_ITEMS } from '../../config/brand';
import { useAppSelector } from '../../store/hooks';
import { BrandLogo } from '../BrandLogo';

export function Footer() {
  const currentYear = new Date().getFullYear();
  const categories = useAppSelector((state) => state.cms.categories);
  const settings = useAppSelector((state) => state.cms.settings);

  const activeCategories = categories.filter((c) => c.isActive);
  const hasSocialLinks = Boolean(
    settings.social.facebook ||
      settings.social.instagram ||
      settings.social.youtube ||
      settings.social.twitter
  );

  return (
    <footer className="mt-16 border-t-4 border-[#F4750E] bg-[#061B38] text-neutral-300">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-12 sm:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Column 1: Brand Identity & Company Intro */}
          <div className="md:col-span-5">
            <BrandLogo variant="white" size="medium" />
            <p className="mt-4 text-sm font-medium text-white">
              {settings.general.tagline || BRAND.tagline}
            </p>
            <p className="mt-3 max-w-md text-sm text-neutral-400 leading-relaxed">
              {settings.footer.companyDescription || BRAND.positioningNepali}
            </p>

            <div className="mt-5 space-y-2 text-sm text-neutral-300">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#F4750E] shrink-0" aria-hidden="true" />
                <span>
                  {settings.general.location || BRAND.location} (
                  {settings.general.locationNepali || BRAND.locationNepali})
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#F4750E] shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${settings.general.contactEmail || BRAND.email}`}
                  className="font-[family-name:var(--font-english)] hover:text-white hover:underline"
                >
                  {settings.general.contactEmail || BRAND.email}
                </a>
              </p>
            </div>

            {hasSocialLinks && (
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-semibold text-neutral-300 font-[family-name:var(--font-english)]">
                {settings.social.facebook && (
                  <a
                    href={settings.social.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white hover:underline"
                  >
                    Facebook
                  </a>
                )}
                {settings.social.instagram && (
                  <a
                    href={settings.social.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white hover:underline"
                  >
                    Instagram
                  </a>
                )}
                {settings.social.youtube && (
                  <a
                    href={settings.social.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white hover:underline"
                  >
                    YouTube
                  </a>
                )}
                {settings.social.twitter && (
                  <a
                    href={settings.social.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white hover:underline"
                  >
                    Twitter / X
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Column 2: Main News Categories */}
          <div className="md:col-span-4">
            <h2 className="text-sm font-bold text-white border-b border-white/15 pb-2.5">
              मुख्य समाचार वर्गहरू
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {activeCategories.map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/category/${category.slug}`}
                    className="text-neutral-300 transition-colors hover:text-white"
                  >
                    {category.nepaliName}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/videos"
                  className="text-neutral-300 transition-colors hover:text-white"
                >
                  भिडियो समाचार
                </Link>
              </li>
              <li>
                <Link
                  to="/search"
                  className="text-neutral-300 transition-colors hover:text-white"
                >
                  समाचार खोज
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Institutional, Legal & Admin Dashboard */}
          <div className="md:col-span-3">
            <h2 className="text-sm font-bold text-white border-b border-white/15 pb-2.5">
              प्रकाशन तथा नीति
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {INFO_NAV_ITEMS.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="text-neutral-300 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2 border-t border-white/10">
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-300 transition-colors hover:text-white"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#F4750E]" aria-hidden="true" />
                  <span>Admin Dashboard</span>
                </Link>
              </li>
            </ul>
            <p className="mt-5 text-xs text-neutral-400 leading-relaxed">
              प्रकाशक: {BRAND.company}
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-neutral-400">
          <p className="font-[family-name:var(--font-english)]">
            {settings.footer.copyrightText ||
              `© ${currentYear} ${BRAND.company}. All Rights Reserved.`}
          </p>
          <p className="font-[family-name:var(--font-english)] tracking-wider text-neutral-500">
            {settings.general.siteName || BRAND.englishName} ·{' '}
            {settings.general.location || BRAND.location}
          </p>
        </div>
      </div>
    </footer>
  );
}
