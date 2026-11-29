import { Calendar, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../config/brand';
import { useGetBreakingNewsQuery } from '../../services/newsApi';
import { useAppSelector } from '../../store/hooks';
import { formatEnglishFullDate, formatNepaliFullDate } from '../../utils/nepaliDate';

export function TopInfoBar() {
  const now = new Date();
  const nepaliDate = formatNepaliFullDate(now);
  const englishDate = formatEnglishFullDate(now);
  const settings = useAppSelector((state) => state.cms.settings);
  const { data: breakingData } = useGetBreakingNewsQuery();
  const topBreaking = settings?.homepage?.showBreakingNews
    ? breakingData?.items?.[0]
    : undefined;

  return (
    <div className="border-b border-[#E5E5E5] bg-[#F5F6F7] text-xs text-[#555555]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-1.5 px-4 sm:px-6 py-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Calendar className="h-3.5 w-3.5 text-[#F4750E] shrink-0" aria-hidden="true" />
          <span className="font-medium text-[#061B38] tabular-nums">{nepaliDate}</span>
          <span className="text-[#CCCCCC]" aria-hidden="true">
            |
          </span>
          <span className="font-[family-name:var(--font-english)] text-[#555555]">
            {englishDate}
          </span>
          <span className="hidden md:inline text-[#CCCCCC]" aria-hidden="true">
            |
          </span>
          <span className="hidden md:inline text-[#777777]">
            {settings.general.locationNepali || BRAND.locationNepali}
          </span>
        </div>

        {topBreaking && (
          <Link
            to={`/news/${topBreaking.slug}`}
            className="hidden lg:inline-flex items-center gap-2 max-w-md truncate text-[#061B38] hover:text-[#F4750E] transition-colors"
          >
            <span className="shrink-0 font-bold text-[#F4750E] tracking-wide">
              ताजा अपडेट:
            </span>
            <span className="truncate font-medium">{topBreaking.title}</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#F4750E]" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
}
