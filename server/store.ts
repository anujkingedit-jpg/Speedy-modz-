import fs from 'fs';
import path from 'path';
import { ApkListing, AppReview, NewsArticle, SiteSettings } from '../src/types/apknest.ts';
import { SEED_LISTINGS, SEED_NEWS, SEED_REVIEWS } from './seedData.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'member';
  createdAt: string;
}

export interface DownloadLog {
  id: string;
  slug: string;
  appName: string;
  version: string;
  variantLabel: string;
  timestamp: string;
}

export interface ApkNestStoreData {
  listings: ApkListing[];
  news: NewsArticle[];
  reviews: AppReview[];
  users: StoredUser[];
  adminCredentialHash: string | null;
  downloadLogs: DownloadLog[];
  siteSettings: SiteSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'apknest-store.json');

function createInitialData(): ApkNestStoreData {
  return {
    listings: SEED_LISTINGS,
    news: SEED_NEWS,
    reviews: SEED_REVIEWS,
    users: [],
    adminCredentialHash: null,
    downloadLogs: [],
    siteSettings: {
      telegramUrl: process.env.TELEGRAM_URL?.trim() || '',
      telegramImageUrl: '/src/assets/images/telegram_community_banner_1797055098411.jpg',
    },
  };
}

let cachedStore: ApkNestStoreData | null = null;

export function getStore(): ApkNestStoreData {
  if (cachedStore) return cachedStore;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ApkNestStoreData>;
      cachedStore = {
        listings: Array.isArray(parsed.listings) ? parsed.listings : SEED_LISTINGS,
        news: Array.isArray(parsed.news) ? parsed.news : SEED_NEWS,
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : SEED_REVIEWS,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        adminCredentialHash: typeof parsed.adminCredentialHash === 'string' ? parsed.adminCredentialHash : null,
        downloadLogs: Array.isArray(parsed.downloadLogs) ? parsed.downloadLogs : [],
        siteSettings: {
          telegramUrl:
            typeof parsed.siteSettings?.telegramUrl === 'string' && parsed.siteSettings.telegramUrl
              ? parsed.siteSettings.telegramUrl
              : process.env.TELEGRAM_URL?.trim() || '',
          telegramImageUrl:
            typeof parsed.siteSettings?.telegramImageUrl === 'string' && parsed.siteSettings.telegramImageUrl
              ? parsed.siteSettings.telegramImageUrl
              : '/src/assets/images/telegram_community_banner_1797055098411.jpg',
        },
      };
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to read ApkNest store, reinitializing:', err);
  }

  cachedStore = createInitialData();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(data: ApkNestStoreData): void {
  cachedStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist ApkNest store:', err);
  }
}
