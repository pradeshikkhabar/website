import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Film,
  Link2,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toAbsoluteAssetUrl, useResolvedMediaUrl } from '../config/assets';
import { BRAND } from '../config/brand';
import { CATEGORY_MAP } from '../config/categories';
import { useGetVideoBySlugQuery } from '../services/newsApi';
import { useAppSelector } from '../store/hooks';
import {
  resolveExternalVideoEmbed,
  sanitizeEditorialHtml,
} from '../utils/htmlSanitizer';
import {
  formatEnglishShortDate,
  formatNepaliDateTime,
} from '../utils/nepaliDate';
import {
  buildAbsoluteRouteUrl,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  useDocumentSeo,
} from '../utils/seo';
import { EditorialImage } from '../components/common/EditorialImage';
import { NewsCard } from '../components/common/NewsCard';
import { SectionHeader } from '../components/common/SectionHeader';
import {
  ArticleDetailSkeleton,
  ErrorNotice,
} from '../components/common/StateFeedback';
import { ContentReveal } from '../components/motion/ContentReveal';

export function VideoDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const categories = useAppSelector((state) => state.cms.categories);
  const settings = useAppSelector((state) => state.cms.settings);

  const { data, isLoading, isError, refetch } = useGetVideoBySlugQuery(slug, {
    skip: !slug,
  });

  const video = data?.video;
  const related = data?.related ?? [];

  const videoElRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStartedEmbed, setHasStartedEmbed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [copied, setCopied] = useState(false);

  // Reset player state when navigating between videos
  useEffect(() => {
    setIsPlaying(false);
    setHasStartedEmbed(false);
    setIsMuted(false);
  }, [slug]);

  const category = useMemo(() => {
    if (!video) return undefined;
    return (
      categories.find((c) => c.slug === video.category) ??
      CATEGORY_MAP[video.category] ?? {
        slug: video.category,
        nepaliName: video.category,
        englishName: video.category,
      }
    );
  }, [video, categories]);

  const resolvedPoster = useResolvedMediaUrl(video?.featuredImage);
  const videoEmbed = useMemo(
    () =>
      video?.videoUrl
        ? resolveExternalVideoEmbed(video.videoUrl)
        : { type: 'none' as const, src: '' },
    [video?.videoUrl],
  );

  const embedIframeSrc = useMemo(() => {
    if (videoEmbed.type !== 'youtube' && videoEmbed.type !== 'vimeo') return '';
    const sep = videoEmbed.src.includes('?') ? '&' : '?';
    if (videoEmbed.type === 'youtube') {
      return `${videoEmbed.src}${sep}autoplay=1&enablejsapi=1&rel=0`;
    }
    return `${videoEmbed.src}${sep}autoplay=1&api=1`;
  }, [videoEmbed]);

  const videoJsonLd = useMemo(() => {
    if (!video || !category) return null;
    const thumb =
      toAbsoluteAssetUrl(resolvedPoster) ||
      toAbsoluteAssetUrl(BRAND.logos.primary);
    const pageUrl = buildAbsoluteRouteUrl(`/videos/${video.slug}`);
    return [
      {
        '@type': 'VideoObject',
        name: video.title,
        description: video.summary || video.title,
        ...(thumb ? { thumbnailUrl: [thumb] } : {}),
        uploadDate: video.publishedAt,
        ...(video.videoUrl ? { contentUrl: video.videoUrl } : {}),
        url: pageUrl,
        publisher: buildOrganizationSchema(),
      },
      buildBreadcrumbSchema([
        { name: 'गृहपृष्ठ', path: '/' },
        { name: 'भिडियो समाचार', path: '/videos' },
        { name: video.title, path: `/videos/${video.slug}` },
      ]),
    ];
  }, [video, category, resolvedPoster]);

  useDocumentSeo({
    title: video
      ? `${video.title} | भिडियो समाचार – ${BRAND.nepaliName}`
      : isLoading
        ? `भिडियो लोड हुँदैछ... | ${BRAND.nepaliName}`
        : `भिडियो फेला परेन | ${BRAND.nepaliName}`,
    description:
      video?.summary || settings.seo.defaultSeoDescription || BRAND.positioningNepali,
    image: resolvedPoster,
    imageAlt: video?.title,
    noIndex: !isLoading && !video,
    structuredData: videoJsonLd,
  });

  const handleTogglePlayPause = () => {
    if (videoEmbed.type === 'direct') {
      const el = videoElRef.current;
      if (!el) return;
      if (el.paused) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
      return;
    }

    if (videoEmbed.type === 'youtube' || videoEmbed.type === 'vimeo') {
      if (!hasStartedEmbed) {
        setHasStartedEmbed(true);
        setIsPlaying(true);
        return;
      }
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      if (videoEmbed.type === 'youtube') {
        win.postMessage(
          JSON.stringify({
            event: 'command',
            func: isPlaying ? 'pauseVideo' : 'playVideo',
            args: [],
          }),
          '*',
        );
      } else {
        win.postMessage(
          JSON.stringify({ method: isPlaying ? 'pause' : 'play' }),
          '*',
        );
      }
      setIsPlaying((prev) => !prev);
    }
  };

  const handleToggleMute = () => {
    const el = videoElRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  const handleRestart = () => {
    if (videoEmbed.type === 'direct' && videoElRef.current) {
      videoElRef.current.currentTime = 0;
      videoElRef.current.play().catch(() => {});
      return;
    }
    if ((videoEmbed.type === 'youtube' || videoEmbed.type === 'vimeo') && iframeRef.current) {
      const current = iframeRef.current.src;
      iframeRef.current.src = current;
      setIsPlaying(true);
    }
  };

  const handleFullscreen = () => {
    const target =
      videoEmbed.type === 'direct' ? videoElRef.current : iframeRef.current;
    target?.requestFullscreen?.().catch(() => {});
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  if (isLoading) {
    return <ArticleDetailSkeleton />;
  }

  if (isError || !video || !category) {
    return (
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-16">
        <div className="mx-auto max-w-xl">
          <ErrorNotice
            message="यो भिडियो सामग्री फेला परेन वा लोड हुन सकेन।"
            onRetry={refetch}
          />
          <div className="mt-6 text-center">
            <Link
              to="/videos"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4750E] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>सबै भिडियोमा फर्कनुहोस्</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const encodedUrl = encodeURIComponent(currentUrl);
  const encodedTitle = encodeURIComponent(video.title);
  const sanitizedContentHtml = video.contentHtml
    ? sanitizeEditorialHtml(video.contentHtml)
    : '';

  return (
    <div className="bg-white">
      {/* Dark Theater Video Player Band */}
      <section className="border-b border-[#E5E5E5] bg-[#061B38] text-white">
        <ContentReveal className="mx-auto max-w-[1240px] px-4 sm:px-6 py-7 sm:py-10">
          {/* Breadcrumb */}
          <nav
            aria-label="ब्रेडक्रम्ब"
            className="mb-5 flex flex-wrap items-center gap-2 text-xs text-neutral-300"
          >
            <Link to="/" className="hover:text-white">
              गृहपृष्ठ
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/videos" className="hover:text-white">
              भिडियो समाचार
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={`/category/${video.category}`}
              className="font-semibold text-[#F4750E] hover:underline"
            >
              {category.nepaliName}
            </Link>
          </nav>

          {/* Video Player Surface */}
          <div className="border border-white/15 bg-black">
            {videoEmbed.type === 'direct' ? (
              <video
                ref={videoElRef}
                src={videoEmbed.src}
                poster={resolvedPoster || undefined}
                controls
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                className="aspect-video w-full bg-black"
              />
            ) : videoEmbed.type === 'youtube' || videoEmbed.type === 'vimeo' ? (
              hasStartedEmbed ? (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    ref={iframeRef}
                    src={embedIframeSrc}
                    title={video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  aria-label={`भिडियो प्ले गर्नुहोस्: ${video.title}`}
                  className="group relative block aspect-video w-full overflow-hidden bg-black text-left cursor-pointer"
                >
                  <EditorialImage
                    src={video.featuredImage}
                    alt={video.title}
                    aspectClass="aspect-video"
                    priority
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 transition-colors group-hover:bg-black/35">
                    <span className="inline-flex h-16 w-16 items-center justify-center bg-[#F4750E] text-white shadow-lg transition-transform duration-200 group-hover:scale-105">
                      <Play className="h-7 w-7 fill-current ml-1" aria-hidden="true" />
                    </span>
                    <span className="mt-3 bg-black/70 px-3 py-1 text-xs font-semibold text-white">
                      भिडियो प्ले गर्न थिच्नुहोस्
                    </span>
                  </div>
                </button>
              )
            ) : (
              <div className="relative aspect-video w-full overflow-hidden bg-black">
                <EditorialImage
                  src={video.featuredImage}
                  alt={video.title}
                  aspectClass="aspect-video"
                />
                {video.videoUrl && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-4">
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#F4750E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#D45F00]"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>भिडियो स्रोत खोल्नुहोस्</span>
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Playback Controls Bar */}
            {(videoEmbed.type === 'direct' ||
              videoEmbed.type === 'youtube' ||
              videoEmbed.type === 'vimeo') && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0A2245] px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlayPause}
                    className="inline-flex min-h-[34px] items-center gap-1.5 bg-[#F4750E] px-3.5 font-semibold text-white transition-colors hover:bg-[#D45F00] cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>पज (Pause)</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        <span>प्ले (Play)</span>
                      </>
                    )}
                  </button>

                  {videoEmbed.type === 'direct' && (
                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className="inline-flex min-h-[34px] items-center gap-1.5 border border-white/20 bg-white/5 px-3 font-semibold text-white transition-colors hover:bg-white/15 cursor-pointer"
                    >
                      {isMuted ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Unmute</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mute</span>
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRestart}
                    className="inline-flex min-h-[34px] items-center gap-1.5 border border-white/20 bg-white/5 px-3 font-semibold text-white transition-colors hover:bg-white/15 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>सुरुबाट</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {video.videoDuration && (
                    <span className="inline-flex items-center gap-1 text-neutral-300 tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-[#F4750E]" aria-hidden="true" />
                      <span>{video.videoDuration}</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    aria-label="Fullscreen"
                    className="inline-flex min-h-[34px] items-center gap-1.5 border border-white/20 bg-white/5 px-3 font-semibold text-white transition-colors hover:bg-white/15 cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Fullscreen</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </ContentReveal>
      </section>

      {/* Video Details & Related Videos */}
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Main Video Details Column */}
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 bg-[#F4750E] px-2.5 py-1 font-bold text-white">
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                <span>भिडियो रिपोर्ट</span>
              </span>
              <Link
                to={`/category/${video.category}`}
                className="font-semibold text-[#F4750E] hover:underline"
              >
                {category.nepaliName}
              </Link>
            </div>

            <h1 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#061B38] leading-[1.34] tracking-tight">
              {video.title}
            </h1>

            {/* Metadata Row */}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-[#E5E5E5] py-3 text-xs sm:text-sm text-[#555555]">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-[#F4750E]" aria-hidden="true" />
                <time dateTime={video.publishedAt}>
                  प्रकाशित: {formatNepaliDateTime(video.publishedAt)}
                </time>
              </span>
              <span className="hidden sm:inline text-[#CCCCCC]" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline font-[family-name:var(--font-english)] text-xs text-[#777777]">
                {formatEnglishShortDate(video.publishedAt)}
              </span>
              {video.videoDuration && (
                <>
                  <span className="text-[#CCCCCC]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#777777] tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>अवधि: {video.videoDuration}</span>
                  </span>
                </>
              )}
            </div>

            {/* Video Description / Content */}
            {video.summary && (
              <p className="mt-5 text-base sm:text-lg text-[#252525] leading-[1.85]">
                {video.summary}
              </p>
            )}

            {sanitizedContentHtml && (
              <div
                className="mt-5 space-y-4 text-[17px] leading-[1.9] text-[#252525] [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_p]:mb-3 [&_a]:text-[#F4750E] [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: sanitizedContentHtml }}
              />
            )}

            {/* Share Bar */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5E5] pt-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#555555]">
                  <Share2 className="h-4 w-4 text-[#F4750E]" aria-hidden="true" />
                  <span>सेयर गर्नुहोस्:</span>
                </span>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center border border-[#CCCCCC] px-3 font-semibold text-[#061B38] hover:border-[#061B38]"
                >
                  Facebook
                </a>
                <a
                  href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center border border-[#CCCCCC] px-3 font-semibold text-[#061B38] hover:border-[#061B38]"
                >
                  X / Twitter
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex min-h-[36px] items-center gap-1.5 border border-[#CCCCCC] px-3 font-semibold text-[#061B38] hover:border-[#061B38] cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>लिङ्क कपी भयो</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>लिङ्क कपी गर्नुहोस्</span>
                    </>
                  )}
                </button>
              </div>

              <Link
                to="/videos"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4750E] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>सबै भिडियो हेर्नुहोस्</span>
              </Link>
            </div>
          </div>

          {/* Related Videos Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <SectionHeader
              title="थप भिडियोहरू"
              englishLabel="More Videos"
              href="/videos"
              linkLabel="सबै"
            />
            {related.length > 0 ? (
              <div className="space-y-6">
                {related.map((item) => (
                  <NewsCard key={item.id} article={item} variant="video" />
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#666666]">
                अन्य भिडियो समाचार उपलब्ध छैनन्।
              </p>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
