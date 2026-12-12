import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { ApkListing } from '../types/apknest';
import { AppIcon } from './AppIcon';

interface AppListingCardProps {
  item: ApkListing;
  showSize?: boolean;
  showDate?: boolean;
  rank?: number;
}

export const AppListingCard: React.FC<AppListingCardProps> = ({
  item,
  showSize = false,
  showDate = false,
  rank,
}) => {
  return (
    <Link
      to={`/app/${item.slug}`}
      className="group relative flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-slate-800 dark:bg-[#131722] dark:hover:border-violet-700"
    >
      {typeof rank === 'number' && (
        <span className="w-6 shrink-0 font-mono text-sm font-bold text-violet-600 tabular-nums dark:text-violet-400">
          {String(rank).padStart(2, '0')}
        </span>
      )}

      <AppIcon
        iconKey={item.iconKey}
        iconBg={item.iconBg}
        iconUrl={item.iconUrl}
        name={item.name}
        size="md"
      />

      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-base font-semibold text-slate-900 transition-colors group-hover:text-violet-700 dark:text-slate-50 dark:group-hover:text-violet-400">
          {item.name}
        </h3>

        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
          {item.developer}
        </p>

        {/* Clean unboxed metadata with typographic separators */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1 font-medium tabular-nums">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {item.rating.toFixed(1)}
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
            v{item.version}
          </span>
          {showSize && (
            <>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                {item.sizeLabel}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="truncate font-medium text-violet-700 dark:text-violet-400">
            {item.category}
          </span>
          {showDate && (
            <>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                {item.updatedAt}
              </span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
};
