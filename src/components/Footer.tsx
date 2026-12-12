import React from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';

export const Footer: React.FC = () => {
  const { siteSettings } = useApkNest();

  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B0E14]">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white"
            >
              <img
                src="/assets/aistudio/profile_main_8d5388a5.png"
                alt="Speedy Modz logo"
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
              />
              <span>Speedy Modz</span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Your structured Android APK directory for verified apps, games, previous version archives, SHA-256 package manifests, and mobile release news.
            </p>
            {siteSettings.telegramUrl ? (
              <a
                href={siteSettings.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-300"
              >
                <img
                  src={
                    siteSettings.telegramImageUrl ||
                    '/src/assets/images/telegram_community_banner_1797055098411.jpg'
                  }
                  alt="Telegram"
                  referrerPolicy="no-referrer"
                  className="h-5 w-7 rounded object-cover"
                />
                <Send className="h-3.5 w-3.5" />
                Join Official Telegram
              </a>
            ) : (
              <Link
                to="/account"
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-sky-300 hover:text-sky-700 dark:border-slate-800 dark:bg-[#131722] dark:text-slate-300"
              >
                <Send className="h-3.5 w-3.5 text-sky-500" />
                Telegram Community
              </Link>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Browse
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <Link to="/apps" className="hover:text-violet-600 dark:hover:text-violet-400">
                  Android Apps
                </Link>
              </li>
              <li>
                <Link to="/games" className="hover:text-violet-600 dark:hover:text-violet-400">
                  Android Games
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-violet-600 dark:hover:text-violet-400">
                  All Categories
                </Link>
              </li>
              <li>
                <Link to="/news" className="hover:text-violet-600 dark:hover:text-violet-400">
                  Latest News
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Featured Apps
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <Link to="/app/instagram" className="hover:text-violet-600 dark:hover:text-violet-400">
                  Instagram APK
                </Link>
              </li>
              <li>
                <Link to="/app/spotify" className="hover:text-violet-600 dark:hover:text-violet-400">
                  Spotify APK
                </Link>
              </li>
              <li>
                <Link to="/app/whatsapp" className="hover:text-violet-600 dark:hover:text-violet-400">
                  WhatsApp APK
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-violet-600 dark:hover:text-violet-400">
                  Account &amp; Admin
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-400">
          <p>© {new Date().getFullYear()} Speedy Modz. All trademarks belong to their respective developers.</p>
          <p>SHA-256 Verified Packages · Clean Release Metadata</p>
        </div>
      </div>
    </footer>
  );
};
