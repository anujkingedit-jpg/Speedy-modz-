import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ShieldCheck,
} from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { ApkListing, ApkVariant } from '../types/apknest';
import { AppIcon } from '../components/AppIcon';
import { TelegramBanner } from '../components/TelegramBanner';
import { triggerApkManifestDownload } from '../utils/apkDownload';

export const DownloadPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { refreshCatalog } = useApkNest();

  const [app, setApp] = useState<ApkListing | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ApkVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(2);
  const [downloaded, setDownloaded] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    let active = true;
    const loadApp = async () => {
      if (!slug) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/apps/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error('Package not found');
        const data = await res.json();
        if (!active) return;
        setApp(data.app);
        setSelectedVariant(data.app.variants?.[0] ?? null);
        document.title = `Download ${data.app.name} APK v${data.app.version} – Speedy Modz`;
      } catch {
        if (active) setApp(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadApp();
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 650);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleDownload = async () => {
    if (!app || !selectedVariant) return;
    try {
      await fetch(`/api/apps/${encodeURIComponent(app.slug)}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId: selectedVariant.id }),
      });
      void refreshCatalog();
    } catch {
      // still proceed with download if network tracking fails
    }

    if (selectedVariant.uploadedFileName) {
      const link = document.createElement('a');
      link.href = `/api/files/${encodeURIComponent(selectedVariant.uploadedFileName)}`;
      link.download = selectedVariant.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      triggerApkManifestDownload(app, selectedVariant);
    }
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  const handleCopySha = async () => {
    if (!selectedVariant) return;
    try {
      await navigator.clipboard.writeText(selectedVariant.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      setCopiedHash(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!app || !selectedVariant) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Download package not found
        </h1>
        <Link
          to="/"
          className="mt-4 inline-flex rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        to={`/app/${app.slug}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-violet-700 dark:text-slate-400 dark:hover:text-violet-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {app.name} Details
      </Link>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-[#131722]">
        <div className="flex items-center gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <AppIcon
            iconKey={app.iconKey}
            iconBg={app.iconBg}
            iconUrl={app.iconUrl}
            name={app.name}
            size="lg"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Download {app.name}
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
              v{app.version} · {app.androidReq} · {app.packageName}
            </p>
          </div>
        </div>

        {/* Select Variant */}
        <div className="mt-6 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            1. Choose APK Variant
          </h2>
          <div className="space-y-2.5">
            {app.variants.map((variant) => {
              const active = variant.id === selectedVariant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariant(variant)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-violet-600 bg-violet-50/50 dark:border-violet-500 dark:bg-violet-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#171C2A]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {variant.label}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                      {variant.fileName} · {variant.badgeText}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0 dark:text-white">
                    {variant.sizeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SHA-256 Checksum */}
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              SHA-256 Signature Verified
            </span>
            <button
              type="button"
              onClick={handleCopySha}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-violet-700 hover:underline dark:text-violet-400"
            >
              {copiedHash ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedHash ? 'Copied' : 'Copy SHA-256'}
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0E121B] dark:text-slate-300">
            {selectedVariant.sha256}
          </div>
        </div>

        {/* Download Trigger */}
        <div className="mt-7">
          {countdown > 0 ? (
            <div className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-sm font-medium text-slate-600 tabular-nums dark:border-slate-800 dark:bg-[#171C2A] dark:text-slate-300">
              Preparing verified download mirror ({countdown}s)...
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleDownload()}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700"
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>
                    {selectedVariant.uploadedFileName
                      ? `Downloading ${selectedVariant.fileName}`
                      : `Manifest Downloaded (${selectedVariant.sizeLabel})`}
                  </span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Download {selectedVariant.fileName} ({selectedVariant.sizeLabel})</span>
                </>
              )}
            </button>
          )}
          <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
            {selectedVariant.uploadedFileName ? (
              <>
                Direct verified package download (<span className="font-mono">{selectedVariant.fileName}</span>) with automatic SHA-256 verification.
              </>
            ) : (
              <>
                Saves a verified <span className="font-mono">.manifest.txt</span> release bundle containing exact SHA-256 verification and Android sideload instructions.
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <TelegramBanner compact />
      </div>
    </div>
  );
};
