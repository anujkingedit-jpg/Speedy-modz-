import React, { useState } from 'react';
import { ScreenshotItem } from '../types/apknest';

interface ScreenshotPreviewProps {
  shot: ScreenshotItem;
  appName: string;
}

export const ScreenshotPreview: React.FC<ScreenshotPreviewProps> = ({ shot, appName }) => {
  const [failed, setFailed] = useState(false);

  if (shot.imageUrl && !failed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#161B26]">
        <img
          src={shot.imageUrl}
          alt={`${appName} — ${shot.caption}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3.5 py-2.5">
          <p className="text-xs font-medium text-white">{shot.caption}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-[#161B26]">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {appName}
        </span>
        <span
          className="h-2.5 w-8 rounded-full opacity-75"
          style={{ backgroundColor: shot.accentColor }}
        />
      </div>

      {/* Stylized clean UI skeleton representing app screen */}
      <div className="my-auto space-y-2.5 rounded-lg border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-700/70 dark:bg-[#111520]">
        <div className="flex items-center gap-2.5">
          <div
            className="h-8 w-8 rounded-lg"
            style={{ backgroundColor: `${shot.accentColor}25`, border: `1px solid ${shot.accentColor}50` }}
          />
          <div className="flex-1 space-y-1.5">
            <div className="h-2.5 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-2 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="h-12 rounded-md bg-slate-100 dark:bg-slate-800/80" />
          <div className="h-12 rounded-md bg-slate-100 dark:bg-slate-800/80" />
          <div
            className="h-12 rounded-md"
            style={{ backgroundColor: `${shot.accentColor}22` }}
          />
        </div>
      </div>

      <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{shot.caption}</p>
    </div>
  );
};
