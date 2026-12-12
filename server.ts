import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  AuthenticatedRequest,
  clearSessionCookie,
  hashPassword,
  requireAdmin,
  requireAuth,
  setSessionCookie,
  signSessionToken,
  verifyEnvPasscode,
  verifyPassword,
} from './server/auth.ts';
import { getStore, saveStore } from './server/store.ts';
import { buildProjectZipBuffer } from './server/zipExport.ts';
import { ApkListing, AppReview, NewsArticle } from './src/types/apknest.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function makeSha256(seed: string): string {
  return crypto.createHash('sha256').update(seed).digest('hex');
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Speedy Modz API' });
  });

  // Auth status (never leaks hashes)
  app.get('/api/auth/status', (_req, res) => {
    const store = getStore();
    const envPasscodeConfigured = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );
    res.json({
      adminClaimed: Boolean(store.adminCredentialHash),
      envPasscodeConfigured,
    });
  });

  // First-run admin password claim (locked once claimed or if ADMIN_PASSCODE is set)
  app.post('/api/auth/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'Admin passcode is configured via environment variables.',
      });
      return;
    }

    const store = getStore();
    if (store.adminCredentialHash) {
      res.status(409).json({
        error: 'Admin account has already been claimed. Please sign in.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const name = typeof req.body?.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 60)
      : 'Speedy Modz Admin';

    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    store.adminCredentialHash = hashPassword(password);
    saveStore(store);

    const user = {
      id: 'admin-root',
      name,
      email: 'admin@apknest.local',
      role: 'admin' as const,
    };
    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.status(201).json({ user, token });
  });

  // Member registration
  app.post('/api/auth/register', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 60) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || !email || !email.includes('@') || password.length < 6) {
      res.status(400).json({
        error: 'Valid name, email, and password (6+ chars) are required.',
      });
      return;
    }

    const store = getStore();
    if (store.users.some((u) => u.email === email) || email === 'admin@apknest.local') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: 'member' as const,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);

    const authUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    };
    const token = signSessionToken(authUser);
    setSessionCookie(res, token);
    res.status(201).json({
      user: authUser,
      token,
    });
  });

  // Unified login (admin or member)
  app.post('/api/auth/login', (req, res) => {
    const identifier = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const mode = req.body?.mode === 'admin' ? 'admin' : 'auto';

    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const store = getStore();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (mode === 'admin' || identifier === 'admin' || identifier === 'admin@apknest.local') {
      if (envPasscode) {
        if (!verifyEnvPasscode(password, envPasscode)) {
          res.status(401).json({ error: 'Invalid admin credentials.' });
          return;
        }
        const adminUser = {
          id: 'admin-root',
          name: 'Speedy Modz Admin',
          email: 'admin@apknest.local',
          role: 'admin' as const,
        };
        const token = signSessionToken(adminUser);
        setSessionCookie(res, token);
        res.json({ user: adminUser, token });
        return;
      }

      if (!store.adminCredentialHash) {
        res.status(403).json({
          error: 'Admin password has not been claimed yet. Complete first-run setup.',
        });
        return;
      }

      if (!verifyPassword(password, store.adminCredentialHash)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }

      const adminUser = {
        id: 'admin-root',
        name: 'Speedy Modz Admin',
        email: 'admin@apknest.local',
        role: 'admin' as const,
      };
      const token = signSessionToken(adminUser);
      setSessionCookie(res, token);
      res.json({ user: adminUser, token });
      return;
    }

    const member = store.users.find((u) => u.email === identifier);
    if (!member || !verifyPassword(password, member.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const authUser = {
      id: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
    };
    const token = signSessionToken(authUser);
    setSessionCookie(res, token);
    res.json({ user: authUser, token });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.json({ user, token });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Public Catalog API
  app.get('/api/catalog', (req, res) => {
    const store = getStore();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    const category = typeof req.query.category === 'string' ? req.query.category : '';

    let listings = store.listings;
    if (type === 'app' || type === 'game') {
      listings = listings.filter((item) => item.type === type);
    }
    if (category && category !== 'All') {
      listings = listings.filter((item) => item.category.toLowerCase() === category.toLowerCase());
    }
    if (q) {
      listings = listings.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.developer.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.shortDescription.toLowerCase().includes(q)
      );
    }

    res.json({
      listings,
      news: store.news,
      totalCount: store.listings.length,
      siteSettings: store.siteSettings,
    });
  });

  // Single App Details API
  app.get('/api/apps/:slug', (req, res) => {
    const store = getStore();
    const slug = sanitizeSlug(req.params.slug);
    const appItem = store.listings.find((item) => item.slug === slug);
    if (!appItem) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const similarApps = store.listings
      .filter((item) => item.slug !== slug && item.category === appItem.category)
      .slice(0, 4);

    const relatedApps = store.listings
      .filter(
        (item) =>
          item.slug !== slug &&
          item.type === appItem.type &&
          !similarApps.some((s) => s.slug === item.slug)
      )
      .slice(0, 4);

    const reviews = store.reviews.filter((r) => r.appSlug === slug);

    res.json({
      app: appItem,
      similarApps,
      relatedApps,
      reviews,
    });
  });

  // Record Download & Return Verified Manifest Data
  app.post('/api/apps/:slug/download', (req, res) => {
    const store = getStore();
    const slug = sanitizeSlug(req.params.slug);
    const appItem = store.listings.find((item) => item.slug === slug);
    if (!appItem) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const variantId = typeof req.body?.variantId === 'string' ? req.body.variantId : '';
    const variant =
      appItem.variants.find((v) => v.id === variantId) ?? appItem.variants[0];

    appItem.downloadsCount += 1;
    store.downloadLogs.unshift({
      id: `dl-${Date.now()}`,
      slug: appItem.slug,
      appName: appItem.name,
      version: appItem.version,
      variantLabel: variant?.label ?? 'Universal APK',
      timestamp: new Date().toISOString(),
    });
    store.downloadLogs = store.downloadLogs.slice(0, 100);
    saveStore(store);

    res.json({
      downloadsCount: appItem.downloadsCount,
      variant,
      app: appItem,
    });
  });

  // Submit Rating & Review
  app.post('/api/apps/:slug/reviews', (req, res) => {
    const store = getStore();
    const slug = sanitizeSlug(req.params.slug);
    const appItem = store.listings.find((item) => item.slug === slug);
    if (!appItem) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }

    const author =
      typeof req.body?.author === 'string' ? req.body.author.trim().slice(0, 60) : '';
    const comment =
      typeof req.body?.comment === 'string' ? req.body.comment.trim().slice(0, 600) : '';
    const ratingNum = Number(req.body?.rating);

    if (!author || !comment || !Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'Valid author, rating (1-5), and comment are required.' });
      return;
    }

    const roundedRating = Math.round(ratingNum);
    const review: AppReview = {
      id: `rev-${Date.now()}`,
      appSlug: slug,
      author,
      rating: roundedRating,
      comment,
      createdAt: new Date().toISOString().slice(0, 10),
      role: 'guest',
    };

    store.reviews.unshift(review);
    const totalWeight = appItem.rating * appItem.ratingCount + roundedRating;
    appItem.ratingCount += 1;
    appItem.rating = Number((totalWeight / appItem.ratingCount).toFixed(1));
    saveStore(store);

    res.status(201).json({
      review,
      rating: appItem.rating,
      ratingCount: appItem.ratingCount,
    });
  });

  // Single News Article API
  app.get('/api/news/:slug', (req, res) => {
    const store = getStore();
    const slug = sanitizeSlug(req.params.slug);
    const article = store.news.find((n) => n.slug === slug);
    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json({ article });
  });

  // Admin APK / XAPK / ZIP Chunked File Upload (up to 2GB, 8MB chunks)
  const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
  const ALLOWED_EXTS = new Set(['.apk', '.xapk', '.apks', '.zip']);
  const MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB

  interface UploadSession {
    id: string;
    tempPath: string;
    originalFileName: string;
    expectedSize: number;
    receivedBytes: number;
    createdAt: number;
    lastActivityAt: number;
  }

  const uploadSessions = new Map<string, UploadSession>();

  const cleanupStaleSessions = () => {
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [id, session] of uploadSessions.entries()) {
      if (session.lastActivityAt < cutoff) {
        uploadSessions.delete(id);
        try {
          if (fs.existsSync(session.tempPath)) fs.unlinkSync(session.tempPath);
        } catch {
          // ignore cleanup failure
        }
      }
    }
  };

  const ensureUploadsDir = () => {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  };

  app.post('/api/admin/upload-init', requireAdmin, (req, res) => {
    cleanupStaleSessions();
    const rawName = typeof req.body?.filename === 'string' ? req.body.filename : '';
    const expectedSize = Number(req.body?.size ?? 0);

    const baseName = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const ext = path.extname(baseName).toLowerCase();

    if (!baseName || !ALLOWED_EXTS.has(ext)) {
      res.status(400).json({
        error: 'Only .apk, .xapk, .apks, and .zip files are allowed.',
      });
      return;
    }

    if (!Number.isFinite(expectedSize) || expectedSize <= 0 || expectedSize > MAX_UPLOAD_BYTES) {
      res.status(400).json({
        error: 'File size must be between 1 byte and 2 GB.',
      });
      return;
    }

    ensureUploadsDir();
    const uploadId = crypto.randomUUID();
    const tempPath = path.resolve(UPLOADS_DIR, `.tmp-${uploadId}${ext}`);
    if (!tempPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(tempPath, Buffer.alloc(0));
    const now = Date.now();
    uploadSessions.set(uploadId, {
      id: uploadId,
      tempPath,
      originalFileName: baseName,
      expectedSize,
      receivedBytes: 0,
      createdAt: now,
      lastActivityAt: now,
    });

    res.status(201).json({ uploadId, originalFileName: baseName });
  });

  app.post(
    '/api/admin/upload-chunk',
    requireAdmin,
    express.raw({ type: 'application/octet-stream', limit: '16mb' }),
    async (req, res) => {
      const uploadId = typeof req.query.uploadId === 'string' ? req.query.uploadId.trim() : '';
      const session = uploadSessions.get(uploadId);

      if (!session) {
        res.status(404).json({ error: 'Upload session not found or expired.' });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty chunk payload.' });
        return;
      }

      if (session.receivedBytes + req.body.length > MAX_UPLOAD_BYTES) {
        uploadSessions.delete(uploadId);
        try {
          if (fs.existsSync(session.tempPath)) fs.unlinkSync(session.tempPath);
        } catch {
          // ignore
        }
        res.status(413).json({ error: 'Uploaded file exceeds 2 GB limit.' });
        return;
      }

      try {
        await fs.promises.appendFile(session.tempPath, req.body);
        session.receivedBytes += req.body.length;
        session.lastActivityAt = Date.now();

        res.json({
          uploadId,
          receivedBytes: session.receivedBytes,
          expectedSize: session.expectedSize,
        });
      } catch (err) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Failed to write file chunk.',
        });
      }
    }
  );

  app.post('/api/admin/upload-complete', requireAdmin, async (req, res) => {
    const uploadId = typeof req.body?.uploadId === 'string' ? req.body.uploadId.trim() : '';
    const session = uploadSessions.get(uploadId);

    if (!session) {
      res.status(404).json({ error: 'Upload session not found or already completed.' });
      return;
    }

    uploadSessions.delete(uploadId);

    if (!fs.existsSync(session.tempPath)) {
      res.status(404).json({ error: 'Uploaded temporary file missing.' });
      return;
    }

    try {
      const stat = fs.statSync(session.tempPath);
      if (stat.size === 0) {
        fs.unlinkSync(session.tempPath);
        res.status(400).json({ error: 'Uploaded file is empty.' });
        return;
      }

      const storedKey = `${Date.now()}-${session.originalFileName}`;
      const resolvedPath = path.resolve(UPLOADS_DIR, storedKey);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        fs.unlinkSync(session.tempPath);
        res.status(400).json({ error: 'Invalid destination path.' });
        return;
      }

      fs.renameSync(session.tempPath, resolvedPath);

      const sha256 = await new Promise<string>((resolve, reject) => {
        const hash = crypto.createHash('sha256');
        const stream = fs.createReadStream(resolvedPath);
        stream.on('data', (chunk) => hash.update(chunk));
        stream.on('end', () => resolve(hash.digest('hex')));
        stream.on('error', reject);
      });

      const sizeMb = Number((stat.size / (1024 * 1024)).toFixed(2));
      const finalSizeMb = Math.max(0.1, sizeMb);
      const sizeLabel =
        finalSizeMb >= 1024
          ? `${(finalSizeMb / 1024).toFixed(2)} GB`
          : `${finalSizeMb.toFixed(1)} MB`;

      res.status(201).json({
        uploadedFileName: storedKey,
        originalFileName: session.originalFileName,
        sizeMb: finalSizeMb,
        sizeLabel,
        sha256,
      });
    } catch (err) {
      try {
        if (fs.existsSync(session.tempPath)) fs.unlinkSync(session.tempPath);
      } catch {
        // ignore
      }
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to finalize uploaded file.',
      });
    }
  });

  // Serve verified uploaded APK/XAPK/ZIP files
  app.get('/api/files/:fileKey', (req, res) => {
    const fileKey = path.basename(req.params.fileKey || '');
    const store = getStore();

    const matchedVariant = store.listings
      .flatMap((l) => l.variants)
      .find((v) => v.uploadedFileName === fileKey);

    if (!matchedVariant) {
      res.status(404).json({ error: 'Requested package file not found.' });
      return;
    }

    const resolvedPath = path.resolve(UPLOADS_DIR, fileKey);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'File no longer available on server.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(resolvedPath, matchedVariant.fileName);
  });

  // Admin App Icon / Screenshot Image Upload (PNG, JPG, WEBP up to 8MB)
  const IMAGES_DIR = path.resolve(process.cwd(), 'data', 'images');
  const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

  const isValidImageMagic = (buf: Buffer): boolean => {
    if (buf.length < 12) return false;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return true;
    }
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return true;
    }
    // WEBP: RIFF....WEBP
    if (
      buf.slice(0, 4).toString('ascii') === 'RIFF' &&
      buf.slice(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true;
    }
    return false;
  };

  const sanitizeSafeImageUrl = (raw: unknown): string | undefined => {
    if (typeof raw !== 'string') return undefined;
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    if (/^\/api\/images\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return undefined;
    }
    return undefined;
  };

  app.post(
    '/api/admin/upload-image',
    requireAdmin,
    express.raw({
      type: ['image/png', 'image/jpeg', 'image/webp', 'application/octet-stream'],
      limit: '8mb',
    }),
    (req, res) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty image payload.' });
        return;
      }

      const rawName =
        typeof req.query.filename === 'string' ? req.query.filename : 'app-icon.png';
      const baseName = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const ext = path.extname(baseName).toLowerCase();

      if (!ALLOWED_IMAGE_EXTS.has(ext) || !isValidImageMagic(req.body)) {
        res.status(400).json({
          error: 'Only valid PNG, JPG, JPEG, or WEBP images (up to 8 MB) are allowed.',
        });
        return;
      }

      if (!fs.existsSync(IMAGES_DIR)) {
        fs.mkdirSync(IMAGES_DIR, { recursive: true });
      }

      const storedKey = `${Date.now()}-${baseName}`;
      const resolvedPath = path.resolve(IMAGES_DIR, storedKey);
      if (!resolvedPath.startsWith(IMAGES_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid image path.' });
        return;
      }

      fs.writeFileSync(resolvedPath, req.body);
      res.status(201).json({
        imageKey: storedKey,
        imageUrl: `/api/images/${encodeURIComponent(storedKey)}`,
      });
    }
  );

  app.get('/api/images/:imageKey', (req, res) => {
    const imageKey = path.basename(req.params.imageKey || '');
    const ext = path.extname(imageKey).toLowerCase();
    if (!imageKey || !ALLOWED_IMAGE_EXTS.has(ext)) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }

    const resolvedPath = path.resolve(IMAGES_DIR, imageKey);
    if (!resolvedPath.startsWith(IMAGES_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Image no longer available.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolvedPath);
  });

  // Admin Protected Routes
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = getStore();
    const totalDownloads = store.listings.reduce((acc, item) => acc + item.downloadsCount, 0);
    res.json({
      appsCount: store.listings.filter((l) => l.type === 'app').length,
      gamesCount: store.listings.filter((l) => l.type === 'game').length,
      newsCount: store.news.length,
      reviewsCount: store.reviews.length,
      usersCount: store.users.length,
      totalDownloads,
      recentDownloads: store.downloadLogs.slice(0, 12),
    });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(400).json({
        error: 'Admin passcode is managed via Settings -> Secrets (ADMIN_PASSCODE).',
      });
      return;
    }

    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    const store = getStore();
    store.adminCredentialHash = hashPassword(newPassword);
    saveStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const rawTelegram =
      typeof req.body?.telegramUrl === 'string' ? req.body.telegramUrl.trim() : '';
    const hasImageOverride = typeof req.body?.telegramImageUrl === 'string';
    const rawImageUrl = hasImageOverride ? req.body.telegramImageUrl.trim() : undefined;

    let normalizedUrl = '';
    if (rawTelegram) {
      let candidate = rawTelegram;
      if (candidate.startsWith('@')) {
        candidate = `https://t.me/${candidate.slice(1)}`;
      } else if (!/^https?:\/\//i.test(candidate)) {
        candidate = `https://${candidate}`;
      }

      try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          res.status(400).json({ error: 'Only https:// or http:// Telegram links are allowed.' });
          return;
        }
        const host = parsed.hostname.toLowerCase();
        const isTelegramHost =
          host === 't.me' ||
          host === 'www.t.me' ||
          host === 'telegram.me' ||
          host === 'www.telegram.me' ||
          host === 'telegram.dog';
        if (!isTelegramHost) {
          res.status(400).json({
            error: 'Please enter a valid Telegram link (e.g. https://t.me/yourchannel or @yourchannel).',
          });
          return;
        }
        normalizedUrl = parsed.toString();
      } catch {
        res.status(400).json({
          error: 'Invalid Telegram link format. Example: https://t.me/yourchannel',
        });
        return;
      }
    }

    const store = getStore();
    let nextTelegramImageUrl = store.siteSettings.telegramImageUrl;
    if (hasImageOverride) {
      if (!rawImageUrl) {
        nextTelegramImageUrl = '/src/assets/images/telegram_community_banner_1797055098411.jpg';
      } else {
        const safeImg = sanitizeSafeImageUrl(rawImageUrl);
        if (!safeImg) {
          res.status(400).json({ error: 'Invalid Telegram image URL.' });
          return;
        }
        nextTelegramImageUrl = safeImg;
      }
    }

    store.siteSettings = {
      ...store.siteSettings,
      telegramUrl: normalizedUrl,
      telegramImageUrl: nextTelegramImageUrl,
    };
    saveStore(store);
    res.json({ siteSettings: store.siteSettings });
  });

  app.post('/api/admin/apps', requireAdmin, (req, res) => {
    const store = getStore();
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    const developer =
      typeof body.developer === 'string' ? body.developer.trim().slice(0, 80) : '';
    const type = body.type === 'game' ? 'game' : 'app';
    const category = typeof body.category === 'string' ? body.category.trim() : 'Tools';
    const version = typeof body.version === 'string' ? body.version.trim().slice(0, 32) : '1.0.0';
    const sizeMb = Math.max(0.1, Number(body.sizeMb) || 42.5);
    const androidReq =
      typeof body.androidReq === 'string' && body.androidReq.trim()
        ? body.androidReq.trim()
        : 'Android 8.0+';
    const shortDescription =
      typeof body.shortDescription === 'string' ? body.shortDescription.trim().slice(0, 240) : '';
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 2000)
        : shortDescription;

    if (!name || !developer || !shortDescription) {
      res.status(400).json({ error: 'Name, developer, and description are required.' });
      return;
    }

    const baseSlug = sanitizeSlug(name);
    const slug = store.listings.some((l) => l.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const uploadedFileName =
      typeof body.uploadedFileName === 'string' && body.uploadedFileName.trim()
        ? path.basename(body.uploadedFileName.trim())
        : undefined;
    const originalFileName =
      typeof body.originalFileName === 'string' && body.originalFileName.trim()
        ? path.basename(body.originalFileName.trim())
        : undefined;
    const finalSizeMb = uploadedFileName && Number(body.uploadedFileSizeMb) > 0
      ? Number(body.uploadedFileSizeMb)
      : sizeMb;
    const finalSizeLabel =
      finalSizeMb >= 1024
        ? `${(finalSizeMb / 1024).toFixed(2)} GB`
        : `${finalSizeMb.toFixed(1)} MB`;
    const today = new Date().toISOString().slice(0, 10);
    const sha =
      typeof body.uploadedSha256 === 'string' && /^[a-f0-9]{64}$/i.test(body.uploadedSha256)
        ? body.uploadedSha256.toLowerCase()
        : makeSha256(`${slug}-${version}-${today}`);

    const customIconUrl = sanitizeSafeImageUrl(body.iconUrl);
    const customScreenshotUrl = sanitizeSafeImageUrl(body.screenshotUrl);

    const newListing: ApkListing = {
      id: `${type}-${Date.now()}`,
      slug,
      type,
      name,
      developer,
      packageName: `com.apknest.${slug.replace(/-/g, '')}`,
      category: category as ApkListing['category'],
      version,
      sizeMb: finalSizeMb,
      sizeLabel: finalSizeLabel,
      rating: 4.8,
      ratingCount: 1,
      downloadsCount: 100,
      androidReq,
      updatedAt: today,
      isEditorsChoice: Boolean(body.isEditorsChoice),
      isTrending: Boolean(body.isTrending),
      isPopular: Boolean(body.isPopular),
      iconKey: type === 'game' ? 'action' : 'tools',
      iconBg: type === 'game' ? 'from-violet-600 to-indigo-700' : 'from-indigo-500 to-blue-600',
      iconUrl: customIconUrl,
      shortDescription,
      description,
      whatsNew: [
        typeof body.whatsNew === 'string' && body.whatsNew.trim()
          ? body.whatsNew.trim()
          : `Initial v${version} verified release on Speedy Modz.`,
      ],
      features: [
        'Clean package signature verified by Speedy Modz',
        `Supports ${androidReq} devices`,
      ],
      modInfo: typeof body.modInfo === 'string' && body.modInfo.trim() ? body.modInfo.trim() : undefined,
      screenshots: [
        {
          id: `sc-${Date.now()}`,
          caption: `${name} Showcase`,
          imageUrl:
            customScreenshotUrl ||
            customIconUrl ||
            (type === 'game'
              ? '/src/assets/images/apknest_screenshot_game_scene_1797002224313.jpg'
              : '/src/assets/images/apknest_hero_mobile_showcase_1797002222560.jpg'),
          accentColor: '#6D28D9',
          layoutVariant: type === 'game' ? 'gameplay' : 'dashboard',
        },
      ],
      previousVersions: [],
      variants: [
        {
          id: `var-${Date.now()}`,
          label: uploadedFileName ? 'Uploaded Package (Direct File)' : 'Universal APK (ARM64-v8a)',
          architecture: 'arm64-v8a',
          sizeLabel: finalSizeLabel,
          fileName: originalFileName || `${slug}-v${version}.apk`,
          sha256: sha,
          badgeText: uploadedFileName ? 'Direct APK' : 'Verified',
          uploadedFileName,
        },
      ],
    };

    store.listings.unshift(newListing);
    saveStore(store);
    res.status(201).json({ app: newListing });
  });

  app.put('/api/admin/apps/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const target = store.listings.find((l) => l.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }

    const body = req.body ?? {};
    if (typeof body.version === 'string' && body.version.trim() && body.version.trim() !== target.version) {
      target.previousVersions.unshift({
        version: target.version,
        sizeLabel: target.sizeLabel,
        updatedAt: target.updatedAt,
        notes: 'Archived prior release',
        sha256: target.variants[0]?.sha256 ?? makeSha256(target.version),
      });
      target.version = body.version.trim();
      target.updatedAt = new Date().toISOString().slice(0, 10);
      if (target.variants[0]) {
        target.variants[0].fileName = `${target.slug}-v${target.version}.apk`;
        target.variants[0].sha256 = makeSha256(`${target.slug}-${target.version}`);
      }
    }
    if (typeof body.name === 'string' && body.name.trim()) target.name = body.name.trim();
    if (typeof body.shortDescription === 'string' && body.shortDescription.trim()) {
      target.shortDescription = body.shortDescription.trim();
    }
    if (typeof body.isEditorsChoice === 'boolean') target.isEditorsChoice = body.isEditorsChoice;
    if (typeof body.isTrending === 'boolean') target.isTrending = body.isTrending;
    if (typeof body.isPopular === 'boolean') target.isPopular = body.isPopular;

    saveStore(store);
    res.json({ app: target });
  });

  app.delete('/api/admin/apps/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.listings.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }
    const [removed] = store.listings.splice(idx, 1);
    saveStore(store);

    // Clean up unreferenced uploaded APK/XAPK/ZIP binaries & app icon image
    for (const variant of removed.variants) {
      if (!variant.uploadedFileName) continue;
      const safeKey = path.basename(variant.uploadedFileName);
      const stillReferenced = store.listings.some((l) =>
        l.variants.some((v) => v.uploadedFileName === safeKey)
      );
      if (!stillReferenced) {
        const resolved = path.resolve(UPLOADS_DIR, safeKey);
        if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
          try {
            fs.unlinkSync(resolved);
          } catch {
            // ignore cleanup error
          }
        }
      }
    }

    if (removed.iconUrl && removed.iconUrl.startsWith('/api/images/')) {
      const imageKey = path.basename(decodeURIComponent(removed.iconUrl.replace('/api/images/', '')));
      const stillUsedByListing = store.listings.some((l) => l.iconUrl === removed.iconUrl);
      const stillUsedByTelegram = store.siteSettings.telegramImageUrl === removed.iconUrl;
      if (!stillUsedByListing && !stillUsedByTelegram) {
        const resolvedImg = path.resolve(IMAGES_DIR, imageKey);
        if (resolvedImg.startsWith(IMAGES_DIR + path.sep) && fs.existsSync(resolvedImg)) {
          try {
            fs.unlinkSync(resolvedImg);
          } catch {
            // ignore cleanup error
          }
        }
      }
    }

    res.json({ deletedId: removed.id });
  });

  app.post('/api/admin/news', requireAdmin, (req, res) => {
    const store = getStore();
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const category =
      typeof body.category === 'string' && body.category.trim()
        ? body.category.trim()
        : 'App News';
    const shortDescription =
      typeof body.shortDescription === 'string' ? body.shortDescription.trim().slice(0, 300) : '';
    const contentText =
      typeof body.content === 'string' && body.content.trim()
        ? body.content.trim()
        : shortDescription;

    if (!title || !shortDescription) {
      res.status(400).json({ error: 'Title and short description are required.' });
      return;
    }

    const article: NewsArticle = {
      id: `news-${Date.now()}`,
      slug: `${sanitizeSlug(title)}-${Date.now().toString().slice(-4)}`,
      title,
      category,
      publishedAt: new Date().toISOString().slice(0, 10),
      readTime: '3 min read',
      author: 'Speedy Modz Editorial',
      thumbnail: '/src/assets/images/apknest_news_android_security_1797002223385.jpg',
      shortDescription,
      content: contentText.split('\n').map((p: string) => p.trim()).filter(Boolean),
    };

    store.news.unshift(article);
    saveStore(store);
    res.status(201).json({ article });
  });

  app.delete('/api/admin/news/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.news.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    const [removed] = store.news.splice(idx, 1);
    saveStore(store);
    res.json({ deletedId: removed.id });
  });

  app.get('/api/admin/export-zip', requireAdmin, (_req, res) => {
    try {
      const zipBuffer = buildProjectZipBuffer(process.cwd());
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="speedy-modz-source.zip"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to build project ZIP archive.',
      });
    }
  });

  // Structured JSON error handler for /api/* routes (including body size/parse errors)
  app.use(
    '/api',
    (
      err: Error & { status?: number; statusCode?: number },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const status = err.statusCode || err.status || 500;
      res.status(status).json({ error: err.message || 'Server error occurred.' });
    }
  );

  // SEO & Search Crawler Endpoints
  const resolveOrigin = (req: express.Request): string => {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && /^https?:\/\//i.test(envUrl)) {
      return envUrl.replace(/\/+$/, '');
    }
    const proto =
      typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : req.protocol || 'https';
    const host =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : req.get('host') || 'localhost:3000';
    return `${proto}://${host}`;
  };

  app.get('/robots.txt', (req, res) => {
    const origin = resolveOrigin(req);
    res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveOrigin(req);
    const store = getStore();
    const staticPaths = ['/', '/apps', '/games', '/news', '/categories'];
    const appPaths = store.listings.map((item) => `/app/${encodeURIComponent(item.slug)}`);
    const newsPaths = store.news.map((item) => `/news/${encodeURIComponent(item.slug)}`);
    const allPaths = [...staticPaths, ...appPaths, ...newsPaths];

    const urlTags = allPaths
      .map(
        (p) => `  <url>\n    <loc>${origin}${p}</loc>\n    <changefreq>daily</changefreq>\n  </url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlTags}\n</urlset>`);
  });

  // Vite dev middleware or Production Static Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Speedy Modz full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
