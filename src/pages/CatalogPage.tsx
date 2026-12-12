import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { APP_CATEGORIES, GAME_CATEGORIES, ListingType } from '../types/apknest';
import { AppListingCard } from '../components/AppListingCard';

interface CatalogPageProps {
  mode: 'apps' | 'games' | 'categories';
}

export const CatalogPage: React.FC<CatalogPageProps> = ({ mode }) => {
  const { listings, loading } = useApkNest();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = searchParams.get('category') ?? 'All';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [typeFilter, setTypeFilter] = useState<'all' | ListingType>(
    mode === 'apps' ? 'app' : mode === 'games' ? 'game' : 'all'
  );
  const [sortBy, setSortBy] = useState<'popular' | 'latest' | 'rating' | 'size'>('popular');

  // Sync mode when navigating between /apps, /games, /categories
  React.useEffect(() => {
    setTypeFilter(mode === 'apps' ? 'app' : mode === 'games' ? 'game' : 'all');
    const urlCat = searchParams.get('category');
    setSelectedCategory(urlCat || 'All');
    const urlQ = searchParams.get('q');
    if (urlQ !== null) setQuery(urlQ);
  }, [mode, searchParams]);

  const categoryList = useMemo(() => {
    if (typeFilter === 'app') return ['All', ...APP_CATEGORIES];
    if (typeFilter === 'game') return ['All', ...GAME_CATEGORIES];
    return ['All', ...APP_CATEGORIES, ...GAME_CATEGORIES];
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.developer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'popular') return b.downloadsCount - a.downloadsCount;
      if (sortBy === 'latest') return b.updatedAt.localeCompare(a.updatedAt);
      if (sortBy === 'rating') return b.rating - a.rating;
      return a.sizeMb - b.sizeMb;
    });
  }, [listings, typeFilter, selectedCategory, query, sortBy]);

  const pageTitle =
    mode === 'apps'
      ? 'Android Apps Directory'
      : mode === 'games'
        ? 'Android Games Directory'
        : 'All Categories';

  const handleCategoryClick = (cat: string) => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end dark:border-slate-800">
        <div>
          <p className="text-xs font-semibold text-violet-700 dark:text-violet-400">
            Speedy Modz Catalog
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'categories' && (
            <div className="flex items-center gap-1 rounded-xl bg-slate-200/75 p-1 dark:bg-slate-800">
              {(['all', 'app', 'game'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t);
                    setSelectedCategory('All');
                  }}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#171D2B] dark:text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t === 'all' ? 'All' : `${t}s`}
                </button>
              ))}
            </div>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort results"
            className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#131722] dark:text-slate-200"
          >
            <option value="popular">Most Popular</option>
            <option value="latest">Recently Updated</option>
            <option value="rating">Highest Rated</option>
            <option value="size">Smallest Size</option>
          </select>
        </div>
      </div>

      {/* Search + Category Filter Bar */}
      <div className="mt-6 space-y-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by app name, developer, or keyword..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-10 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-800 dark:bg-[#131722] dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categoryList.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 dark:border-slate-800 dark:bg-[#131722] dark:text-slate-300 dark:hover:border-violet-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-[#131722]">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching packages found
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try resetting your category or search query.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                handleCategoryClick('All');
              }}
              className="cursor-pointer rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
            >
              Reset Filters
            </button>
            <Link
              to="/"
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Back Home
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <AppListingCard key={item.id} item={item} showSize showDate />
          ))}
        </div>
      )}
    </div>
  );
};
