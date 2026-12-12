import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Search,
  Send,
  Star,
} from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { APP_CATEGORIES, GAME_CATEGORIES } from '../types/apknest';
import { AppIcon } from '../components/AppIcon';
import { AppListingCard } from '../components/AppListingCard';
import { TelegramBanner } from '../components/TelegramBanner';

const POPULAR_SEARCHES = ['Instagram', 'Spotify', 'WhatsApp', 'Minecraft', 'CapCut'];

export const HomePage: React.FC = () => {
  const { listings, news, siteSettings, loading, error, refreshCatalog } = useApkNest();
  const [heroSearch, setHeroSearch] = useState('');
  const [trendingTab, setTrendingTab] = useState<'apps' | 'games' | 'downloads'>('apps');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const navigate = useNavigate();

  const featuredApp = useMemo(
    () => listings.find((l) => l.slug === 'spotify') ?? listings[0],
    [listings]
  );

  const editorsChoice = useMemo(
    () => listings.filter((l) => l.isEditorsChoice).slice(0, 6),
    [listings]
  );

  const trendingItems = useMemo(() => {
    if (trendingTab === 'apps') {
      return listings
        .filter((l) => l.type === 'app' && l.isTrending)
        .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99))
        .slice(0, 6);
    }
    if (trendingTab === 'games') {
      return listings
        .filter((l) => l.type === 'game' && l.isTrending)
        .sort((a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99))
        .slice(0, 6);
    }
    return [...listings]
      .sort((a, b) => b.downloadsCount - a.downloadsCount)
      .slice(0, 6);
  }, [listings, trendingTab]);

  const latestApps = useMemo(
    () =>
      listings
        .filter((l) => l.type === 'app')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 6),
    [listings]
  );

  const latestGames = useMemo(
    () =>
      listings
        .filter((l) => l.type === 'game')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 6),
    [listings]
  );

  const popularApps = useMemo(
    () =>
      listings
        .filter((l) => l.isPopular && l.type === 'app')
        .sort((a, b) => b.downloadsCount - a.downloadsCount)
        .slice(0, 6),
    [listings]
  );

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroSearch.trim()) return;
    navigate(`/apps?q=${encodeURIComponent(heroSearch.trim())}`);
  };

  if (loading && listings.length === 0) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
        <div className="space-y-6">
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && listings.length === 0) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 text-center sm:px-6">
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void refreshCatalog()}
          className="mt-4 cursor-pointer rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
        >
          Retry Loading Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-16">
      {/* A. HERO SECTION */}
      <section className="border-b border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0E121B]">
        <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 sm:py-12">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            {/* Left Intro & Search */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-violet-700 dark:text-violet-400">
                Android APK &amp; Game Release Hub · Verified Checksums
              </p>
              <h1
                className="mt-2.5 max-w-2xl font-display font-bold tracking-tight text-slate-900 [text-wrap:balance] dark:text-white"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.15rem)', lineHeight: 1.1 }}
              >
                Fast, clean Android APKs, games, and release archives.
              </h1>
              <p className="mt-3.5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Browse curated Android apps and mobile games with SHA-256 verified bundles, complete version histories, system requirements, and daily update coverage on Speedy Modz.
              </p>

              {/* Hero Search Form */}
              <form onSubmit={handleHeroSearchSubmit} className="mt-6 max-w-xl">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={heroSearch}
                      onChange={(e) => setHeroSearch(e.target.value)}
                      placeholder="Search Instagram, Spotify, Minecraft, CapCut..."
                      aria-label="Search Speedy Modz"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-11 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#151A26] dark:text-white dark:focus:border-violet-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 cursor-pointer rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0"
                  >
                    Search APKs
                  </button>
                </div>

                {/* Popular Searches */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Popular searches:</span>
                  {POPULAR_SEARCHES.map((term) => (
                    <Link
                      key={term}
                      to={`/app/${term.toLowerCase()}`}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-violet-400 hover:text-violet-700 dark:border-slate-800 dark:bg-[#151A26] dark:text-slate-300 dark:hover:border-violet-600 dark:hover:text-violet-400"
                    >
                      {term}
                    </Link>
                  ))}
                </div>

                {siteSettings.telegramUrl && (
                  <div className="mt-4">
                    <a
                      href={siteSettings.telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-900/50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Join our Telegram for latest mod updates
                    </a>
                  </div>
                )}
              </form>
            </div>

            {/* Right Featured App Spotlight */}
            {featuredApp && (
              <div className="lg:col-span-5">
                <div className="group relative flex h-full min-h-[270px] flex-col justify-end overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-800">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/apknest_hero_mobile_showcase_1797002222560.jpg"
                      alt="Featured Android Release Showcase"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-900 to-slate-900" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                  <div className="relative z-10 p-6 text-white">
                    <div className="flex items-center gap-3.5">
                      <AppIcon
                        iconKey={featuredApp.iconKey}
                        iconBg={featuredApp.iconBg}
                        iconUrl={featuredApp.iconUrl}
                        name={featuredApp.name}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-violet-300">
                          Featured App · {featuredApp.category}
                        </p>
                        <h2 className="truncate font-display text-xl font-bold">
                          {featuredApp.name}
                        </h2>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm text-slate-200">
                      {featuredApp.shortDescription}
                    </p>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 font-mono text-xs text-slate-300 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {featuredApp.rating.toFixed(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>v{featuredApp.version}</span>
                        <span aria-hidden="true">·</span>
                        <span>{featuredApp.sizeLabel}</span>
                      </div>

                      <Link
                        to={`/app/${featuredApp.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 whitespace-nowrap shrink-0"
                      >
                        Download APK
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* B. EDITOR'S CHOICE */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Editor&apos;s Choice
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Hand-picked flagship Android apps and games verified this week.
            </p>
          </div>
          <Link
            to="/apps"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline whitespace-nowrap shrink-0 dark:text-violet-400"
          >
            View all
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {editorsChoice.map((item) => (
            <AppListingCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* C. TOP TRENDING */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Top Trending
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Fastest rising downloads across Android apps and games.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-200/75 p-1 dark:bg-slate-800/80">
            {(
              [
                { id: 'apps', label: 'Trending Apps' },
                { id: 'games', label: 'Trending Games' },
                { id: 'downloads', label: 'Popular Downloads' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTrendingTab(tab.id)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  trendingTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#181E2C] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {trendingItems.map((item, idx) => (
            <AppListingCard key={item.id} item={item} rank={idx + 1} showSize />
          ))}
        </div>
      </section>

      {/* D. LATEST UPDATED APPS */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Latest Updated Apps
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Fresh APK releases updated with the newest builds and changelogs.
            </p>
          </div>
          <Link
            to="/apps"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline whitespace-nowrap shrink-0 dark:text-violet-400"
          >
            All Apps
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {latestApps.map((item) => (
            <AppListingCard key={item.id} item={item} showDate />
          ))}
        </div>
      </section>

      {/* E. LATEST UPDATED GAMES */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Latest Updated Games
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Newest Android game builds, split XAPK bundles, and DLC updates.
            </p>
          </div>
          <Link
            to="/games"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline whitespace-nowrap shrink-0 dark:text-violet-400"
          >
            All Games
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {latestGames.map((item) => (
            <AppListingCard key={item.id} item={item} showSize showDate />
          ))}
        </div>
      </section>

      {/* F. POPULAR CATEGORIES */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Popular Categories
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Explore Android apps and games organized by genre and utility.
            </p>
          </div>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline whitespace-nowrap shrink-0 dark:text-violet-400"
          >
            Browse directory
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* App Categories */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131722]">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              App Categories
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {APP_CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  to={`/apps?category=${encodeURIComponent(cat)}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-violet-400 hover:bg-violet-50/60 hover:text-violet-700 dark:border-slate-800 dark:bg-[#171C2A] dark:text-slate-200 dark:hover:border-violet-600 dark:hover:text-violet-300"
                >
                  <span className="truncate">{cat}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                </Link>
              ))}
            </div>
          </div>

          {/* Game Categories */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131722]">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Game Categories
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {GAME_CATEGORIES.map((cat) => (
                <Link
                  key={cat}
                  to={`/games?category=${encodeURIComponent(cat)}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/60 hover:text-blue-700 dark:border-slate-800 dark:bg-[#171C2A] dark:text-slate-200 dark:hover:border-blue-600 dark:hover:text-blue-300"
                >
                  <span className="truncate">{cat}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* G. LATEST NEWS */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Latest News
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Android security updates, sideloading guides, and gaming roundups.
            </p>
          </div>
          <Link
            to="/news"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline whitespace-nowrap shrink-0 dark:text-violet-400"
          >
            All News
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
          {news.slice(0, 3).map((article) => (
            <article
              key={article.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-slate-800 dark:bg-[#131722] dark:hover:border-violet-700"
            >
              <Link to={`/news/${article.slug}`} className="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src={article.thumbnail}
                  alt={article.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-violet-700 dark:text-violet-400">
                    {article.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{article.publishedAt}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold leading-snug text-slate-900 dark:text-white">
                  <Link
                    to={`/news/${article.slug}`}
                    className="hover:text-violet-700 dark:hover:text-violet-400"
                  >
                    {article.title}
                  </Link>
                </h3>
                <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-300">
                  {article.shortDescription}
                </p>
                <Link
                  to={`/news/${article.slug}`}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-400"
                >
                  Read More
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* H. POPULAR APPS */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Popular Apps
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Most downloaded essential Android applications on Speedy Modz.
            </p>
          </div>
          <Link
            to="/apps"
            className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:underline whitespace-nowrap shrink-0 dark:text-violet-400"
          >
            Explore Popular
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {popularApps.map((item) => (
            <AppListingCard key={item.id} item={item} showSize />
          ))}
        </div>
      </section>

      {/* I. FULL-WIDTH TELEGRAM COMMUNITY BANNER */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <TelegramBanner />
      </section>
    </div>
  );
};
