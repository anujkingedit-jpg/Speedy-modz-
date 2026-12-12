import React, { useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  Moon,
  Search,
  Send,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { AppIcon } from './AppIcon';

export const Navbar: React.FC = () => {
  const { listings, siteSettings, darkMode, toggleDarkMode, authUser } = useApkNest();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const quickResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return listings
      .filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.developer.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [listings, query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/apps?q=${encodeURIComponent(query.trim())}`);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
      isActive
        ? 'border-violet-600 text-slate-900 dark:border-violet-400 dark:text-white'
        : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0E14]/95">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: Website Logo */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
        >
          <img
            src="/assets/aistudio/profile_main_8d5388a5.png"
            alt="Speedy Modz logo"
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
          />
          <span>Speedy Modz</span>
        </Link>

        {/* Zone 2: Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/apps" className={navLinkClass}>
            Apps
          </NavLink>
          <NavLink to="/games" className={navLinkClass}>
            Games
          </NavLink>
          <NavLink to="/news" className={navLinkClass}>
            News
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Categories
          </NavLink>
        </nav>

        {/* Zone 3: Search, Dark/Light, Account, Hamburger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-violet-300 hover:text-violet-700 dark:border-slate-800 dark:bg-[#131722] dark:text-slate-300 dark:hover:border-violet-600 dark:hover:text-violet-400"
          >
            {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-violet-300 hover:text-violet-700 dark:border-slate-800 dark:bg-[#131722] dark:text-slate-300 dark:hover:border-violet-600 dark:hover:text-violet-400"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {siteSettings.telegramUrl && (
            <a
              href={siteSettings.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Join Telegram Channel"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 whitespace-nowrap shrink-0 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-900/50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Telegram</span>
            </a>
          )}

          <Link
            to="/account"
            aria-label="Account and Admin"
            title={authUser ? `${authUser.name} (${authUser.role})` : 'Sign in / Admin'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              authUser?.role === 'admin'
                ? 'border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-500/60 dark:bg-violet-950/50 dark:text-violet-300'
                : 'border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:text-violet-700 dark:border-slate-800 dark:bg-[#131722] dark:text-slate-200'
            }`}
          >
            {authUser?.role === 'admin' ? (
              <Shield className="h-4 w-4" />
            ) : (
              <User className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {authUser ? (authUser.role === 'admin' ? 'Admin' : authUser.name.split(' ')[0]) : 'Account'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Open mobile menu"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden dark:border-slate-800 dark:bg-[#131722] dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Search Overlay Bar */}
      {searchOpen && (
        <div className="border-t border-slate-200 bg-slate-50/95 px-4 py-4 dark:border-slate-800 dark:bg-[#10141E]">
          <div className="mx-auto max-w-[1200px]">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Android apps, games, developers (e.g. Instagram, Spotify, Minecraft)..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#161B26] dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="h-11 cursor-pointer rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </form>

            {quickResults.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {quickResults.map((item) => (
                  <Link
                    key={item.id}
                    to={`/app/${item.slug}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery('');
                    }}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 transition-colors hover:border-violet-400 dark:border-slate-800 dark:bg-[#161B26]"
                  >
                    <AppIcon
                      iconKey={item.iconKey}
                      iconBg={item.iconBg}
                      iconUrl={item.iconUrl}
                      name={item.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        v{item.version} · {item.category}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-[#0B0E14]"
        >
          <div className="flex flex-col gap-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/apps', label: 'Apps' },
              { to: '/games', label: 'Games' },
              { to: '/news', label: 'News' },
              { to: '/categories', label: 'Categories' },
              { to: '/account', label: authUser ? 'Account & Admin' : 'Sign In / Admin' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70"
              >
                {item.label}
              </Link>
            ))}
            {siteSettings.telegramUrl && (
              <a
                href={siteSettings.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-sky-700 hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/40"
              >
                <Send className="h-4 w-4" />
                Join Telegram
              </a>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
