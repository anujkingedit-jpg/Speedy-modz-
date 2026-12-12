export type ListingType = 'app' | 'game';

export const APP_CATEGORIES = [
  'Tools',
  'Social',
  'Photography',
  'Video Players',
  'Entertainment',
  'Personalization',
  'Productivity',
  'Education',
  'Music',
] as const;

export const GAME_CATEGORIES = [
  'Action',
  'Adventure',
  'Racing',
  'Simulation',
  'Sports',
  'Strategy',
  'Puzzle',
  'RPG',
  'Casual',
] as const;

export type AppCategory = (typeof APP_CATEGORIES)[number];
export type GameCategory = (typeof GAME_CATEGORIES)[number];
export type AnyCategory = AppCategory | GameCategory;

export interface PreviousVersion {
  version: string;
  sizeLabel: string;
  updatedAt: string;
  notes: string;
  sha256: string;
}

export interface ApkVariant {
  id: string;
  label: string;
  architecture: string;
  sizeLabel: string;
  fileName: string;
  sha256: string;
  badgeText: string;
  uploadedFileName?: string;
}

export interface ScreenshotItem {
  id: string;
  caption: string;
  imageUrl?: string;
  accentColor: string;
  layoutVariant: 'feed' | 'player' | 'editor' | 'gameplay' | 'dashboard';
}

export interface ApkListing {
  id: string;
  slug: string;
  type: ListingType;
  name: string;
  developer: string;
  packageName: string;
  category: AnyCategory;
  version: string;
  sizeMb: number;
  sizeLabel: string;
  rating: number;
  ratingCount: number;
  downloadsCount: number;
  androidReq: string;
  updatedAt: string;
  isEditorsChoice: boolean;
  isTrending: boolean;
  isPopular: boolean;
  trendingRank?: number;
  iconKey: string;
  iconBg: string;
  iconUrl?: string;
  shortDescription: string;
  description: string;
  whatsNew: string[];
  features: string[];
  screenshots: ScreenshotItem[];
  previousVersions: PreviousVersion[];
  variants: ApkVariant[];
  modInfo?: string;
}

export interface NewsArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  publishedAt: string;
  readTime: string;
  author: string;
  thumbnail: string;
  shortDescription: string;
  content: string[];
}

export interface AppReview {
  id: string;
  appSlug: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  role?: 'admin' | 'member' | 'guest';
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'member';
}

export interface SiteSettings {
  telegramUrl: string;
  telegramImageUrl?: string;
}
