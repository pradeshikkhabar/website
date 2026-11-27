import { ArrowLeft, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { CATEGORIES } from '../config/categories';
import { useDocumentSeo } from '../utils/seo';

export function NotFoundPage() {
  useDocumentSeo({
    title: `पृष्ठ फेला परेन (404) | ${BRAND.nepaliName}`,
    description: 'तपाईँले खोज्नुभएको पृष्ठ फेला परेन। प्रदेशिक खबरको गृहपृष्ठमा जानुहोस्।',
    noIndex: true,
  });

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-2xl border border-[#E5E5E5] bg-[#F5F6F7] p-8 sm:p-12 text-center">
        <p className="font-[family-name:var(--font-english)] text-5xl font-extrabold text-[#C62828] tabular-nums">
          404
        </p>
        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#202124]">
          तपाईँले खोज्नुभएको पृष्ठ फेला परेन
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#555555] leading-relaxed">
          उक्त लिङ्क हटाइएको, सारिएको वा गलत टाइप भएको हुन सक्छ। कृपया गृहपृष्ठमा फर्कनुहोस्
          वा समाचार खोज प्रयोग गर्नुहोस्।
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 bg-[#C62828] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#A31F1F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>गृहपृष्ठमा जानुहोस्</span>
          </Link>
          <Link
            to="/search"
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#202124] bg-white px-6 text-sm font-semibold text-[#202124] transition-colors hover:bg-[#202124] hover:text-white"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>समाचार खोज्नुहोस्</span>
          </Link>
        </div>

        <div className="mt-8 border-t border-[#E5E5E5] pt-5">
          <p className="mb-2.5 text-xs font-semibold text-[#777777]">मुख्य समाचार वर्गहरू</p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
            {CATEGORIES.map((category) => (
              <Link
                key={category.slug}
                to={`/category/${category.slug}`}
                className="font-medium text-[#202124] hover:text-[#C62828] hover:underline"
              >
                {category.nepaliName}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
