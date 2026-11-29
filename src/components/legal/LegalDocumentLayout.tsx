import type { MouseEvent } from 'react';
import { Calendar, FileText, Mail, MapPin, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { scrollToAnchorSmooth } from '../../utils/motionConfig';
import { toNepaliDigits } from '../../utils/nepaliDate';

export interface LegalSectionItem {
  id: string;
  numberNepali: string;
  titleNepali: string;
  titleEnglish: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalKeySummary {
  titleNepali: string;
  titleEnglish: string;
  points: string[];
}

interface LegalDocumentLayoutProps {
  nepaliTitle: string;
  englishTitle: string;
  subtitle: string;
  lastUpdatedNepali: string;
  lastUpdatedEnglish: string;
  lastUpdatedIso: string;
  keySummary?: LegalKeySummary;
  sections: LegalSectionItem[];
  companionDoc: {
    label: string;
    englishLabel: string;
    path: string;
  };
}

export function LegalDocumentLayout({
  nepaliTitle,
  englishTitle,
  subtitle,
  lastUpdatedNepali,
  lastUpdatedEnglish,
  lastUpdatedIso,
  keySummary,
  sections,
  companionDoc,
}: LegalDocumentLayoutProps) {
  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    event.preventDefault();
    const hash = `#${sectionId}`;
    if (window.history?.replaceState) {
      window.history.replaceState(null, '', hash);
    }
    scrollToAnchorSmooth(hash);
  };

  return (
    <div className="bg-white">
      {/* Editorial Page Masthead */}
      <section className="border-b border-[#E5E5E5] bg-[#F5F6F7]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-9 sm:py-11">
          <nav
            aria-label="ब्रेडक्रम्ब"
            className="mb-3 flex items-center gap-2 text-xs text-[#777777]"
          >
            <Link to="/" className="hover:text-[#F4750E] transition-colors">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#061B38]">{nepaliTitle}</span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-[#061B38] tracking-tight">
                  {nepaliTitle}
                </h1>
                <span className="font-[family-name:var(--font-english)] text-sm font-semibold tracking-wider text-[#F4750E]">
                  {englishTitle}
                </span>
              </div>
              <p className="mt-3 text-sm sm:text-base text-[#555555] leading-relaxed">
                {subtitle}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-[#555555]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#061B38]">
                  <Calendar className="h-4 w-4 text-[#F4750E]" aria-hidden="true" />
                  <span>अन्तिम अद्यावधिक:</span>
                </span>
                <time dateTime={lastUpdatedIso} className="font-medium text-[#061B38] tabular-nums">
                  {lastUpdatedNepali}
                </time>
                <span className="text-[#CCCCCC]" aria-hidden="true">
                  ·
                </span>
                <time
                  dateTime={lastUpdatedIso}
                  className="font-[family-name:var(--font-english)] text-[#555555]"
                >
                  Last Updated: {lastUpdatedEnglish}
                </time>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex min-h-[42px] items-center gap-2 self-start sm:self-end border border-[#CCCCCC] bg-white px-4 text-xs sm:text-sm font-semibold text-[#061B38] transition-colors hover:border-[#061B38] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>प्रिन्ट गर्नुहोस्</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Editorial Reading Layout */}
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Primary Legal Prose Column */}
          <div className="lg:col-span-8 max-w-[72ch]">
            {/* Compact Mobile Table of Contents */}
            <details className="mb-8 border border-[#E5E5E5] bg-[#F5F6F7] p-4 lg:hidden no-print">
              <summary className="cursor-pointer text-sm font-bold text-[#061B38] select-none">
                विषयसूची हेर्नुहोस् ({toNepaliDigits(sections.length)} खण्डहरू)
              </summary>
              <ol className="mt-3 space-y-2 border-t border-[#E5E5E5] pt-3 text-sm">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      onClick={(event) => handleAnchorClick(event, section.id)}
                      className="flex items-baseline gap-2 text-[#444444] transition-colors hover:text-[#F4750E]"
                    >
                      <span className="font-semibold text-[#F4750E] tabular-nums">
                        {section.numberNepali}.
                      </span>
                      <span>{section.titleNepali}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </details>

            {/* Editorial Key Summary Box */}
            {keySummary && keySummary.points.length > 0 && (
              <div className="mb-8 border border-[#E5E5E5] border-l-4 border-l-[#F4750E] bg-[#FAFAFA] p-5 sm:p-6">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E5E5] pb-2">
                  <h2 className="text-base font-bold text-[#061B38]">
                    {keySummary.titleNepali}
                  </h2>
                  <span className="font-[family-name:var(--font-english)] text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
                    {keySummary.titleEnglish}
                  </span>
                </div>
                <ul className="space-y-2 pl-5 list-disc text-sm leading-relaxed text-[#333333]">
                  {keySummary.points.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Structured Legal Sections */}
            <div className="divide-y divide-[#E5E5E5]">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-20 py-7 first:pt-0 last:pb-0"
                >
                  <div className="mb-3.5">
                    <h2 className="text-xl sm:text-[1.35rem] font-bold text-[#061B38] leading-snug">
                      <span className="mr-2 text-[#F4750E] tabular-nums">
                        {section.numberNepali}.
                      </span>
                      <span>{section.titleNepali}</span>
                    </h2>
                    <p className="mt-0.5 font-[family-name:var(--font-english)] text-xs font-semibold tracking-wider text-[#777777]">
                      {section.titleEnglish}
                    </p>
                  </div>

                  <div className="space-y-4 text-[15px] sm:text-base leading-[1.85] text-[#252525]">
                    {section.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5 pl-5 list-disc text-[15px] sm:text-base leading-[1.8] text-[#333333]">
                      {section.bullets.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </div>

          {/* Sticky Editorial Index & Institutional Details Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-16 space-y-6 no-print">
            {/* Desktop Table of Contents */}
            <nav
              aria-label="दस्तावेज विषयसूची"
              className="hidden lg:block border border-[#E5E5E5] bg-[#F5F6F7] p-5"
            >
              <div className="mb-3.5 border-t-2 border-t-[#061B38] border-b border-b-[#E5E5E5] pt-2.5 pb-2">
                <h2 className="text-base font-bold text-[#061B38]">विषयसूची</h2>
                <p className="font-[family-name:var(--font-english)] text-[11px] font-medium tracking-wider text-[#777777]">
                  Table of Contents
                </p>
              </div>
              <ol className="space-y-2 text-sm">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      onClick={(event) => handleAnchorClick(event, section.id)}
                      className="group flex items-baseline gap-2 py-0.5 text-[#444444] transition-colors hover:text-[#F4750E]"
                    >
                      <span className="w-5 shrink-0 text-xs font-bold text-[#F4750E] tabular-nums">
                        {section.numberNepali}.
                      </span>
                      <span className="leading-snug">{section.titleNepali}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {/* Publisher & Legal Desk Contact */}
            <div className="border border-[#E5E5E5] bg-white p-5">
              <div className="mb-3.5 border-t-2 border-t-[#F4750E] border-b border-b-[#E5E5E5] pt-2.5 pb-2">
                <h2 className="text-base font-bold text-[#061B38]">प्रकाशक तथा सम्पर्क</h2>
                <p className="font-[family-name:var(--font-english)] text-[11px] font-medium tracking-wider text-[#777777]">
                  Publisher Information
                </p>
              </div>

              <div className="space-y-3 text-sm text-[#444444]">
                <div>
                  <p className="font-bold text-[#061B38]">{BRAND.nepaliName}</p>
                  <p className="font-[family-name:var(--font-english)] text-xs font-semibold text-[#F4750E] tracking-wider">
                    {BRAND.englishName}
                  </p>
                  <p className="mt-1 text-xs text-[#555555]">{BRAND.tagline}</p>
                </div>

                <div className="border-t border-[#E5E5E5] pt-3 space-y-2 text-xs sm:text-sm">
                  <p className="font-[family-name:var(--font-english)] font-semibold text-[#061B38]">
                    {BRAND.company}
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin
                      className="h-4 w-4 text-[#F4750E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      {BRAND.location} ({BRAND.locationNepali})
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Mail
                      className="h-4 w-4 text-[#F4750E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <a
                      href={`mailto:${BRAND.email}`}
                      className="font-[family-name:var(--font-english)] font-medium text-[#F4750E] hover:underline break-all"
                    >
                      {BRAND.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>

            {/* Companion Legal Document & Contact Links */}
            <div className="border border-[#E5E5E5] bg-[#F5F6F7] p-5">
              <h2 className="text-sm font-bold text-[#061B38] border-b border-[#E5E5E5] pb-2">
                सम्बन्धित नीति तथा पृष्ठहरू
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <Link
                    to={companionDoc.path}
                    className="flex items-center justify-between gap-2 font-semibold text-[#061B38] hover:text-[#F4750E] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[#F4750E] shrink-0" aria-hidden="true" />
                      <span>{companionDoc.label}</span>
                    </span>
                    <span className="font-[family-name:var(--font-english)] text-xs font-normal text-[#777777]">
                      {companionDoc.englishLabel}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="block text-[#444444] hover:text-[#F4750E] transition-colors"
                  >
                    हाम्रो बारेमा (About Us)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="block text-[#444444] hover:text-[#F4750E] transition-colors"
                  >
                    सम्पर्क (Contact)
                  </Link>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
