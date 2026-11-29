import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import { CATEGORY_MAP } from "../../config/categories";
import { useAppSelector } from "../../store/hooks";
import type { NewsArticle } from "../../types/news";
import {
  formatNepaliDateTime,
  formatNepaliRelativeTime,
  formatNepaliShortDate,
} from "../../utils/nepaliDate";
import { EditorialImage } from "./EditorialImage";

type NewsCardVariant =
  | "lead"
  | "secondary"
  | "horizontal"
  | "grid"
  | "compact"
  | "video";

interface NewsCardProps {
  article: NewsArticle;
  variant?: NewsCardVariant;
  priority?: boolean;
  showCategory?: boolean;
  showSummary?: boolean;
  showAuthor?: boolean;
  dark?: boolean;
}

export function NewsCard({
  article,
  variant = "grid",
  priority = false,
  showCategory = true,
  showSummary = true,
  showAuthor = false,
  dark = false,
}: NewsCardProps) {
  const categories = useAppSelector((state) => state.cms.categories);
  const categoryConfig = categories.find((c) => c.slug === article.category) ??
    CATEGORY_MAP[article.category] ?? {
      slug: article.category,
      nepaliName: article.category,
      englishName: article.category,
    };
  const articleHref = `/news/${article.slug}`;
  const categoryHref = `/category/${article.category}`;
  const exactDateText = formatNepaliDateTime(article.publishedAt);
  const dateText =
    variant === "lead"
      ? formatNepaliRelativeTime(article.publishedAt)
      : variant === "horizontal" || variant === "secondary"
        ? formatNepaliRelativeTime(article.publishedAt)
        : formatNepaliShortDate(article.publishedAt);

  if (variant === "lead") {
    return (
      <article className="group flex flex-col transition-transform duration-200 ease-out">
        <Link to={articleHref} className="block overflow-hidden">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            aspectClass="aspect-[16/10]"
            priority={priority}
          />
        </Link>
        <div className="pt-4">
          <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {article.isBreaking && (
              <>
                <span className="font-bold text-[#F4750E] tracking-wide">
                  ताजा
                </span>
                <span className="text-[#777777]" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            {showCategory && (
              <>
                <Link
                  to={categoryHref}
                  className="font-semibold text-[#F4750E] transition-colors duration-150 hover:underline"
                >
                  {categoryConfig.nepaliName}
                </Link>
                <span className="text-[#777777]" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            <time
              dateTime={article.publishedAt}
              title={exactDateText}
              className="text-[#777777] tabular-nums"
            >
              {dateText}
            </time>
            {article.author && (
              <>
                <span className="text-[#777777]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#777777]">{article.author}</span>
              </>
            )}
          </div>

          <h2 className="text-2xl sm:text-[1.75rem] lg:text-[2rem] font-extrabold text-[#061B38] leading-[1.32] tracking-tight">
            <Link
              to={articleHref}
              className="transition-colors duration-200 group-hover:text-[#F4750E]"
            >
              {article.title}
            </Link>
          </h2>

          {showSummary && (
            <p className="mt-3 text-base text-[#444444] leading-[1.7] line-clamp-3">
              {article.summary}
            </p>
          )}
        </div>
      </article>
    );
  }

  if (variant === "secondary") {
    return (
      <article className="group flex gap-4 py-4 first:pt-0 last:pb-0 border-b border-[#E5E5E5] last:border-b-0 transition-colors duration-200">
        <div className="flex-1 min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2 text-xs">
            {showCategory && (
              <>
                <Link
                  to={categoryHref}
                  className="font-semibold text-[#F4750E] transition-colors duration-150 hover:underline"
                >
                  {categoryConfig.nepaliName}
                </Link>
                <span className="text-[#777777]" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            <time
              dateTime={article.publishedAt}
              className="text-[#777777] tabular-nums"
            >
              {dateText}
            </time>
          </div>
          <h3 className="text-base sm:text-[1.0625rem] font-bold text-[#061B38] leading-[1.42]">
            <Link
              to={articleHref}
              className="transition-colors duration-200 group-hover:text-[#F4750E]"
            >
              {article.title}
            </Link>
          </h3>
          {showSummary && (
            <p className="mt-1.5 hidden sm:line-clamp-2 text-sm text-[#555555] leading-relaxed">
              {article.summary}
            </p>
          )}
        </div>
        <Link to={articleHref} className="w-28 sm:w-32 shrink-0 self-start">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            aspectClass="aspect-[4/3]"
          />
        </Link>
      </article>
    );
  }

  if (variant === "horizontal") {
    return (
      <article className="group grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-5 py-5 first:pt-0 border-b border-[#E5E5E5] transition-colors duration-200">
        <Link to={articleHref} className="sm:col-span-4 block overflow-hidden">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            aspectClass="aspect-[16/10]"
          />
        </Link>
        <div className="sm:col-span-8 flex flex-col justify-center">
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            {showCategory && (
              <>
                <Link
                  to={categoryHref}
                  className="font-semibold text-[#F4750E] transition-colors duration-150 hover:underline"
                >
                  {categoryConfig.nepaliName}
                </Link>
                <span className="text-[#777777]" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            <time
              dateTime={article.publishedAt}
              className="text-[#777777] tabular-nums"
            >
              {dateText}
            </time>
            {showAuthor && article.author && (
              <>
                <span className="text-[#777777]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#777777]">{article.author}</span>
              </>
            )}
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-[#061B38] leading-[1.4]">
            <Link
              to={articleHref}
              className="transition-colors duration-200 group-hover:text-[#F4750E]"
            >
              {article.title}
            </Link>
          </h3>
          {showSummary && (
            <p className="mt-2 text-sm sm:text-[15px] text-[#555555] leading-relaxed line-clamp-2">
              {article.summary}
            </p>
          )}
        </div>
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article className="group py-3.5 first:pt-0 last:pb-0 border-b border-[#E5E5E5] last:border-b-0">
        <div className="mb-1 flex items-center gap-2 text-xs text-[#777777]">
          {showCategory && (
            <>
              <Link
                to={categoryHref}
                className="font-semibold text-[#F4750E] hover:underline"
              >
                {categoryConfig.nepaliName}
              </Link>
              <span aria-hidden="true">·</span>
            </>
          )}
          <time dateTime={article.publishedAt} className="tabular-nums">
            {dateText}
          </time>
        </div>
        <h3 className="text-[15px] font-semibold text-[#061B38] leading-[1.48]">
          <Link
            to={articleHref}
            className="transition-colors duration-200 group-hover:text-[#F4750E]"
          >
            {article.title}
          </Link>
        </h3>
      </article>
    );
  }

  if (variant === "video") {
    const hasPlayableSource = Boolean(article.videoUrl?.trim());
    return (
      <article className="group flex flex-col transform-gpu transition-transform duration-200 ease-out hover:-translate-y-0.5">
        <Link to={articleHref} className="relative block overflow-hidden">
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            aspectClass="aspect-[16/10]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end justify-between p-4">
            <span className="inline-flex h-11 w-11 items-center justify-center bg-[#F4750E] text-white transform-gpu transition-transform duration-200 ease-out group-hover:scale-105">
              <Play
                className="h-5 w-5 fill-current ml-0.5"
                aria-hidden="true"
              />
            </span>
            <span className="text-xs font-medium text-white/95 tabular-nums bg-black/65 px-2 py-1">
              {hasPlayableSource
                ? article.videoDuration || "भिडियो"
                : "भिडियो पूर्वावलोकन"}
            </span>
          </div>
        </Link>

        <div className="pt-3.5">
          <div
            className={`mb-1.5 flex items-center gap-2 text-xs ${
              dark ? "text-neutral-400" : "text-[#777777]"
            }`}
          >
            <Link
              to={categoryHref}
              className={`font-semibold transition-colors duration-150 hover:underline ${
                dark ? "text-red-400" : "text-[#F4750E]"
              }`}
            >
              {categoryConfig.nepaliName}
            </Link>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt} className="tabular-nums">
              {dateText}
            </time>
          </div>
          <h3
            className={`text-base sm:text-[1.0625rem] font-bold leading-[1.42] ${
              dark ? "text-white" : "text-[#061B38]"
            }`}
          >
            <Link
              to={articleHref}
              className={`transition-colors duration-200 ${
                dark ? "group-hover:text-red-300" : "group-hover:text-[#F4750E]"
              }`}
            >
              {article.title}
            </Link>
          </h3>
        </div>
      </article>
    );
  }

  // Default: 'grid'
  return (
    <article className="group flex flex-col transform-gpu transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-16px_rgba(32,33,36,0.22)]">
      <Link to={articleHref} className="block overflow-hidden">
        <EditorialImage
          src={article.featuredImage}
          alt={article.title}
          aspectClass="aspect-[16/10]"
          priority={priority}
        />
      </Link>
      <div className="pt-3.5 pb-1 flex-1 flex flex-col">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-2 text-xs">
          {showCategory && (
            <>
              <Link
                to={categoryHref}
                className="font-semibold text-[#F4750E] transition-colors duration-150 hover:underline"
              >
                {categoryConfig.nepaliName}
              </Link>
              <span className="text-[#777777]" aria-hidden="true">
                ·
              </span>
            </>
          )}
          <time
            dateTime={article.publishedAt}
            className="text-[#777777] tabular-nums"
          >
            {dateText}
          </time>
        </div>

        <h3 className="text-base sm:text-[1.0625rem] font-bold text-[#061B38] leading-[1.42]">
          <Link
            to={articleHref}
            className="transition-colors duration-200 group-hover:text-[#F4750E]"
          >
            {article.title}
          </Link>
        </h3>

        {showSummary && (
          <p className="mt-2 text-sm text-[#555555] leading-relaxed line-clamp-2">
            {article.summary}
          </p>
        )}

        {showAuthor && article.author && (
          <p className="mt-2.5 text-xs text-[#777777]">{article.author}</p>
        )}
      </div>
    </article>
  );
}
