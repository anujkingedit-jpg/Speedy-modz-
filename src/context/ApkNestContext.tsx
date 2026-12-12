import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApkListing, AuthUser, NewsArticle, SiteSettings } from '../types/apknest';

interface AuthStatus {
  adminClaimed: boolean;
  envPasscodeConfigured: boolean;
}

interface ApkNestContextValue {
  listings: ApkListing[];
  news: NewsArticle[];
  siteSettings: SiteSettings;
  loading: boolean;
  error: string | null;
  refreshCatalog: () => Promise<void>;
  darkMode: boolean;
  toggleDarkMode: () => void;
  bookmarks: string[];
  toggleBookmark: (slug: string) => void;
  authUser: AuthUser | null;
  authToken: string | null;
  authStatus: AuthStatus;
  refreshAuthStatus: () => Promise<void>;
  login: (email: string, password: string, mode?: 'admin' | 'auto') => Promise<AuthUser>;
  register: (name: string, email: string, password: string) => Promise<AuthUser>;
  claimAdmin: (password: string, name?: string) => Promise<AuthUser>;
  logout: () => void;
  authFetch: (url: string, init?: RequestInit) => Promise<Response>;
}

const ApkNestContext = createContext<ApkNestContextValue | null>(null);

export const ApkNestProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [listings, setListings] = useState<ApkListing[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    telegramUrl: '',
    telegramImageUrl: '/src/assets/images/telegram_community_banner_1797055098411.jpg',
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('apknest_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('apknest_bookmarks');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Security: Auth token held strictly in React JS memory (never localStorage)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    adminClaimed: true,
    envPasscodeConfigured: false,
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      try {
        localStorage.setItem('apknest_theme', 'dark');
      } catch {
        // ignore
      }
    } else {
      root.classList.remove('dark');
      try {
        localStorage.setItem('apknest_theme', 'light');
      } catch {
        // ignore
      }
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('apknest_bookmarks', JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/catalog');
      if (!res.ok) throw new Error('Unable to load Speedy Modz catalog');
      const data = await res.json();
      setListings(Array.isArray(data.listings) ? data.listings : []);
      setNews(Array.isArray(data.news) ? data.news : []);
      setSiteSettings({
        telegramUrl:
          typeof data.siteSettings?.telegramUrl === 'string'
            ? data.siteSettings.telegramUrl
            : '',
        telegramImageUrl:
          typeof data.siteSettings?.telegramImageUrl === 'string' && data.siteSettings.telegramImageUrl
            ? data.siteSettings.telegramImageUrl
            : '/src/assets/images/telegram_community_banner_1797055098411.jpg',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as AuthStatus;
        setAuthStatus(data);
      }
    } catch {
      // ignore non-fatal auth status check
    }
  }, []);

  const restoreSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as { user?: AuthUser; token?: string };
        if (data.user && data.token) {
          setAuthUser(data.user);
          setAuthToken(data.token);
        }
      }
    } catch {
      // ignore if not signed in yet
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
    void refreshAuthStatus();
    void restoreSession();
  }, [refreshCatalog, refreshAuthStatus, restoreSession]);

  const toggleDarkMode = () => setDarkMode((prev) => !prev);

  const toggleBookmark = (slug: string) => {
    setBookmarks((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const login = async (
    email: string,
    password: string,
    mode: 'admin' | 'auto' = 'auto'
  ): Promise<AuthUser> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'SpeedyModz',
      },
      body: JSON.stringify({ email, password, mode }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Sign in failed');
    }
    setAuthUser(data.user);
    setAuthToken(data.token);
    return data.user as AuthUser;
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<AuthUser> => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'SpeedyModz',
      },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Registration failed');
    }
    setAuthUser(data.user);
    setAuthToken(data.token);
    return data.user as AuthUser;
  };

  const claimAdmin = async (password: string, name?: string): Promise<AuthUser> => {
    const res = await fetch('/api/auth/admin/claim', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'SpeedyModz',
      },
      body: JSON.stringify({ password, name }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Admin setup failed');
    }
    setAuthUser(data.user);
    setAuthToken(data.token);
    await refreshAuthStatus();
    return data.user as AuthUser;
  };

  const logout = () => {
    setAuthUser(null);
    setAuthToken(null);
    void fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'SpeedyModz' },
    }).catch(() => {
      // ignore
    });
  };

  const authFetch = async (url: string, init: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(init.headers);
    if (authToken) {
      headers.set('Authorization', `Bearer ${authToken}`);
    }
    if (!headers.has('X-Requested-With')) {
      headers.set('X-Requested-With', 'SpeedyModz');
    }
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...init, credentials: 'include', headers });
  };

  return (
    <ApkNestContext.Provider
      value={{
        listings,
        news,
        siteSettings,
        loading,
        error,
        refreshCatalog,
        darkMode,
        toggleDarkMode,
        bookmarks,
        toggleBookmark,
        authUser,
        authToken,
        authStatus,
        refreshAuthStatus,
        login,
        register,
        claimAdmin,
        logout,
        authFetch,
      }}
    >
      {children}
    </ApkNestContext.Provider>
  );
};

export function useApkNest(): ApkNestContextValue {
  const ctx = useContext(ApkNestContext);
  if (!ctx) throw new Error('useApkNest must be used within ApkNestProvider');
  return ctx;
}
