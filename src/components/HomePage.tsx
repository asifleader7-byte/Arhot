import { Play, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CategoryItem, GeneralSettings, VideoItem } from '../types';
import { formatViews, sanitizeHref } from '../lib/validation';
import type { AppLanguage } from '../lib/i18n';
import { UI_TEXT } from '../lib/i18n';
import { VideoCard } from './VideoCard';
import { VideoGridSkeleton } from './LoadingScreen';

interface HomePageProps {
  videos: VideoItem[];
  categories: CategoryItem[];
  settings: GeneralSettings;
  loading: boolean;
  searchQuery: string;
  language: AppLanguage;
  onClearSearch: () => void;
  onSelectVideo: (videoId: string) => void;
}

export function HomePage({
  videos,
  categories,
  settings,
  loading,
  searchQuery,
  language,
  onClearSearch,
  onSelectVideo,
}: HomePageProps) {
  const t = UI_TEXT[language];
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.color));
    return map;
  }, [categories]);

  const featuredVideos = useMemo(
    () => videos.filter((v) => v.featured),
    [videos]
  );

  const heroVideo = featuredVideos[0] || videos[0] || null;

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((v) => {
      const catMatch = selectedCategoryId === 'all' || v.categoryId === selectedCategoryId;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.categoryName.toLowerCase().includes(q)
      );
    });
  }, [videos, selectedCategoryId, searchQuery]);

  const popularVideos = useMemo(
    () => [...videos].sort((a, b) => b.views - a.views).slice(0, 6),
    [videos]
  );

  const scrollToLibrary = () => {
    document.getElementById('latest')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="relative z-10 max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-28 md:pb-20">
      {/* Split-Screen Hero Showcase */}
      <section id="hero" className="pt-8 sm:pt-12 pb-10 sm:pb-14">
        {loading && !heroVideo ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center gap-4">
              <div className="h-12 w-3/4 rounded-xl skeleton-shimmer" />
              <div className="h-5 w-full rounded skeleton-shimmer" />
              <div className="h-12 w-40 rounded-xl skeleton-shimmer mt-2" />
            </div>
            <div className="lg:col-span-7 aspect-video rounded-2xl skeleton-shimmer" />
          </div>
        ) : heroVideo ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left typographic column */}
            <div className="lg:col-span-5 flex flex-col justify-center gap-5">
              <div className="text-xs font-medium text-[#00F5FF] tracking-wide">
                {language === 'bn' ? 'ফিচার্ড প্রিমিয়ার' : 'Featured Premiere'} · {heroVideo.categoryName}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.05] text-white">
                <span className="six-neon-text">{settings.logoText || 'A.R.HOT🫦'}</span>
                <span className="block text-2xl sm:text-3xl font-semibold text-zinc-100 mt-3 leading-tight">
                  {heroVideo.title}
                </span>
              </h1>

              <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-xl">
                {heroVideo.description || settings.tagline}
              </p>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-400">
                <span className="font-mono tabular-nums">{heroVideo.duration}</span>
                {settings.showViews && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatViews(heroVideo.views)} {t.views}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectVideo(heroVideo.id)}
                  className="inline-flex items-center justify-center gap-2.5 neon-btn h-12 px-7 rounded-xl text-sm whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  {t.watchNow}
                </button>
                <button
                  type="button"
                  onClick={scrollToLibrary}
                  className="inline-flex items-center justify-center h-12 px-6 rounded-xl text-sm font-medium text-zinc-100 bg-white/8 hover:bg-white/14 border border-white/14 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.browseLibrary}
                </button>
              </div>
            </div>

            {/* Right dominant visual anchor */}
            <button
              type="button"
              onClick={() => onSelectVideo(heroVideo.id)}
              className="lg:col-span-7 group relative aspect-video lg:aspect-auto lg:min-h-[380px] rounded-2xl overflow-hidden bg-[#0a0a12] six-neon-border six-neon-glow-active cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00F5FF]"
              aria-label={`${t.watchNow}: ${heroVideo.title}`}
            >
              {sanitizeHref(heroVideo.thumbnailUrl) ? (
                <img
                  src={sanitizeHref(heroVideo.thumbnailUrl)}
                  alt={heroVideo.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#9D4EDD]/30 via-[#0a0a12] to-[#00F5FF]/25" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center bg-black/60 border border-white/25 backdrop-blur-md text-white shadow-[0_0_32px_rgba(0,245,255,0.45)] transition-transform duration-200 group-hover:scale-110">
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
                </span>
              </div>
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                <span className="font-mono tabular-nums text-xs text-white bg-black/70 backdrop-blur-sm px-2.5 py-1 rounded-md">
                  {heroVideo.duration}
                </span>
              </div>
            </button>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-10 sm:p-14 text-center six-neon-border space-y-3">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold six-neon-text">
              {settings.logoText || 'A.R.HOT🫦'}
            </h1>
            <p className="text-sm sm:text-base text-zinc-200 max-w-lg mx-auto leading-relaxed">
              {language === 'bn'
                ? 'এখনো কোনো ভিডিও প্রকাশ করা হয়নি। অ্যাডমিন নতুন ভিডিও আপলোড করলে এখানে দেখা যাবে।'
                : 'No videos have been published yet. New uploads will appear here shortly.'}
            </p>
          </div>
        )}

        {/* Full-width concise stats strip below hero split */}
        <div className="grid grid-cols-3 gap-4 sm:gap-6 mt-8 pt-6 border-t border-white/10">
          <div>
            <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-white">
              {videos.length}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">{t.publishedVideos}</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-white">
              {categories.length}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">{t.totalCategories}</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-white">
              {featuredVideos.length}
            </div>
            <div className="text-xs text-zinc-400 mt-0.5">{t.featuredPicks}</div>
          </div>
        </div>
      </section>

      {/* Featured Section */}
      {featuredVideos.length > 0 && !searchQuery.trim() && (
        <section id="featured" className="py-10 border-t border-white/8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {language === 'bn' ? (
                  <>
                    ফিচার্ড <span className="six-neon-text">ভিডিও</span>
                  </>
                ) : (
                  <>
                    Featured <span className="six-neon-text">Videos</span>
                  </>
                )}
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                {language === 'bn'
                  ? 'ওয়াইডস্ক্রিন দেখার জন্য বাছাই করা সেরা ভিডিওসমূহ।'
                  : 'Handpicked highlights curated for widescreen viewing.'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {featuredVideos.slice(0, 6).map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                showViews={settings.showViews}
                onSelect={onSelectVideo}
                accentColor={categoryColorMap.get(video.categoryId) || '#FF2A85'}
              />
            ))}
          </div>
        </section>
      )}

      {/* Categories & Latest Videos Grid */}
      <section id="categories" className="py-10 border-t border-white/8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div id="latest">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {searchQuery.trim()
                ? language === 'bn'
                  ? `"${searchQuery.trim()}"-এর ফলাফল`
                  : `Search results for "${searchQuery.trim()}"`
                : t.latest}
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              {language === 'bn'
                ? `${filteredVideos.length} টি ভিডিও দেখার জন্য প্রস্তুত`
                : `${filteredVideos.length} ${filteredVideos.length === 1 ? 'video' : 'videos'} ready to play`}
            </p>
          </div>
        </div>

        {/* Interactive Category Filter Tabs */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar"
          role="tablist"
          aria-label={t.categories}
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === 'all'}
            onClick={() => setSelectedCategoryId('all')}
            className={`h-10 px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'neon-btn'
                : 'bg-white/6 text-zinc-300 border border-white/10 hover:text-white hover:bg-white/12'
            }`}
          >
            {t.allCategories}
          </button>
          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`h-10 px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                  active
                    ? 'text-white bg-white/14'
                    : 'bg-white/5 text-zinc-300 border-white/10 hover:text-white hover:bg-white/10'
                }`}
                style={
                  active
                    ? {
                        borderColor: cat.color,
                        boxShadow: `0 0 18px -6px ${cat.color}`,
                      }
                    : undefined
                }
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {loading ? (
          <VideoGridSkeleton count={6} />
        ) : filteredVideos.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center">
            <SearchX className="w-10 h-10 text-zinc-500 mx-auto mb-3" />
            <h3 className="font-display text-lg font-semibold text-white mb-1">
              {t.noMatchingVideos}
            </h3>
            <p className="text-sm text-zinc-400 mb-5">{t.tryAnother}</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                onClearSearch();
              }}
              className="neon-btn px-5 py-2.5 rounded-xl text-sm cursor-pointer"
            >
              {t.resetFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filteredVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                showViews={settings.showViews}
                onSelect={onSelectVideo}
                accentColor={categoryColorMap.get(video.categoryId) || '#00F5FF'}
              />
            ))}
          </div>
        )}
      </section>

      {/* Popular Videos Section */}
      {popularVideos.length > 0 && !searchQuery.trim() && (
        <section id="popular" className="py-10 border-t border-white/8">
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {language === 'bn' ? (
                <>
                  জনপ্রিয় <span className="text-[#F5C451]">এখন</span>
                </>
              ) : (
                <>
                  Popular <span className="text-[#F5C451]">Now</span>
                </>
              )}
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              {language === 'bn'
                ? 'সবচেয়ে বেশি দেখা ভিডিওগুলোর তালিকা।'
                : 'Most-watched releases across the A.R.HOT library.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {popularVideos.map((video) => (
              <VideoCard
                key={`pop-${video.id}`}
                video={video}
                showViews={settings.showViews}
                onSelect={onSelectVideo}
                accentColor={categoryColorMap.get(video.categoryId) || '#F5C451'}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
