import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bookmark,
  Check,
  ChevronRight,
  Download,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { ApkListing, AppReview, ScreenshotItem } from '../types/apknest';
import { AppIcon } from '../components/AppIcon';
import { AppListingCard } from '../components/AppListingCard';
import { ScreenshotPreview } from '../components/ScreenshotPreview';
import { TelegramBanner } from '../components/TelegramBanner';
import { triggerApkManifestDownload } from '../utils/apkDownload';

function formatCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(0)}K`;
  return String(num);
}

export const AppDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { bookmarks, toggleBookmark, authUser, refreshCatalog } = useApkNest();

  const [app, setApp] = useState<ApkListing | null>(null);
  const [similarApps, setSimilarApps] = useState<ApkListing[]>([]);
  const [relatedApps, setRelatedApps] = useState<ApkListing[]>([]);
  const [reviews, setReviews] = useState<AppReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxShot, setLightboxShot] = useState<ScreenshotItem | null>(null);

  // Review form
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);

  useEffect(() => {
    if (authUser?.name && !reviewAuthor) {
      setReviewAuthor(authUser.name);
    }
  }, [authUser, reviewAuthor]);

  useEffect(() => {
    let active = true;
    const loadDetail = async () => {
      if (!slug) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/apps/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error('Application not found');
        const data = await res.json();
        if (!active) return;
        setApp(data.app);
        setSimilarApps(data.similarApps ?? []);
        setRelatedApps(data.relatedApps ?? []);
        setReviews(data.reviews ?? []);
        document.title = `${data.app.name} APK v${data.app.version} – Speedy Modz`;
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load app details');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app || !reviewAuthor.trim() || !reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewNotice(null);
    try {
      const res = await fetch(`/api/apps/${encodeURIComponent(app.slug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: reviewAuthor.trim(),
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post review');
      setReviews((prev) => [data.review, ...prev]);
      setApp((prev) =>
        prev
          ? { ...prev, rating: data.rating, ratingCount: data.ratingCount }
          : prev
      );
      setReviewComment('');
      setReviewNotice('Review published');
      void refreshCatalog();
    } catch (err) {
      setReviewNotice(err instanceof Error ? err.message : 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 h-72 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {error || 'App not found'}
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          The requested APK listing could not be located in Speedy Modz.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
        >
          Return to Homepage
        </Link>
      </div>
    );
  }

  const isSaved = bookmarks.includes(app.slug);

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Link to="/" className="hover:text-violet-700 dark:hover:text-violet-400">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to={app.type === 'game' ? '/games' : '/apps'}
          className="hover:text-violet-700 dark:hover:text-violet-400"
        >
          {app.type === 'game' ? 'Games' : 'Apps'}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to={`/${app.type === 'game' ? 'games' : 'apps'}?category=${encodeURIComponent(app.category)}`}
          className="hover:text-violet-700 dark:hover:text-violet-400"
        >
          {app.category}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-slate-900 dark:text-slate-200">{app.name}</span>
      </nav>

      {/* Main Header Card */}
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#131722]">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-5">
            <AppIcon
              iconKey={app.iconKey}
              iconBg={app.iconBg}
              iconUrl={app.iconUrl}
              name={app.name}
              size="xl"
            />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {app.name}
              </h1>
              <p className="mt-1 text-sm font-medium text-violet-700 dark:text-violet-400">
                {app.developer}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                {app.packageName}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                  <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                  {app.rating.toFixed(1)} ({app.ratingCount.toLocaleString()} votes)
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono tabular-nums">{formatCount(app.downloadsCount)} downloads</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>{app.category}</span>
              </div>
            </div>
          </div>

          {/* Primary Download & Save CTAs */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to={`/download/${app.slug}`}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Download APK ({app.sizeLabel})</span>
            </Link>

            <button
              type="button"
              onClick={() => toggleBookmark(app.slug)}
              className={`inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                isSaved
                  ? 'border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-500 dark:bg-violet-950/50 dark:text-violet-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-[#171C2A] dark:text-slate-200'
              }`}
            >
              {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Technical Metadata Grid */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3 lg:grid-cols-6 dark:border-slate-800">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Latest Version</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
              v{app.version}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">File Size</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
              {app.sizeLabel}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Android Req</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 dark:text-white">
              {app.androidReq}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Category</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
              {app.category}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Last Updated</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
              {app.updatedAt}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Verification</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              SHA-256 Clean
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width Telegram Banner */}
      <section className="mt-6">
        <TelegramBanner compact />
      </section>

      {/* Main 2-Column Content */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Screenshots Gallery */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131722]">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Screenshots Gallery
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {app.screenshots.map((shot) => (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => setLightboxShot(shot)}
                  className="cursor-pointer text-left transition-transform hover:-translate-y-0.5"
                >
                  <ScreenshotPreview shot={shot} appName={app.name} />
                </button>
              ))}
            </div>
          </section>

          {/* Description */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131722]">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              About {app.name}
            </h2>
            {app.modInfo && (
              <p className="mt-2 font-mono text-xs font-medium text-violet-700 dark:text-violet-400">
                Build Summary: {app.modInfo}
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {app.description}
            </p>

            {/* Features */}
            <h3 className="mt-6 font-display text-base font-semibold text-slate-900 dark:text-white">
              Key Features
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {app.features.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* What's New */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131722]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                What&apos;s New in v{app.version}
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {app.updatedAt}
              </span>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {app.whatsNew.map((note, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-violet-600 dark:text-violet-400">•</span>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Previous Versions */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131722]">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Previous Versions
            </h2>
            {app.previousVersions.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                v{app.version} is the initial verified release archived for {app.name}.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                {app.previousVersions.map((prev) => (
                  <div
                    key={prev.version}
                    className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-white">
                        v{prev.version} · {prev.sizeLabel}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {prev.updatedAt} — {prev.notes}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        app.variants[0] &&
                        triggerApkManifestDownload(
                          app,
                          app.variants[0],
                          prev.version,
                          prev.sha256
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-violet-400 hover:text-violet-700 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:border-violet-600 dark:hover:text-violet-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download v{prev.version}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* User Ratings & Reviews */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131722]">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Community Reviews ({reviews.length})
            </h2>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#171C2A]"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="Your name"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-white"
                />
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  aria-label="Select star rating"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-white"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Good</option>
                  <option value={3}>3 Stars — Average</option>
                  <option value={2}>2 Stars — Needs Fixes</option>
                  <option value={1}>1 Star — Broken</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your device compatibility and build experience..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#111520] dark:text-white"
              />
              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="cursor-pointer rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
                {reviewNotice && (
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {reviewNotice}
                  </span>
                )}
              </div>
            </form>

            <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Be the first to review {app.name} v{app.version}.
                </p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {rev.author}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {rev.createdAt}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                      {rev.comment}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Similar & Related Apps */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131722]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Similar Apps
            </h2>
            <div className="mt-4 space-y-3">
              {similarApps.length === 0 ? (
                <p className="text-xs text-slate-500">No other apps in this category yet.</p>
              ) : (
                similarApps.map((item) => <AppListingCard key={item.id} item={item} />)
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131722]">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Related {app.type === 'game' ? 'Games' : 'Apps'}
            </h2>
            <div className="mt-4 space-y-3">
              {relatedApps.map((item) => (
                <AppListingCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Lightbox Modal */}
      {lightboxShot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setLightboxShot(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl border border-slate-700 bg-white p-4 dark:bg-[#131722]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {app.name} — {lightboxShot.caption}
              </p>
              <button
                type="button"
                onClick={() => setLightboxShot(null)}
                aria-label="Close screenshot preview"
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ScreenshotPreview shot={lightboxShot} appName={app.name} />
          </div>
        </div>
      )}
    </div>
  );
};
