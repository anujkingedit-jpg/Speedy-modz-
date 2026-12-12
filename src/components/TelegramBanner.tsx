import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Send } from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';

interface TelegramBannerProps {
  compact?: boolean;
}

const DEFAULT_TELEGRAM_IMAGE = '/src/assets/images/telegram_community_banner_1797055098411.jpg';

export const TelegramBanner: React.FC<TelegramBannerProps> = ({ compact = false }) => {
  const { siteSettings, authUser } = useApkNest();
  const hasUrl = Boolean(siteSettings.telegramUrl);
  const bannerImg = siteSettings.telegramImageUrl || DEFAULT_TELEGRAM_IMAGE;

  const ctaContent = (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-sky-200/80 bg-white shadow-xs transition-all duration-200 hover:border-sky-400 hover:shadow-md dark:border-sky-900/60 dark:bg-[#131722] dark:hover:border-sky-700 ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        {/* Visual Telegram Image */}
        <div className={compact ? 'md:col-span-4' : 'md:col-span-5'}>
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 dark:border-slate-800">
            <img
              src={bannerImg}
              alt="Speedy Modz Official Telegram Community"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </div>
        </div>

        {/* Copy & Permanent Action */}
        <div className={compact ? 'md:col-span-8' : 'md:col-span-7'}>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
            <Send className="h-3.5 w-3.5" />
            <span>Official Telegram Community</span>
          </div>

          <h2
            className={`mt-1.5 font-display font-bold tracking-tight text-slate-900 dark:text-white ${
              compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
            }`}
          >
            Join Speedy Modz on Telegram
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {hasUrl
              ? 'Tap the Telegram image or button below for instant mod release alerts, direct APK mirrors, update changelogs, and community support.'
              : 'Get instant APK release alerts, direct updates, and community support directly on Telegram.'}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {hasUrl ? (
              <span className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors group-hover:bg-sky-700">
                <Send className="h-4 w-4" />
                <span>Open Telegram Channel</span>
                <ArrowUpRight className="h-4 w-4" />
              </span>
            ) : (
              <Link
                to="/account"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700"
              >
                <Send className="h-4 w-4" />
                <span>
                  {authUser?.role === 'admin'
                    ? 'Add Your Telegram Link Now'
                    : 'Connect Telegram Channel (Admin)'}
                </span>
              </Link>
            )}

            {hasUrl && (
              <span className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                {siteSettings.telegramUrl}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (hasUrl) {
    return (
      <a
        href={siteSettings.telegramUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Join Speedy Modz Official Telegram Channel"
        className="block"
      >
        {ctaContent}
      </a>
    );
  }

  return ctaContent;
};
