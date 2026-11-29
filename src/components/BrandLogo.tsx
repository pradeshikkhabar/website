import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { useAppSelector } from '../store/hooks';
import { useResolvedMediaUrl } from '../config/assets';

export type BrandLogoVariant =
  | 'primary'
  | 'horizontal'
  | 'compact'
  | 'icon'
  | 'white'
  | 'monochrome';

export type BrandLogoSize = 'small' | 'medium' | 'large';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  className?: string;
  showTagline?: boolean;
  showDescriptor?: boolean;
  subtitleOverride?: string;
  linkToHome?: boolean;
  to?: string;
  onClick?: () => void;
}

const HORIZONTAL_HEIGHTS: Record<BrandLogoSize, string> = {
  small: 'h-8 sm:h-9',
  medium: 'h-10 sm:h-12',
  large: 'h-12 sm:h-14 md:h-16',
};

const PRIMARY_HEIGHTS: Record<BrandLogoSize, string> = {
  small: 'h-10 sm:h-12',
  medium: 'h-12 sm:h-14',
  large: 'h-14 sm:h-16 md:h-[72px]',
};

const ICON_SIZES: Record<BrandLogoSize, string> = {
  small: 'h-7 max-w-[64px]',
  medium: 'h-9 max-w-[96px]',
  large: 'h-11 max-w-[120px]',
};

export function BrandLogo({
  variant = 'horizontal',
  size = 'medium',
  className = '',
  showTagline = false,
  showDescriptor,
  subtitleOverride,
  linkToHome = true,
  to,
  onClick,
}: BrandLogoProps) {
  const general = useAppSelector((state) => state.cms.settings.general);
  const customLogoUrl = useResolvedMediaUrl(general.logoUrl);

  const nepaliName = general.nepaliBrandName || BRAND.nepaliName;
  const englishName = general.siteName || BRAND.englishName;
  const rawDescriptor = general.descriptor || BRAND.descriptor;
  const descriptor =
    rawDescriptor.trim() === 'NEWS • MEDIA • INFORMATION' ? '' : rawDescriptor.trim();
  const tagline = general.tagline || BRAND.tagline;

  const isPrimary = variant === 'primary';
  const isCompact = variant === 'compact';
  const isIcon = variant === 'icon';
  const isWhite = variant === 'white';
  const isMonochrome = variant === 'monochrome';

  const shouldShowDescriptor =
    showDescriptor ?? (!isCompact && !isIcon && !subtitleOverride);

  const logoSrc = customLogoUrl || BRAND.logos.primary;
  const altText = `${nepaliName} — ${englishName}`;

  const imageClass = isMonochrome
    ? 'w-auto object-contain grayscale contrast-125'
    : 'w-auto object-contain';

  const content = isIcon ? (
    <span className="inline-flex shrink-0 items-center justify-center bg-white px-1 py-0.5">
      <img
        src={logoSrc}
        alt={altText}
        className={`${ICON_SIZES[size]} ${imageClass}`}
      />
    </span>
  ) : isPrimary ? (
    <span className="inline-flex flex-col items-center text-center">
      <img
        src={logoSrc}
        alt={altText}
        className={`${PRIMARY_HEIGHTS[size]} ${imageClass}`}
      />
      {(subtitleOverride || (shouldShowDescriptor && descriptor)) && (
        <span className="mt-2 font-[family-name:var(--font-english)] text-[10px] font-bold uppercase tracking-[0.18em] text-[#555555]">
          {subtitleOverride || descriptor}
        </span>
      )}
      {showTagline && (
        <span className="mt-1.5 text-xs sm:text-sm font-medium text-[#555555]">
          {tagline}
        </span>
      )}
    </span>
  ) : isCompact ? (
    <span className="inline-flex flex-col items-start min-w-0">
      <img
        src={logoSrc}
        alt={altText}
        className={`h-8 sm:h-9 max-w-[160px] ${imageClass}`}
      />
      {subtitleOverride && (
        <span className="mt-1 font-[family-name:var(--font-english)] text-[10px] font-extrabold tracking-[0.14em] text-[#F4750E] whitespace-nowrap">
          {subtitleOverride}
        </span>
      )}
    </span>
  ) : (
    <span className="inline-flex flex-col items-start min-w-0">
      <span
        className={
          isWhite
            ? 'inline-flex items-center bg-white px-3 py-2 shadow-xs'
            : 'inline-flex items-center'
        }
      >
        <img
          src={logoSrc}
          alt={altText}
          className={`${HORIZONTAL_HEIGHTS[size]} ${imageClass}`}
        />
      </span>

      {(subtitleOverride || (showTagline && tagline)) && (
        <span
          className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 leading-snug ${
            isWhite ? 'text-neutral-300' : 'text-[#555555]'
          }`}
        >
          {subtitleOverride && (
            <span className="font-[family-name:var(--font-english)] text-[10px] font-extrabold tracking-[0.14em] text-[#F4750E] whitespace-nowrap">
              {subtitleOverride}
            </span>
          )}
          {showTagline && (
            <span className="text-xs sm:text-sm font-medium truncate">
              {tagline}
            </span>
          )}
        </span>
      )}

      {shouldShowDescriptor && descriptor && !showTagline && !subtitleOverride && (
        <span
          className={`mt-1.5 font-[family-name:var(--font-english)] text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap ${
            isWhite ? 'text-neutral-400' : 'text-[#666666]'
          }`}
        >
          {descriptor}
        </span>
      )}
    </span>
  );

  const destination = to ?? (linkToHome ? '/' : undefined);

  if (destination) {
    return (
      <Link
        to={destination}
        onClick={onClick}
        aria-label={altText}
        className={`group inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4750E] ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <span className={`inline-flex items-center ${className}`} aria-label={altText}>
      {content}
    </span>
  );
}
