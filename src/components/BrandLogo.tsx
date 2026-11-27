import { Link } from 'react-router-dom';
import { BRAND } from '../config/brand';
import { useAppSelector } from '../store/hooks';
import { useResolvedMediaUrl } from '../services/mediaIndexedDb';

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

const EMBLEM_SIZES: Record<BrandLogoSize, string> = {
  small: 'h-9 w-9',
  medium: 'h-11 w-11 sm:h-12 sm:w-12',
  large: 'h-12 w-12 sm:h-14 sm:w-14',
};

const NEPALI_TEXT_SIZES: Record<BrandLogoSize, string> = {
  small: 'text-base sm:text-lg',
  medium: 'text-xl sm:text-2xl',
  large: 'text-2xl sm:text-3xl md:text-[2.05rem]',
};

const ENGLISH_TEXT_SIZES: Record<BrandLogoSize, string> = {
  small: 'text-[10px] tracking-[0.14em]',
  medium: 'text-[11px] tracking-[0.15em]',
  large: 'text-[11px] sm:text-xs tracking-[0.16em]',
};

function BrandEmblem({
  variant,
  sizeClass,
  customLogoUrl,
  alt,
}: {
  variant: BrandLogoVariant;
  sizeClass: string;
  customLogoUrl: string | null;
  alt: string;
}) {
  const isWhite = variant === 'white';
  const isMonochrome = variant === 'monochrome';

  if (customLogoUrl) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden border ${sizeClass} ${
          isWhite
            ? 'border-white/25 bg-white p-0.5'
            : 'border-[#E5E5E5] bg-white p-0.5'
        }`}
      >
        <img
          src={customLogoUrl}
          alt={alt}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  // Official geometric broadsheet seal SVG (syncs identically with /public/logo-icon.svg)
  const bodyFill = isMonochrome ? '#202124' : BRAND.colors.primary;
  const foldFill = isWhite
    ? '#FFFFFF'
    : isMonochrome
      ? '#555555'
      : BRAND.colors.secondary;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${sizeClass}`}
      aria-hidden={variant !== 'icon' ? true : undefined}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        role={variant === 'icon' ? 'img' : undefined}
        aria-label={variant === 'icon' ? alt : undefined}
        className="h-full w-full block"
      >
        <path d="M0 0H48L64 16V64H0V0Z" fill={bodyFill} />
        <path d="M48 0L64 16H48V0Z" fill={foldFill} />
        <rect x="9" y="11" width="32" height="2.8" fill="#FFFFFF" opacity="0.92" />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M9 19H22.5C27 19 29.8 21.5 29.8 26.1C29.8 30.7 27 33.2 22.5 33.2H14.8V47H9V19ZM14.8 23.8V28.4H21.8C23.5 28.4 24.4 27.5 24.4 26.1C24.4 24.7 23.5 23.8 21.8 23.8H14.8Z"
          fill="#FFFFFF"
        />
        <path
          d="M34 19H39.8V31.4L48.2 19H54.8L45.4 32.3L55.4 47H48.6L41.2 35.8L39.8 37.8V47H34V19Z"
          fill="#FFFFFF"
        />
        <rect x="9" y="52.5" width="46" height="2.8" fill="#FFFFFF" opacity="0.92" />
      </svg>
    </span>
  );
}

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
  const descriptor = general.descriptor || BRAND.descriptor;
  const tagline = general.tagline || BRAND.tagline;

  const isPrimary = variant === 'primary';
  const isCompact = variant === 'compact';
  const isIcon = variant === 'icon';
  const isWhite = variant === 'white';
  const isMonochrome = variant === 'monochrome';

  const shouldShowDescriptor =
    showDescriptor ?? (!isCompact && !isIcon && !subtitleOverride);

  const emblemSizeClass = isCompact
    ? 'h-9 w-9'
    : isIcon
      ? size === 'small'
        ? 'h-8 w-8'
        : size === 'large'
          ? 'h-14 w-14'
          : 'h-10 w-10'
      : EMBLEM_SIZES[size];

  const altText = `${nepaliName} — ${englishName}`;

  const content = isIcon ? (
    <BrandEmblem
      variant={variant}
      sizeClass={emblemSizeClass}
      customLogoUrl={customLogoUrl}
      alt={altText}
    />
  ) : isPrimary ? (
    <span className="inline-flex flex-col items-center text-center">
      <BrandEmblem
        variant={variant}
        sizeClass={emblemSizeClass}
        customLogoUrl={customLogoUrl}
        alt={altText}
      />
      <span
        className={`mt-2.5 font-extrabold tracking-tight leading-none text-[#202124] ${NEPALI_TEXT_SIZES[size]}`}
      >
        {nepaliName}
      </span>
      <span
        className="mt-2 h-[2px] w-20 bg-[#C8102E]"
        aria-hidden="true"
      />
      <span
        className={`mt-2 font-[family-name:var(--font-english)] font-extrabold text-[#C8102E] ${ENGLISH_TEXT_SIZES[size]}`}
      >
        {subtitleOverride || englishName}
      </span>
      {shouldShowDescriptor && (
        <span className="mt-1 font-[family-name:var(--font-english)] text-[10px] font-semibold tracking-[0.18em] text-[#666666]">
          {descriptor}
        </span>
      )}
      {showTagline && (
        <span className="mt-1.5 text-xs sm:text-sm font-medium text-[#555555]">
          {tagline}
        </span>
      )}
    </span>
  ) : (
    <span className="inline-flex items-center gap-3 min-w-0">
      <BrandEmblem
        variant={variant}
        sizeClass={emblemSizeClass}
        customLogoUrl={customLogoUrl}
        alt={altText}
      />
      {!isCompact && (
        <span
          className={`hidden sm:block w-px self-stretch my-1 shrink-0 ${
            isWhite ? 'bg-white/20' : 'bg-[#E5E5E5]'
          }`}
          aria-hidden="true"
        />
      )}
      <span className="flex flex-col min-w-0">
        <span
          className={`font-extrabold tracking-tight leading-none truncate ${
            isCompact
              ? 'text-base sm:text-lg'
              : NEPALI_TEXT_SIZES[size]
          } ${isWhite ? 'text-white' : 'text-[#202124]'}`}
        >
          {nepaliName}
        </span>

        <span
          className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-[family-name:var(--font-english)] leading-tight ${
            isCompact ? 'text-[10px] tracking-[0.14em]' : ENGLISH_TEXT_SIZES[size]
          }`}
        >
          <span
            className={`font-extrabold whitespace-nowrap ${
              isWhite
                ? 'text-[#F3F4F6]'
                : isMonochrome
                  ? 'text-[#202124]'
                  : 'text-[#C8102E]'
            }`}
          >
            {subtitleOverride || englishName}
          </span>

          {shouldShowDescriptor && (
            <>
              <span
                className={isWhite ? 'text-neutral-500' : 'text-[#999999]'}
                aria-hidden="true"
              >
                ·
              </span>
              <span
                className={`text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap ${
                  isWhite ? 'text-neutral-400' : 'text-[#666666]'
                }`}
              >
                {descriptor}
              </span>
            </>
          )}
        </span>

        {showTagline && (
          <span
            className={`mt-1 text-xs sm:text-sm font-medium truncate ${
              isWhite ? 'text-neutral-300' : 'text-[#555555]'
            }`}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );

  const destination = to ?? (linkToHome ? '/' : undefined);

  if (destination) {
    return (
      <Link
        to={destination}
        onClick={onClick}
        aria-label={altText}
        className={`group inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E] ${className}`}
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
