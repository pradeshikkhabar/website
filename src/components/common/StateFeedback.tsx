import { AlertCircle, RefreshCw } from "lucide-react";

export function NewsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      aria-busy="true"
      aria-label="समाचार लोड हुँदैछ"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="animate-pulse">
          <div className="aspect-[16/10] w-full bg-[#F5F6F7]" />
          <div className="mt-3 h-3 w-28 bg-[#E5E5E5]" />
          <div className="mt-2.5 h-5 w-full bg-[#E5E5E5]" />
          <div className="mt-1.5 h-5 w-4/5 bg-[#E5E5E5]" />
          <div className="mt-2.5 h-3.5 w-full bg-[#F5F6F7]" />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse"
      aria-busy="true"
      aria-label="प्रमुख समाचार लोड हुँदैछ"
    >
      <div className="lg:col-span-7">
        <div className="aspect-[16/10] w-full bg-[#F5F6F7]" />
        <div className="mt-4 h-3.5 w-36 bg-[#E5E5E5]" />
        <div className="mt-3 h-8 w-full bg-[#E5E5E5]" />
        <div className="mt-2 h-8 w-3/4 bg-[#E5E5E5]" />
        <div className="mt-3 h-4 w-full bg-[#F5F6F7]" />
      </div>
      <div className="lg:col-span-5 space-y-5">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="flex gap-4 pb-4 border-b border-[#E5E5E5]">
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 bg-[#E5E5E5]" />
              <div className="h-5 w-full bg-[#E5E5E5]" />
              <div className="h-5 w-4/5 bg-[#E5E5E5]" />
            </div>
            <div className="w-28 aspect-[4/3] bg-[#F5F6F7] shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorNotice({
  message = "समाचार लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="border border-[#E5E5E5] bg-[#F5F6F7] p-6 text-center"
    >
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center text-[#C62828]">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-sm sm:text-base font-medium text-[#202124]">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 bg-[#202124] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#C62828] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>पुनः प्रयास गर्नुहोस्</span>
        </button>
      )}
    </div>
  );
}

export function EmptyNotice({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="border border-[#E5E5E5] bg-[#F5F6F7] px-6 py-10 text-center">
      <h3 className="text-lg font-bold text-[#202124]">{title}</h3>
      {description && (
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#777777] leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
