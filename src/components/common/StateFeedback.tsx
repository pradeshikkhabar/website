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

export function BreakingTickerSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="ब्रेकिङ न्युज लोड हुँदैछ"
      className="border-b border-[#E5E5E5] bg-[#061B38]"
    >
      <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 sm:px-6 py-2 animate-pulse">
        <span className="h-5 w-14 shrink-0 bg-[#F4750E]/80" />
        <div className="h-4 flex-1 max-w-xl bg-white/15" />
      </div>
    </div>
  );
}

export function ArticleDetailSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 animate-pulse"
      aria-busy="true"
      aria-label="समाचार विवरण लोड हुँदैछ"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-5">
          <div className="h-3.5 w-48 bg-[#E5E5E5]" />
          <div className="h-10 w-full bg-[#E5E5E5]" />
          <div className="h-10 w-4/5 bg-[#E5E5E5]" />
          <div className="h-5 w-full bg-[#F5F6F7]" />
          <div className="flex items-center gap-4 pt-1">
            <div className="h-4 w-32 bg-[#E5E5E5]" />
            <div className="h-4 w-24 bg-[#F5F6F7]" />
            <div className="h-4 w-20 bg-[#F5F6F7]" />
          </div>
          <div className="aspect-[16/10] w-full bg-[#F5F6F7]" />
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full bg-[#F5F6F7]" />
            <div className="h-4 w-full bg-[#F5F6F7]" />
            <div className="h-4 w-5/6 bg-[#F5F6F7]" />
            <div className="h-4 w-full bg-[#F5F6F7]" />
            <div className="h-4 w-3/4 bg-[#F5F6F7]" />
          </div>
        </div>
        <aside className="lg:col-span-4 space-y-5">
          <div className="h-6 w-36 bg-[#E5E5E5]" />
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="flex gap-3 pb-4 border-b border-[#E5E5E5]">
              <div className="w-20 aspect-[4/3] bg-[#F5F6F7] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-full bg-[#E5E5E5]" />
                <div className="h-4 w-3/4 bg-[#F5F6F7]" />
              </div>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}

export function PageRouteSkeleton() {
  return (
    <div
      className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10 space-y-8 animate-pulse"
      aria-busy="true"
      aria-label="पृष्ठ लोड हुँदैछ"
    >
      <div className="space-y-3">
        <div className="h-4 w-32 bg-[#E5E5E5]" />
        <div className="h-8 w-64 bg-[#E5E5E5]" />
      </div>
      <NewsGridSkeleton count={6} />
    </div>
  );
}

export function AdminWorkspaceSkeleton() {
  return (
    <div
      className="space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Admin data loading"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-52 bg-[#E5E5E5]" />
          <div className="h-4 w-72 bg-[#F5F6F7]" />
        </div>
        <div className="h-10 w-36 bg-[#E5E5E5]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="border border-[#E5E5E5] bg-white p-5 space-y-3"
          >
            <div className="h-3.5 w-24 bg-[#E5E5E5]" />
            <div className="h-8 w-16 bg-[#E5E5E5]" />
            <div className="h-3 w-32 bg-[#F5F6F7]" />
          </div>
        ))}
      </div>

      <div className="border border-[#E5E5E5] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-9 w-64 bg-[#F5F6F7]" />
          <div className="h-9 w-40 bg-[#F5F6F7]" />
        </div>
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between gap-4 border-t border-[#E5E5E5] pt-4"
          >
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 bg-[#E5E5E5]" />
              <div className="h-3 w-1/3 bg-[#F5F6F7]" />
            </div>
            <div className="h-6 w-20 bg-[#F5F6F7]" />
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
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center text-[#F4750E]">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="text-sm sm:text-base font-medium text-[#061B38]">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 bg-[#061B38] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#F4750E] cursor-pointer"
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
      <h3 className="text-lg font-bold text-[#061B38]">{title}</h3>
      {description && (
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#777777] leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
