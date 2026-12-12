import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Download,
  ImagePlus,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useApkNest } from '../context/ApkNestContext';
import { APP_CATEGORIES, GAME_CATEGORIES, ListingType } from '../types/apknest';
import { AppIcon } from '../components/AppIcon';
import { AppListingCard } from '../components/AppListingCard';

interface AdminOverview {
  appsCount: number;
  gamesCount: number;
  newsCount: number;
  reviewsCount: number;
  usersCount: number;
  totalDownloads: number;
  recentDownloads: {
    id: string;
    slug: string;
    appName: string;
    version: string;
    variantLabel: string;
    timestamp: string;
  }[];
}

export const AccountAdminPage: React.FC = () => {
  const {
    listings,
    news,
    siteSettings,
    bookmarks,
    authUser,
    authToken,
    authStatus,
    login,
    register,
    claimAdmin,
    logout,
    authFetch,
    refreshCatalog,
  } = useApkNest();

  const [authTab, setAuthTab] = useState<'member' | 'admin'>('member');
  const [memberMode, setMemberMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  // Admin Portal state
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [adminSection, setAdminSection] = useState<'apps' | 'news' | 'telegram'>('apps');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);

  // Telegram settings form
  const [telegramInput, setTelegramInput] = useState(siteSettings.telegramUrl || '');
  const [selectedTelegramImage, setSelectedTelegramImage] = useState<File | null>(null);
  const [telegramImagePreview, setTelegramImagePreview] = useState<string | null>(null);
  const [savingTelegram, setSavingTelegram] = useState(false);
  const [telegramError, setTelegramError] = useState<string | null>(null);
  const [telegramSuccess, setTelegramSuccess] = useState<string | null>(null);

  useEffect(() => {
    setTelegramInput(siteSettings.telegramUrl || '');
  }, [siteSettings.telegramUrl]);

  useEffect(() => {
    if (!selectedTelegramImage) {
      setTelegramImagePreview(null);
      return;
    }
    const objUrl = URL.createObjectURL(selectedTelegramImage);
    setTelegramImagePreview(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [selectedTelegramImage]);

  // New App form
  const [appName, setAppName] = useState('');
  const [appDev, setAppDev] = useState('');
  const [appType, setAppType] = useState<ListingType>('app');
  const [appCategory, setAppCategory] = useState('Tools');
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [appSizeMb, setAppSizeMb] = useState('42.0');
  const [appDesc, setAppDesc] = useState('');
  const [selectedIconFile, setSelectedIconFile] = useState<File | null>(null);
  const [iconPreviewUrl, setIconPreviewUrl] = useState<string | null>(null);
  const [selectedApkFile, setSelectedApkFile] = useState<File | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [publishPercent, setPublishPercent] = useState<number | null>(null);
  const [publishStage, setPublishStage] = useState('');
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedIconFile) {
      setIconPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedIconFile);
    setIconPreviewUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedIconFile]);

  // New News form
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState('App Updates');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsBody, setNewsBody] = useState('');

  const loadOverview = async () => {
    try {
      const res = await authFetch('/api/admin/overview');
      if (res.ok) {
        const data = (await res.json()) as AdminOverview;
        setOverview(data);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (authUser?.role === 'admin') {
      void loadOverview();
    }
  }, [authUser]);

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 2600);
  };

  const handleDownloadProjectZip = async () => {
    setDownloadingZip(true);
    try {
      const res = await authFetch('/api/admin/export-zip');
      if (res.status === 401) {
        logout();
        showNotice('Admin session expired. Please sign in again.');
        return;
      }
      if (!res.ok) {
        let msg = `ZIP export failed (${res.status})`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) msg = data.error;
        } catch {
          // ignore parse error
        }
        showNotice(msg);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'speedy-modz-source.zip';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice('Project ZIP downloaded: speedy-modz-source.zip');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to download project ZIP.');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      if (memberMode === 'register') {
        await register(name, email, password);
      } else {
        await login(email, password, 'auto');
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      if (!authStatus.envPasscodeConfigured && !authStatus.adminClaimed) {
        await claimAdmin(password, name || 'Speedy Modz Admin');
      } else {
        await login('admin@apknest.local', password, 'admin');
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const parseApiResponse = async <T,>(res: Response): Promise<T> => {
    const raw = await res.text();
    let parsed: Record<string, unknown> = {};
    if (raw) {
      try {
        parsed = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        parsed = { error: `Server returned status ${res.status}` };
      }
    }
    if (res.status === 401) {
      logout();
      throw new Error('Admin session expired. Please sign in again.');
    }
    if (!res.ok) {
      throw new Error(
        typeof parsed.error === 'string' && parsed.error
          ? parsed.error
          : `Request failed (${res.status})`
      );
    }
    return parsed as T;
  };

  const uploadChunkWithProgress = (
    uploadId: string,
    chunk: Blob,
    onProgress: (loadedBytes: number) => void
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/api/admin/upload-chunk?uploadId=${encodeURIComponent(uploadId)}`, true);
      xhr.withCredentials = true;
      if (authToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
      }
      xhr.setRequestHeader('X-Requested-With', 'SpeedyModz');
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(event.loaded);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(chunk.size);
          resolve();
          return;
        }
        let msg = `Chunk upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText || '{}') as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          // keep fallback message
        }
        if (xhr.status === 401) {
          logout();
          msg = 'Admin session expired. Please sign in again.';
        }
        reject(new Error(msg));
      };

      xhr.onerror = () => reject(new Error('Network error while uploading file chunk.'));
      xhr.onabort = () => reject(new Error('Upload was cancelled.'));
      xhr.send(chunk);
    });
  };

  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishError(null);
    setPublishSuccess(null);
    setUploadingFile(true);
    setPublishPercent(2);
    setPublishStage(
      selectedIconFile
        ? 'Uploading app image...'
        : selectedApkFile
          ? 'Starting file upload...'
          : 'Preparing package...'
    );

    try {
      let uploadedIconUrl: string | undefined;
      if (selectedIconFile) {
        setPublishPercent(8);
        const iconRes = await authFetch(
          `/api/admin/upload-image?filename=${encodeURIComponent(selectedIconFile.name)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': selectedIconFile.type || 'application/octet-stream',
            },
            body: selectedIconFile,
          }
        );
        const iconData = await parseApiResponse<{ imageUrl: string }>(iconRes);
        uploadedIconUrl = iconData.imageUrl;
        setPublishPercent(18);
      }

      let uploadPayload: {
        uploadedFileName?: string;
        originalFileName?: string;
        uploadedFileSizeMb?: number;
        uploadedSha256?: string;
      } = {};

      if (selectedApkFile) {
        const initRes = await authFetch('/api/admin/upload-init', {
          method: 'POST',
          body: JSON.stringify({
            filename: selectedApkFile.name,
            size: selectedApkFile.size,
          }),
        });
        const initData = await parseApiResponse<{ uploadId: string }>(initRes);

        const CHUNK_SIZE = 8 * 1024 * 1024; // 8 MB chunks for fast uploads up to 2 GB
        const totalSize = Math.max(1, selectedApkFile.size);
        let offset = 0;

        const formatByteLabel = (bytes: number) => {
          const mb = bytes / (1024 * 1024);
          return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;
        };

        const basePct = selectedIconFile ? 20 : 3;
        const spanPct = 90 - basePct;

        while (offset < selectedApkFile.size) {
          const end = Math.min(offset + CHUNK_SIZE, selectedApkFile.size);
          const chunk = selectedApkFile.slice(offset, end);
          const chunkBaseOffset = offset;

          await uploadChunkWithProgress(initData.uploadId, chunk, (loadedInChunk) => {
            const totalUploaded = Math.min(totalSize, chunkBaseOffset + loadedInChunk);
            const pct = Math.min(90, Math.max(basePct, Math.round((totalUploaded / totalSize) * spanPct) + basePct));
            setPublishPercent(pct);
            setPublishStage(
              `Uploading ${formatByteLabel(totalUploaded)} / ${formatByteLabel(totalSize)}`
            );
          });

          offset = end;
        }

        setPublishPercent(93);
        setPublishStage('Verifying SHA-256 package signature...');

        const completeRes = await authFetch('/api/admin/upload-complete', {
          method: 'POST',
          body: JSON.stringify({ uploadId: initData.uploadId }),
        });
        const uploadData = await parseApiResponse<{
          uploadedFileName: string;
          originalFileName: string;
          sizeMb: number;
          sha256: string;
        }>(completeRes);

        uploadPayload = {
          uploadedFileName: uploadData.uploadedFileName,
          originalFileName: uploadData.originalFileName,
          uploadedFileSizeMb: uploadData.sizeMb,
          uploadedSha256: uploadData.sha256,
        };
      } else {
        setPublishPercent(65);
      }

      setPublishPercent(96);
      setPublishStage('Publishing listing to catalog...');

      const res = await authFetch('/api/admin/apps', {
        method: 'POST',
        body: JSON.stringify({
          name: appName.trim(),
          developer: appDev.trim(),
          type: appType,
          category: appCategory,
          version: appVersion.trim() || '1.0.0',
          sizeMb: Math.max(0.1, Number(appSizeMb) || 42),
          shortDescription: appDesc.trim(),
          iconUrl: uploadedIconUrl,
          isEditorsChoice: true,
          isPopular: true,
          ...uploadPayload,
        }),
      });
      const data = await parseApiResponse<{ app: { name: string; slug: string } }>(res);

      setPublishPercent(99);
      setPublishStage('Refreshing Speedy Modz catalog...');

      setAppName('');
      setAppDev('');
      setAppDesc('');
      setSelectedIconFile(null);
      setSelectedApkFile(null);
      await refreshCatalog();
      await loadOverview();

      setPublishPercent(100);
      setPublishStage('Published successfully!');
      setPublishSuccess(`"${data.app.name}" is now live on Speedy Modz (100%).`);
      showNotice(`Published ${data.app.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not publish package.';
      setPublishError(msg);
      setPublishStage('Publish failed');
      setPublishPercent(null);
      showNotice(msg);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleBumpVersion = async (id: string, currentVersion: string) => {
    const parts = currentVersion.split('.');
    const last = Number.parseInt(parts[parts.length - 1] || '0', 10);
    const nextVersion = Number.isNaN(last)
      ? `${currentVersion}.1`
      : [...parts.slice(0, -1), String(last + 1)].join('.');
    try {
      const res = await authFetch(`/api/admin/apps/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ version: nextVersion }),
      });
      if (res.ok) {
        await refreshCatalog();
        showNotice(`Updated version to v${nextVersion}`);
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteApp = async (id: string, itemName?: string) => {
    try {
      const res = await authFetch(`/api/admin/apps/${id}`, { method: 'DELETE' });
      await parseApiResponse<{ deletedId: string }>(res);
      setConfirmDeleteId(null);
      await refreshCatalog();
      await loadOverview();
      showNotice(itemName ? `Deleted "${itemName}" permanently` : 'Listing deleted permanently');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not delete listing');
    }
  };

  const handleCreateNews = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/admin/news', {
        method: 'POST',
        body: JSON.stringify({
          title: newsTitle,
          category: newsCategory,
          shortDescription: newsSummary,
          content: newsBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish article');
      setNewsTitle('');
      setNewsSummary('');
      setNewsBody('');
      await refreshCatalog();
      await loadOverview();
      showNotice('News article published');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not publish news');
    }
  };

  const handleSaveTelegram = async (e: React.FormEvent, overrideUrl?: string) => {
    e.preventDefault();
    setTelegramError(null);
    setTelegramSuccess(null);
    setSavingTelegram(true);
    try {
      let nextImageUrl: string | undefined;
      if (selectedTelegramImage && overrideUrl === undefined) {
        const imgRes = await authFetch(
          `/api/admin/upload-image?filename=${encodeURIComponent(selectedTelegramImage.name)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': selectedTelegramImage.type || 'application/octet-stream',
            },
            body: selectedTelegramImage,
          }
        );
        const imgData = await parseApiResponse<{ imageUrl: string }>(imgRes);
        nextImageUrl = imgData.imageUrl;
      }

      const valueToSave = overrideUrl !== undefined ? overrideUrl : telegramInput;
      const res = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          telegramUrl: valueToSave,
          ...(nextImageUrl ? { telegramImageUrl: nextImageUrl } : {}),
        }),
      });
      const data = await parseApiResponse<{
        siteSettings: { telegramUrl: string; telegramImageUrl?: string };
      }>(res);
      setTelegramInput(data.siteSettings.telegramUrl);
      setSelectedTelegramImage(null);
      await refreshCatalog();
      setTelegramSuccess(
        data.siteSettings.telegramUrl
          ? 'Telegram image & link saved permanently across Speedy Modz!'
          : 'Telegram link removed from site.'
      );
      showNotice(data.siteSettings.telegramUrl ? 'Telegram link saved' : 'Telegram link removed');
    } catch (err) {
      setTelegramError(err instanceof Error ? err.message : 'Could not update Telegram link');
    } finally {
      setSavingTelegram(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    try {
      const res = await authFetch(`/api/admin/news/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await refreshCatalog();
        await loadOverview();
        showNotice('Article deleted');
      }
    } catch {
      // ignore
    }
  };

  const savedListings = listings.filter((l) => bookmarks.includes(l.slug));

  if (!authUser) {
    const needsAdminClaim = !authStatus.envPasscodeConfigured && !authStatus.adminClaimed;

    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-[#131722]">
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setAuthTab('member');
                setAuthError(null);
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                authTab === 'member'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A202F] dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Member Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('admin');
                setAuthError(null);
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
                authTab === 'admin'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A202F] dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Portal
            </button>
          </div>

          {authTab === 'member' ? (
            <form onSubmit={handleMemberSubmit} className="mt-6 space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {memberMode === 'login' ? 'Sign in to Speedy Modz' : 'Create a Member Account'}
                </h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Manage saved apps and post verified community reviews.
                </p>
              </div>

              {memberMode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
              </div>

              {authError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : memberMode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                {memberMode === 'login' ? 'New to Speedy Modz?' : 'Already registered?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMemberMode(memberMode === 'login' ? 'register' : 'login');
                    setAuthError(null);
                    setShowForgotHelp(false);
                  }}
                  className="cursor-pointer font-semibold text-violet-700 hover:underline dark:text-violet-400"
                >
                  {memberMode === 'login' ? 'Create an account' : 'Sign in instead'}
                </button>
              </p>

              {memberMode === 'login' && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowForgotHelp((prev) => !prev)}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-violet-700 hover:underline dark:text-slate-400 dark:hover:text-violet-400"
                  >
                    Forgot password?
                  </button>
                  {showForgotHelp && (
                    <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#171C2A] dark:text-slate-300">
                      Member passwords are securely hashed on the server. If you forgot your login password, create a new member account with another email or ask the site Admin to update your access.
                    </div>
                  )}
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleAdminSubmit} className="mt-6 space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {needsAdminClaim ? 'First-Run Admin Setup' : 'Admin Sign In'}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {needsAdminClaim
                    ? 'Set your server-side admin password once to claim the Speedy Modz management console. Your login stays active automatically across reloads.'
                    : 'Enter your administrator password once. Your session stays signed in automatically across page reloads.'}
                </p>
              </div>

              {needsAdminClaim && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Admin Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Speedy Modz Admin"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {needsAdminClaim ? 'Choose Admin Password (6+ characters)' : 'Admin Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
              </div>

              {authError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
              >
                {submitting
                  ? 'Verifying...'
                  : needsAdminClaim
                    ? 'Claim Admin Access'
                    : 'Unlock Admin Console'}
              </button>

              {!needsAdminClaim && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowForgotHelp((prev) => !prev)}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-violet-700 hover:underline dark:text-slate-400 dark:hover:text-violet-400"
                  >
                    Forgot admin password?
                  </button>
                  {showForgotHelp && (
                    <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#171C2A] dark:text-slate-300">
                      To reset your Admin password safely, open AI Studio <strong>Settings → Secrets</strong>, add <code className="font-mono font-semibold">ADMIN_PASSCODE</code> with your new password, and reload the app. It immediately overrides the old password.
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Saved Bookmarks Preview even before sign-in */}
        {savedListings.length > 0 && (
          <div className="mt-8">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Saved Apps ({savedListings.length})
            </h2>
            <div className="mt-3 space-y-3">
              {savedListings.map((item) => (
                <AppListingCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
      {/* Signed-in Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#131722]">
        <div>
          <p className="text-xs font-semibold text-violet-700 dark:text-violet-400">
            Signed in · Role: {authUser.role.toUpperCase()}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome, {authUser.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{authUser.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {authUser.role === 'admin' && (
            <button
              type="button"
              onClick={handleDownloadProjectZip}
              disabled={downloadingZip}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {downloadingZip ? 'Preparing ZIP...' : 'Download Project ZIP'}
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
          {actionNotice}
        </div>
      )}

      {/* Admin Controls */}
      {authUser.role === 'admin' && (
        <div className="mt-8 space-y-8">
          {/* Metrics */}
          {overview && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                ['Published Apps', overview.appsCount],
                ['Published Games', overview.gamesCount],
                ['News Articles', overview.newsCount],
                ['Total Downloads', overview.totalDownloads.toLocaleString()],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131722]"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                    {val}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Switch Manage Section */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/75 p-1 w-fit dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setAdminSection('apps')}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold ${
                adminSection === 'apps'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#171D2B] dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Manage Apps &amp; Games ({listings.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminSection('news')}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold ${
                adminSection === 'news'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#171D2B] dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Manage News ({news.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminSection('telegram')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${
                adminSection === 'telegram'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#171D2B] dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Send className="h-3.5 w-3.5 text-sky-500" />
              Telegram Link
            </button>
          </div>

          {adminSection === 'telegram' ? (
            <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#131722]">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                <Send className="h-4 w-4 text-sky-500" />
                Telegram Channel / Group Link
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Add your Telegram channel or group link (e.g.{' '}
                <code className="font-mono font-semibold">https://t.me/yourchannel</code> or{' '}
                <code className="font-mono font-semibold">@yourchannel</code>). Visitors will see a Join Telegram button in the header, homepage, and footer.
              </p>

              <form onSubmit={(e) => void handleSaveTelegram(e)} className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Telegram URL or @username
                  </label>
                  <input
                    type="text"
                    value={telegramInput}
                    onChange={(e) => {
                      setTelegramInput(e.target.value);
                      setTelegramError(null);
                      setTelegramSuccess(null);
                    }}
                    placeholder="https://t.me/speedymodz"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Telegram Banner Image (Default banner active, or upload custom PNG/JPG/WEBP)
                    </label>
                    {selectedTelegramImage && !savingTelegram && (
                      <button
                        type="button"
                        onClick={() => setSelectedTelegramImage(null)}
                        className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="mb-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 dark:border-slate-800">
                    <img
                      src={
                        telegramImagePreview ||
                        siteSettings.telegramImageUrl ||
                        '/src/assets/images/telegram_community_banner_1797055098411.jpg'
                      }
                      alt="Telegram community banner preview"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition-colors hover:border-sky-500 dark:border-slate-700 dark:bg-[#171C2A] dark:text-slate-300">
                    <span className="flex items-center gap-2 truncate">
                      <ImagePlus className="h-4 w-4 shrink-0 text-sky-500" />
                      <span className="truncate">
                        {selectedTelegramImage
                          ? selectedTelegramImage.name
                          : 'Upload custom Telegram banner image (optional)'}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      disabled={savingTelegram}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setSelectedTelegramImage(file);
                        setTelegramError(null);
                        setTelegramSuccess(null);
                      }}
                    />
                  </label>
                </div>

                {telegramError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    {telegramError}
                  </div>
                )}

                {telegramSuccess && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {telegramSuccess}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingTelegram}
                    className="cursor-pointer rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                  >
                    {savingTelegram ? 'Saving...' : 'Save Telegram Link'}
                  </button>
                  {siteSettings.telegramUrl && (
                    <button
                      type="button"
                      disabled={savingTelegram}
                      onClick={(e) => void handleSaveTelegram(e, '')}
                      className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Remove Link
                    </button>
                  )}
                </div>
              </form>
            </div>
          ) : adminSection === 'apps' ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Create Form */}
              <form
                onSubmit={handleCreateApp}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#131722]"
              >
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                  <Plus className="h-4 w-4 text-violet-600" />
                  Add New App or Game
                </h2>

                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="App or Game Name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />

                <input
                  type="text"
                  required
                  value={appDev}
                  onChange={(e) => setAppDev(e.target.value)}
                  placeholder="Developer Name"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />

                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={appType}
                    onChange={(e) => {
                      const next = e.target.value as ListingType;
                      setAppType(next);
                      setAppCategory(next === 'game' ? 'Action' : 'Tools');
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  >
                    <option value="app">App</option>
                    <option value="game">Game</option>
                  </select>

                  <select
                    value={appCategory}
                    onChange={(e) => setAppCategory(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  >
                    {(appType === 'game' ? GAME_CATEGORIES : APP_CATEGORIES).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={appVersion}
                    onChange={(e) => setAppVersion(e.target.value)}
                    placeholder="Version (e.g. 2.1.0)"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={appSizeMb}
                    onChange={(e) => setAppSizeMb(e.target.value)}
                    placeholder="Size (MB)"
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                  />
                </div>

                <textarea
                  required
                  rows={3}
                  value={appDesc}
                  onChange={(e) => setAppDesc(e.target.value)}
                  placeholder="Short description..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      App Image / Icon (Optional, PNG / JPG / WEBP)
                    </label>
                    {selectedIconFile && !uploadingFile && (
                      <button
                        type="button"
                        onClick={() => setSelectedIconFile(null)}
                        className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition-colors hover:border-violet-500 dark:border-slate-700 dark:bg-[#171C2A] dark:text-slate-300">
                    <span className="flex items-center gap-2.5 truncate">
                      {iconPreviewUrl ? (
                        <img
                          src={iconPreviewUrl}
                          alt="Selected app icon preview"
                          className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                        />
                      ) : (
                        <ImagePlus className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                      )}
                      <span className="truncate">
                        {selectedIconFile
                          ? selectedIconFile.name
                          : 'Choose app photo or logo (.png, .jpg, .webp)'}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      disabled={uploadingFile}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setSelectedIconFile(file);
                        setPublishError(null);
                        setPublishSuccess(null);
                        setPublishPercent(null);
                      }}
                    />
                  </label>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Upload APK / XAPK / ZIP File (Optional, up to 2 GB)
                    </label>
                    {selectedApkFile && !uploadingFile && (
                      <button
                        type="button"
                        onClick={() => setSelectedApkFile(null)}
                        className="cursor-pointer text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                      >
                        Remove file
                      </button>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 transition-colors hover:border-violet-500 dark:border-slate-700 dark:bg-[#171C2A] dark:text-slate-300">
                    <span className="flex items-center gap-2 truncate">
                      {selectedApkFile ? (
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Upload className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                      )}
                      <span className="truncate">
                        {selectedApkFile
                          ? `${selectedApkFile.name} (${
                              selectedApkFile.size >= 1024 * 1024 * 1024
                                ? `${(selectedApkFile.size / (1024 * 1024 * 1024)).toFixed(2)} GB`
                                : `${Math.max(0.1, selectedApkFile.size / (1024 * 1024)).toFixed(1)} MB`
                            })`
                          : 'Choose .apk, .xapk, .apks, or .zip file (up to 2 GB)'}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept=".apk,.xapk,.apks,.zip"
                      disabled={uploadingFile}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setSelectedApkFile(file);
                        setPublishError(null);
                        setPublishSuccess(null);
                        setPublishPercent(null);
                        if (file) {
                          const mb = Math.max(0.1, file.size / (1024 * 1024));
                          setAppSizeMb(mb.toFixed(1));
                          if (!appName.trim()) {
                            const clean = file.name.replace(/\.(apk|xapk|apks|zip)$/i, '').replace(/[_-]+/g, ' ');
                            setAppName(clean);
                          }
                        }
                      }}
                    />
                  </label>
                </div>

                {publishPercent !== null && (
                  <div
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#171C2A]"
                    aria-live="polite"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="truncate text-slate-700 dark:text-slate-200">
                        {publishStage || 'Publishing...'}
                      </span>
                      <span className="shrink-0 font-mono text-violet-700 tabular-nums dark:text-violet-400">
                        {publishPercent}%
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          publishPercent === 100
                            ? 'bg-emerald-500'
                            : 'bg-linear-to-r from-violet-600 to-indigo-500'
                        }`}
                        style={{ width: `${publishPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                {publishError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                    {publishError}
                  </div>
                )}

                {publishSuccess && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {publishSuccess}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={uploadingFile}
                  className="w-full cursor-pointer rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  {uploadingFile
                    ? `Publishing... (${publishPercent ?? 0}%)`
                    : 'Publish Package'}
                </button>
              </form>

              {/* Existing Listings Table */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#131722]">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Catalog Listings
                </h2>
                <div className="mt-4 max-h-[460px] divide-y divide-slate-200 overflow-y-auto dark:divide-slate-800">
                  {listings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <AppIcon
                          iconKey={item.iconKey}
                          iconBg={item.iconBg}
                          iconUrl={item.iconUrl}
                          name={item.name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/app/${item.slug}`}
                            className="truncate text-sm font-semibold text-slate-900 hover:text-violet-700 dark:text-white dark:hover:text-violet-400"
                          >
                            {item.name}
                          </Link>
                          <p className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            {item.type.toUpperCase()} · v{item.version} · {item.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleBumpVersion(item.id, item.version)}
                          title="Bump patch version"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-violet-400 dark:border-slate-700 dark:text-slate-300"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Bump
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteApp(item.id, item.name)}
                              className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.name}`}
                            title="Delete permanently"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleCreateNews}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#131722]"
              >
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Publish News Article
                </h2>
                <input
                  type="text"
                  required
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  placeholder="Article Headline"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
                <input
                  type="text"
                  required
                  value={newsCategory}
                  onChange={(e) => setNewsCategory(e.target.value)}
                  placeholder="Category (e.g. Security & Guides)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
                <textarea
                  required
                  rows={2}
                  value={newsSummary}
                  onChange={(e) => setNewsSummary(e.target.value)}
                  placeholder="Short teaser summary..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
                <textarea
                  rows={4}
                  value={newsBody}
                  onChange={(e) => setNewsBody(e.target.value)}
                  placeholder="Full article paragraphs..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#171C2A] dark:text-white"
                />
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
                >
                  Publish Article
                </button>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#131722]">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Published Articles
                </h2>
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {news.map((art) => (
                    <div key={art.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/news/${art.slug}`}
                          className="truncate text-sm font-semibold text-slate-900 hover:text-violet-700 dark:text-white"
                        >
                          {art.title}
                        </Link>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {art.category} · {art.publishedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteNews(art.id)}
                        aria-label={`Delete ${art.title}`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Saved Apps Section */}
      <div className="mt-10">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Your Saved Apps ({savedListings.length})
        </h2>
        {savedListings.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            No saved apps yet. Visit any app page and click Save to bookmark it here.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {savedListings.map((item) => (
              <AppListingCard key={item.id} item={item} showSize />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
