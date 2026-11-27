import { useEffect, useState } from 'react';
import { Newspaper } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { useResolvedMediaUrl } from '../../services/mediaIndexedDb';

interface EditorialImageProps {
  src: string;
  alt: string;
  aspectClass?: string;
  priority?: boolean;
  className?: string;
}

export function EditorialImage({
  src,
  alt,
  aspectClass = 'aspect-[16/10]',
  priority = false,
  className = '',
}: EditorialImageProps) {
  const resolvedSrc = useResolvedMediaUrl(src);
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    setLoaded(false);
  }, [resolvedSrc]);

  return (
    <div
      className={`relative overflow-hidden bg-[#F5F6F7] ${aspectClass} ${className}`}
    >
      {/* Subtle skeleton placeholder until the photograph finishes loading */}
      {!loaded && !hasError && resolvedSrc && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-[#EAECEF]"
        />
      )}

      {!hasError && resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover transform-gpu transition-[opacity,transform] duration-300 ease-out group-hover:scale-[1.03] ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#F5F6F7] p-6 text-center text-[#777777]">
          <Newspaper className="h-7 w-7 text-[#C62828]/70" strokeWidth={1.5} />
          <span className="text-xs font-medium text-[#202124]">
            {BRAND.nepaliName}
          </span>
        </div>
      )}
    </div>
  );
}
