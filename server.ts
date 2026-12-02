import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { PRICING_TIERS } from './src/data/catalog.ts';
import {
  hashSecret,
  mutateStore,
  readStore,
  timingSafeCompareStrings,
  UPLOADS_DIR,
  verifySecret,
} from './src/server/store.ts';
import type {
  GiftCategoryId,
  GiftProject,
  MediaItem,
  OrderRecord,
  PackageTier,
  PublicGiftView,
} from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  sub: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  exp: number;
}

interface UnlockTokenPayload {
  giftId: string;
  slug: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  auth?: TokenPayload;
}

function signToken(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function signMediaAccess(filename: string): string {
  const exp = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
  const payload = `${filename}:${exp}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${exp}.${sig}`;
}

function verifyMediaAccess(filename: string, token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${filename}:${exp}`)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function signMediaUrlIfLocal(url?: string): string | undefined {
  if (!url) return url;
  const match = url.match(/^\/api\/media\/([a-zA-Z0-9._-]+)(\?.*)?$/);
  if (!match) return url;
  const filename = match[1];
  const m = signMediaAccess(filename);
  return `/api/media/${filename}?m=${encodeURIComponent(m)}`;
}

function withSignedGiftMedia(gift: GiftProject): GiftProject {
  return {
    ...gift,
    accessPinHash: undefined,
    customMusicUrl: signMediaUrlIfLocal(gift.customMusicUrl),
    photos: gift.photos.map((p) => ({
      ...p,
      url: signMediaUrlIfLocal(p.url) || p.url,
    })),
    videos: gift.videos.map((v) => ({
      ...v,
      url: signMediaUrlIfLocal(v.url) || v.url,
    })),
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifyToken<TokenPayload>(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
  }
  req.auth = decoded;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Admin sign-in required.' });
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifyToken<TokenPayload>(token);
  if (!decoded || decoded.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required.' });
  }
  req.auth = decoded;
  next();
}

function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function computeTierPricing(tier: PackageTier, promoCodeRaw?: string, promos: any[] = []) {
  const tierInfo = PRICING_TIERS.find((t) => t.id === tier) || PRICING_TIERS[0];
  const baseAmountInr = tierInfo.priceInr;
  let discountInr = 0;
  let appliedPromoCode: string | undefined;
  let promoDescription: string | undefined;

  if (promoCodeRaw && baseAmountInr > 0) {
    const normalized = promoCodeRaw.trim().toUpperCase();
    const promo = promos.find((p) => p.isActive && p.code.toUpperCase() === normalized);
    if (promo) {
      const rawDiscount = Math.round((baseAmountInr * promo.discountPercent) / 100);
      discountInr = Math.min(rawDiscount, promo.maxDiscountInr, baseAmountInr);
      appliedPromoCode = promo.code;
      promoDescription = promo.description;
    }
  }

  const finalAmountInr = Math.max(0, baseAmountInr - discountInr);
  return {
    tierInfo,
    baseAmountInr,
    discountInr,
    finalAmountInr,
    appliedPromoCode,
    promoDescription,
  };
}

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public catalog: active templates & active promos summary
  app.get('/api/templates', async (_req, res) => {
    const store = await readStore();
    res.json({
      templates: store.templates.filter((t) => t.isActive),
    });
  });

  // Customer Auth
  app.post('/api/auth/register', async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const phone = String(req.body?.phone ?? '').trim();

    if (name.length < 2 || !email.includes('@') || password.length < 6) {
      return res.status(400).json({
        error: 'Provide your name, a valid email, and a password of at least 6 characters.',
      });
    }

    try {
      const result = await mutateStore((draft) => {
        const existing = draft.users.find((u) => u.email === email);
        if (existing) {
          return { conflict: true as const };
        }
        const user = {
          id: `usr_${crypto.randomUUID().slice(0, 12)}`,
          name,
          email,
          phone: phone || undefined,
          passwordHash: hashSecret(password),
          createdAt: new Date().toISOString(),
        };
        draft.users.push(user);
        return { conflict: false as const, user };
      });

      if (result.conflict) {
        return res.status(409).json({
          error: 'An account with this email already exists. Please sign in.',
        });
      }

      const token = signToken({
        sub: result.user.id,
        email: result.user.email,
        name: result.user.name,
        role: 'customer',
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      });

      res.status(201).json({
        token,
        user: {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
          role: 'customer',
        },
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'Unable to create account right now.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const store = await readStore();
    const user = store.users.find((u) => u.email === email);
    if (!user || !verifySecret(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: 'customer',
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: 'customer',
      },
    });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (req.auth!.role === 'admin') {
      return res.json({
        user: {
          id: req.auth!.sub,
          name: req.auth!.name,
          email: req.auth!.email,
          role: 'admin',
        },
      });
    }
    const store = await readStore();
    const user = store.users.find((u) => u.id === req.auth!.sub);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: 'customer',
      },
    });
  });

  // Admin Auth & First-Run Bootstrap
  app.get('/api/admin/status', async (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const store = await readStore();
    res.json({
      envControlled: envPasscode.length > 0,
      claimed: Boolean(store.adminCredential),
      needsSetup: envPasscode.length === 0 && !store.adminCredential,
    });
  });

  app.post('/api/admin/setup', async (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      return res.status(403).json({
        error: 'Admin passcode is managed via server environment configuration.',
      });
    }

    const email = String(req.body?.email ?? 'admin@dilse.in').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (password.length < 8) {
      return res.status(400).json({
        error: 'Choose an admin password with at least 8 characters.',
      });
    }

    const result = await mutateStore((draft) => {
      if (draft.adminCredential) {
        return { alreadyClaimed: true as const };
      }
      draft.adminCredential = {
        passwordHash: hashSecret(password),
        claimedByEmail: email || 'admin@dilse.in',
        claimedAt: new Date().toISOString(),
      };
      return { alreadyClaimed: false as const, admin: draft.adminCredential };
    });

    if (result.alreadyClaimed) {
      return res.status(409).json({
        error: 'Admin access has already been claimed. Please sign in with your admin password.',
      });
    }

    const token = signToken({
      sub: 'admin_root',
      email: result.admin.claimedByEmail,
      name: 'Studio Admin',
      role: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      token,
      user: {
        id: 'admin_root',
        name: 'Studio Admin',
        email: result.admin.claimedByEmail,
        role: 'admin',
      },
    });
  });

  app.post('/api/admin/login', async (req, res) => {
    const passcode = String(req.body?.password ?? '');
    if (!passcode) {
      return res.status(400).json({ error: 'Admin password is required.' });
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const store = await readStore();

    let authorized = false;
    let adminEmail = store.adminCredential?.claimedByEmail || 'admin@dilse.in';

    if (envPasscode.length > 0) {
      authorized = timingSafeCompareStrings(passcode, envPasscode);
    } else if (store.adminCredential) {
      authorized = verifySecret(passcode, store.adminCredential.passwordHash);
    } else {
      return res.status(400).json({
        error: 'Admin access has not been configured yet. Complete first-run setup.',
      });
    }

    if (!authorized) {
      return res.status(401).json({ error: 'Incorrect admin password.' });
    }

    const token = signToken({
      sub: 'admin_root',
      email: adminEmail,
      name: 'Studio Admin',
      role: 'admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    res.json({
      token,
      user: {
        id: 'admin_root',
        name: 'Studio Admin',
        email: adminEmail,
        role: 'admin',
      },
    });
  });

  // Protected Binary Media Upload (Images, Video, Audio)
  app.post(
    '/api/upload',
    requireAuth,
    express.raw({
      type: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'video/mp4',
        'video/webm',
        'audio/mpeg',
        'audio/mp3',
        'audio/wav',
        'audio/ogg',
        'audio/mp4',
      ],
      limit: '15mb',
    }),
    async (req: AuthenticatedRequest, res) => {
      const contentType = String(req.headers['content-type'] || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const ext = ALLOWED_MIME_EXT[contentType];
      if (!ext) {
        return res.status(400).json({
          error: 'Unsupported file format. Upload JPG, PNG, WebP, MP4, WebM, MP3, or WAV.',
        });
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Uploaded file is empty.' });
      }

      const filename = `${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(403).json({ error: 'Invalid storage path.' });
      }

      try {
        await fs.mkdir(UPLOADS_DIR, { recursive: true });
        await fs.writeFile(targetPath, req.body);

        await mutateStore((draft) => {
          draft.media.push({
            filename,
            ownerId: req.auth!.sub,
            mimeType: contentType,
            createdAt: new Date().toISOString(),
          });
        });

        const signedUrl = `/api/media/${filename}?m=${encodeURIComponent(
          signMediaAccess(filename)
        )}`;

        res.status(201).json({
          id: filename,
          url: signedUrl,
          basePath: `/api/media/${filename}`,
          mimeType: contentType,
        });
      } catch (err) {
        console.error('Upload write failed:', err);
        res.status(500).json({ error: 'Could not save uploaded file.' });
      }
    }
  );

  // Protected Media Serving
  app.get('/api/media/:filename', async (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    const safeName = path.basename(rawName);
    if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) {
      return res.status(400).json({ error: 'Invalid media identifier.' });
    }

    const resolved = path.resolve(UPLOADS_DIR, safeName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const mediaToken = String(req.query.m || '');
    let authorized = verifyMediaAccess(safeName, mediaToken);

    if (!authorized) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        const decoded = verifyToken<TokenPayload>(authHeader.slice('Bearer '.length));
        if (decoded) {
          const store = await readStore();
          const record = store.media.find((m) => m.filename === safeName);
          if (decoded.role === 'admin' || (record && record.ownerId === decoded.sub)) {
            authorized = true;
          }
        }
      }
    }

    if (!authorized) {
      return res.status(403).json({ error: 'Private media link expired or unauthorized.' });
    }

    const store = await readStore();
    const record = store.media.find((m) => m.filename === safeName);
    if (record?.mimeType) {
      res.setHeader('Content-Type', record.mimeType);
    }
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.sendFile(resolved, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Media file not found.' });
      }
    });
  });

  // Customer Gifts CRUD
  app.get('/api/gifts/mine', requireAuth, async (req: AuthenticatedRequest, res) => {
    const store = await readStore();
    const gifts = store.gifts
      .filter((g) => g.ownerId === req.auth!.sub)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(withSignedGiftMedia);
    res.json({ gifts });
  });

  app.post('/api/gifts', requireAuth, async (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const senderName = String(body.senderName ?? '').trim().slice(0, 60);
    const recipientName = String(body.recipientName ?? '').trim().slice(0, 60);
    if (!senderName || !recipientName) {
      return res.status(400).json({
        error: 'Both sender name and recipient name are required.',
      });
    }

    const tier: PackageTier =
      body.tier === 'standard' || body.tier === 'premium' ? body.tier : 'free';
    const tierSpec = PRICING_TIERS.find((t) => t.id === tier) || PRICING_TIERS[0];

    const photos: MediaItem[] = Array.isArray(body.photos)
      ? body.photos.slice(0, tierSpec.photoLimit).map((p: any) => ({
          id: String(p.id || crypto.randomUUID()),
          type: 'image' as const,
          url: String(p.url || '').split('?')[0],
          caption: p.caption ? String(p.caption).slice(0, 140) : undefined,
          dateLabel: p.dateLabel ? String(p.dateLabel).slice(0, 40) : undefined,
        }))
      : [];

    const videos: MediaItem[] = Array.isArray(body.videos)
      ? body.videos.slice(0, tierSpec.videoLimit).map((v: any) => ({
          id: String(v.id || crypto.randomUUID()),
          type: 'video' as const,
          url: String(v.url || '').split('?')[0],
          caption: v.caption ? String(v.caption).slice(0, 140) : undefined,
        }))
      : [];

    const rawPin = String(body.accessPin ?? '').trim();
    if (rawPin && !/^\d{4,6}$/.test(rawPin)) {
      return res.status(400).json({ error: 'Privacy PIN must be 4 to 6 digits.' });
    }

    const now = new Date().toISOString();
    const baseSlug =
      tier === 'premium' && body.customSlug
        ? sanitizeSlug(String(body.customSlug))
        : sanitizeSlug(`${recipientName}-from-${senderName}`);

    const created = await mutateStore((draft) => {
      let shareSlug = baseSlug || `gift-${crypto.randomBytes(3).toString('hex')}`;
      if (draft.gifts.some((g) => g.shareSlug === shareSlug)) {
        shareSlug = `${shareSlug}-${crypto.randomBytes(2).toString('hex')}`;
      }

      const gift: GiftProject = {
        id: `gift_${crypto.randomUUID().slice(0, 12)}`,
        ownerId: req.auth!.sub,
        ownerEmail: req.auth!.email,
        templateId: String(body.templateId || 'tpl-velvet-love-letter'),
        category: (body.category || 'love-letter') as GiftCategoryId,
        tier,
        status: 'draft',
        shareSlug,
        senderName,
        recipientName,
        occasionTitle: String(body.occasionTitle || 'A Special Surprise For You').slice(0, 100),
        heroHeadline: String(
          body.heroHeadline || `For ${recipientName}, with all my heart`
        ).slice(0, 140),
        loveLetter: String(body.loveLetter || '').slice(0, 5000),
        theme: body.theme || 'crimson-ivory',
        openingAnimation: body.openingAnimation || 'wax-envelope',
        musicTrack: body.musicTrack || 'sitar-serenade',
        customMusicUrl: body.customMusicUrl
          ? String(body.customMusicUrl).split('?')[0]
          : undefined,
        photos,
        videos,
        revealNotes: Array.isArray(body.revealNotes)
          ? body.revealNotes.slice(0, 8).map((r: any) => ({
              id: String(r.id || crypto.randomUUID()),
              prompt: String(r.prompt || 'Tap to reveal').slice(0, 90),
              secretMessage: String(r.secretMessage || '').slice(0, 400),
            }))
          : [],
        proposal: {
          enabled: Boolean(body.proposal?.enabled),
          question: String(body.proposal?.question || 'Will you be mine forever?').slice(0, 160),
          yesLabel: String(body.proposal?.yesLabel || 'Yes, Forever!').slice(0, 40),
          noLabel: String(body.proposal?.noLabel || 'Let me think...').slice(0, 40),
          yesResponseTitle: String(
            body.proposal?.yesResponseTitle || 'You just made me the happiest person alive!'
          ).slice(0, 120),
          yesResponseMessage: String(
            body.proposal?.yesResponseMessage ||
              'Every moment ahead belongs to us. Thank you for saying yes.'
          ).slice(0, 500),
        },
        accessPinHash: rawPin ? hashSecret(rawPin) : undefined,
        hasPin: Boolean(rawPin),
        viewCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      draft.gifts.push(gift);
      return gift;
    });

    res.status(201).json({ gift: withSignedGiftMedia(created) });
  });

  app.put('/api/gifts/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const giftId = String(req.params.id);
    const body = req.body ?? {};
    const rawPin = String(body.accessPin ?? '').trim();
    if (rawPin && !/^\d{4,6}$/.test(rawPin)) {
      return res.status(400).json({ error: 'Privacy PIN must be 4 to 6 digits.' });
    }

    const result = await mutateStore((draft) => {
      const idx = draft.gifts.findIndex((g) => g.id === giftId);
      if (idx === -1) return { status: 404 as const };
      const existing = draft.gifts[idx];
      if (existing.ownerId !== req.auth!.sub && req.auth!.role !== 'admin') {
        return { status: 403 as const };
      }

      const effectiveTier: PackageTier =
        existing.status === 'published'
          ? existing.tier
          : body.tier === 'standard' || body.tier === 'premium' || body.tier === 'free'
          ? body.tier
          : existing.tier;

      const tierSpec = PRICING_TIERS.find((t) => t.id === effectiveTier) || PRICING_TIERS[0];

      let nextSlug = existing.shareSlug;
      if (effectiveTier === 'premium' && body.customSlug) {
        const cleaned = sanitizeSlug(String(body.customSlug));
        if (
          cleaned &&
          cleaned !== existing.shareSlug &&
          !draft.gifts.some((g) => g.shareSlug === cleaned && g.id !== existing.id)
        ) {
          nextSlug = cleaned;
        }
      }

      const updated: GiftProject = {
        ...existing,
        templateId: body.templateId ? String(body.templateId) : existing.templateId,
        category: (body.category || existing.category) as GiftCategoryId,
        tier: effectiveTier,
        shareSlug: nextSlug,
        senderName: String(body.senderName ?? existing.senderName).trim().slice(0, 60),
        recipientName: String(body.recipientName ?? existing.recipientName).trim().slice(0, 60),
        occasionTitle: String(body.occasionTitle ?? existing.occasionTitle).slice(0, 100),
        heroHeadline: String(body.heroHeadline ?? existing.heroHeadline).slice(0, 140),
        loveLetter: String(body.loveLetter ?? existing.loveLetter).slice(0, 5000),
        theme: body.theme || existing.theme,
        openingAnimation: body.openingAnimation || existing.openingAnimation,
        musicTrack: body.musicTrack || existing.musicTrack,
        customMusicUrl:
          body.customMusicUrl !== undefined
            ? body.customMusicUrl
              ? String(body.customMusicUrl).split('?')[0]
              : undefined
            : existing.customMusicUrl,
        photos: Array.isArray(body.photos)
          ? body.photos.slice(0, tierSpec.photoLimit).map((p: any) => ({
              id: String(p.id || crypto.randomUUID()),
              type: 'image' as const,
              url: String(p.url || '').split('?')[0],
              caption: p.caption ? String(p.caption).slice(0, 140) : undefined,
              dateLabel: p.dateLabel ? String(p.dateLabel).slice(0, 40) : undefined,
            }))
          : existing.photos,
        videos: Array.isArray(body.videos)
          ? body.videos.slice(0, tierSpec.videoLimit).map((v: any) => ({
              id: String(v.id || crypto.randomUUID()),
              type: 'video' as const,
              url: String(v.url || '').split('?')[0],
              caption: v.caption ? String(v.caption).slice(0, 140) : undefined,
            }))
          : existing.videos,
        revealNotes: Array.isArray(body.revealNotes)
          ? body.revealNotes.slice(0, 8).map((r: any) => ({
              id: String(r.id || crypto.randomUUID()),
              prompt: String(r.prompt || 'Tap to reveal').slice(0, 90),
              secretMessage: String(r.secretMessage || '').slice(0, 400),
            }))
          : existing.revealNotes,
        proposal: body.proposal
          ? {
              ...existing.proposal,
              enabled: Boolean(body.proposal.enabled),
              question: String(body.proposal.question || existing.proposal.question).slice(0, 160),
              yesLabel: String(body.proposal.yesLabel || existing.proposal.yesLabel).slice(0, 40),
              noLabel: String(body.proposal.noLabel || existing.proposal.noLabel).slice(0, 40),
              yesResponseTitle: String(
                body.proposal.yesResponseTitle || existing.proposal.yesResponseTitle
              ).slice(0, 120),
              yesResponseMessage: String(
                body.proposal.yesResponseMessage || existing.proposal.yesResponseMessage
              ).slice(0, 500),
            }
          : existing.proposal,
        accessPinHash: body.clearPin
          ? undefined
          : rawPin
          ? hashSecret(rawPin)
          : existing.accessPinHash,
        hasPin: body.clearPin ? false : rawPin ? true : existing.hasPin,
        updatedAt: new Date().toISOString(),
      };

      draft.gifts[idx] = updated;
      return { status: 200 as const, gift: updated };
    });

    if (result.status === 404) return res.status(404).json({ error: 'Gift not found.' });
    if (result.status === 403) return res.status(403).json({ error: 'Access denied.' });
    res.json({ gift: withSignedGiftMedia(result.gift) });
  });

  app.delete('/api/gifts/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const giftId = String(req.params.id);
    const result = await mutateStore((draft) => {
      const idx = draft.gifts.findIndex((g) => g.id === giftId);
      if (idx === -1) return { status: 404 as const };
      if (draft.gifts[idx].ownerId !== req.auth!.sub && req.auth!.role !== 'admin') {
        return { status: 403 as const };
      }
      draft.gifts.splice(idx, 1);
      return { status: 200 as const };
    });
    if (result.status === 404) return res.status(404).json({ error: 'Gift not found.' });
    if (result.status === 403) return res.status(403).json({ error: 'Access denied.' });
    res.json({ deleted: true });
  });

  // Public Private-Link Gift Viewing & PIN Unlock
  app.get('/api/public/gift/:slug', async (req, res) => {
    const slug = sanitizeSlug(String(req.params.slug || ''));
    const store = await readStore();
    const found = store.gifts.find((g) => g.shareSlug === slug && g.status === 'published');
    if (!found) {
      return res.status(404).json({ error: 'This surprise link could not be found.' });
    }

    let isUnlocked = !found.hasPin;
    const unlockHeader = String(req.headers['x-gift-unlock'] || '');
    if (found.hasPin && unlockHeader) {
      const decoded = verifyToken<UnlockTokenPayload>(unlockHeader);
      if (decoded && decoded.giftId === found.id && decoded.slug === found.shareSlug) {
        isUnlocked = true;
      }
    }

    if (found.hasPin && !isUnlocked) {
      const lockedView: PublicGiftView = {
        id: found.id,
        templateId: found.templateId,
        category: found.category,
        tier: found.tier,
        shareSlug: found.shareSlug,
        senderName: found.senderName,
        recipientName: found.recipientName,
        occasionTitle: found.occasionTitle,
        heroHeadline: 'Private Romantic Surprise',
        loveLetter: '',
        theme: found.theme,
        openingAnimation: found.openingAnimation,
        musicTrack: 'none',
        photos: [],
        videos: [],
        revealNotes: [],
        proposal: {
          enabled: false,
          question: '',
          yesLabel: '',
          noLabel: '',
          yesResponseTitle: '',
          yesResponseMessage: '',
        },
        hasPin: true,
        locked: true,
        viewCount: found.viewCount,
      };
      return res.json({ gift: lockedView });
    }

    await mutateStore((draft) => {
      const g = draft.gifts.find((item) => item.id === found.id);
      if (g) g.viewCount += 1;
    });

    const signed = withSignedGiftMedia(found);
    const publicView: PublicGiftView = {
      id: signed.id,
      templateId: signed.templateId,
      category: signed.category,
      tier: signed.tier,
      shareSlug: signed.shareSlug,
      senderName: signed.senderName,
      recipientName: signed.recipientName,
      occasionTitle: signed.occasionTitle,
      heroHeadline: signed.heroHeadline,
      loveLetter: signed.loveLetter,
      theme: signed.theme,
      openingAnimation: signed.openingAnimation,
      musicTrack: signed.musicTrack,
      customMusicUrl: signed.customMusicUrl,
      photos: signed.photos,
      videos: signed.videos,
      revealNotes: signed.revealNotes,
      proposal: signed.proposal,
      hasPin: signed.hasPin,
      locked: false,
      viewCount: signed.viewCount + 1,
    };

    res.json({ gift: publicView });
  });

  app.post('/api/public/gift/:slug/unlock', async (req, res) => {
    const slug = sanitizeSlug(String(req.params.slug || ''));
    const pin = String(req.body?.pin ?? '').trim();
    const store = await readStore();
    const found = store.gifts.find((g) => g.shareSlug === slug && g.status === 'published');
    if (!found) {
      return res.status(404).json({ error: 'Surprise link not found.' });
    }
    if (!found.hasPin || !found.accessPinHash) {
      return res.json({ unlockToken: '' });
    }
    if (!verifySecret(pin, found.accessPinHash)) {
      return res.status(401).json({ error: 'Incorrect PIN. Please ask the sender for the code.' });
    }
    const unlockToken = signToken({
      giftId: found.id,
      slug: found.shareSlug,
      exp: Date.now() + 4 * 60 * 60 * 1000,
    });
    res.json({ unlockToken });
  });

  app.post('/api/public/gift/:slug/respond', async (req, res) => {
    const slug = sanitizeSlug(String(req.params.slug || ''));
    const answer = req.body?.answer === 'yes' ? 'yes' : 'no';
    const note = String(req.body?.note ?? '').trim().slice(0, 500);
    const unlockHeader = String(req.headers['x-gift-unlock'] || '');

    const store = await readStore();
    const found = store.gifts.find((g) => g.shareSlug === slug && g.status === 'published');
    if (!found) {
      return res.status(404).json({ error: 'Surprise link not found.' });
    }
    if (found.hasPin) {
      const decoded = verifyToken<UnlockTokenPayload>(unlockHeader);
      if (!decoded || decoded.giftId !== found.id) {
        return res.status(403).json({ error: 'Unlock required before responding.' });
      }
    }

    const updated = await mutateStore((draft) => {
      const g = draft.gifts.find((item) => item.id === found.id);
      if (!g) return null;
      g.proposal = {
        ...g.proposal,
        recipientAnswer: answer,
        recipientNote: note || g.proposal.recipientNote,
        answeredAt: new Date().toISOString(),
      };
      return g;
    });

    res.json({ saved: true, proposal: updated?.proposal });
  });

  // Promo & Razorpay Payment Integration
  app.get('/api/payments/config', (_req, res) => {
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    res.json({
      configured: Boolean(keyId && keySecret),
      keyId: keyId && keySecret ? keyId : null,
    });
  });

  app.post('/api/promos/validate', requireAuth, async (req, res) => {
    const tier: PackageTier =
      req.body?.tier === 'standard' || req.body?.tier === 'premium' ? req.body.tier : 'free';
    const code = String(req.body?.promoCode ?? '').trim();
    const store = await readStore();
    const calc = computeTierPricing(tier, code, store.promos);

    if (code && !calc.appliedPromoCode) {
      return res.status(404).json({
        valid: false,
        error: 'Promo code is invalid or expired.',
      });
    }

    res.json({
      valid: Boolean(calc.appliedPromoCode),
      promoCode: calc.appliedPromoCode,
      description: calc.promoDescription,
      baseAmountInr: calc.baseAmountInr,
      discountInr: calc.discountInr,
      finalAmountInr: calc.finalAmountInr,
    });
  });

  app.post('/api/payments/create-order', requireAuth, async (req: AuthenticatedRequest, res) => {
    const giftId = String(req.body?.giftId ?? '');
    const tier: PackageTier =
      req.body?.tier === 'standard' || req.body?.tier === 'premium' ? req.body.tier : 'free';
    const promoCode = String(req.body?.promoCode ?? '').trim();

    const store = await readStore();
    const gift = store.gifts.find((g) => g.id === giftId);
    if (!gift) {
      return res.status(404).json({ error: 'Gift draft not found.' });
    }
    if (gift.ownerId !== req.auth!.sub) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const pricing = computeTierPricing(tier, promoCode, store.promos);

    // Free plan or 100%-discounted order completes directly on server
    if (pricing.finalAmountInr === 0) {
      const now = new Date().toISOString();
      const receiptNumber = `DLS-FREE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      const completed = await mutateStore((draft) => {
        const targetGift = draft.gifts.find((g) => g.id === giftId);
        if (!targetGift) return null;
        targetGift.status = 'published';
        targetGift.tier = tier;
        targetGift.updatedAt = now;

        const order: OrderRecord = {
          id: `ord_${crypto.randomUUID().slice(0, 12)}`,
          receiptNumber,
          userId: req.auth!.sub,
          userEmail: req.auth!.email,
          giftId: targetGift.id,
          giftTitle: `${targetGift.recipientName} — ${targetGift.occasionTitle}`,
          tier,
          baseAmountInr: pricing.baseAmountInr,
          discountInr: pricing.discountInr,
          finalAmountInr: 0,
          promoCode: pricing.appliedPromoCode,
          paymentProvider: 'free',
          status: 'paid',
          createdAt: now,
          paidAt: now,
        };
        targetGift.orderId = order.id;
        draft.orders.push(order);

        if (pricing.appliedPromoCode) {
          const p = draft.promos.find((item) => item.code === pricing.appliedPromoCode);
          if (p) p.usageCount += 1;
        }
        return { order, gift: targetGift };
      });

      if (!completed) return res.status(404).json({ error: 'Gift not found.' });
      return res.json({
        freeOrder: true,
        order: completed.order,
        gift: withSignedGiftMedia(completed.gift),
      });
    }

    // Paid order requires real Razorpay credentials
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keyId || !keySecret) {
      return res.status(503).json({
        code: 'RAZORPAY_NOT_CONFIGURED',
        error:
          'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server yet. Add them in Settings -> Secrets to accept live/test ₹ payments, or choose the Free Keepsake plan to publish immediately.',
      });
    }

    const receiptNumber = `DLS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    try {
      const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: pricing.finalAmountInr * 100,
          currency: 'INR',
          receipt: receiptNumber,
          notes: {
            giftId: gift.id,
            tier,
            customerEmail: req.auth!.email,
          },
        }),
      });

      const rzpJson = (await rzpResponse.json()) as any;
      if (!rzpResponse.ok || !rzpJson?.id) {
        console.error('Razorpay order creation failed:', rzpJson);
        return res.status(502).json({
          error:
            rzpJson?.error?.description ||
            'Could not initiate Razorpay order. Verify your Razorpay API keys.',
        });
      }

      const pendingOrder = await mutateStore((draft) => {
        const order: OrderRecord = {
          id: `ord_${crypto.randomUUID().slice(0, 12)}`,
          receiptNumber,
          userId: req.auth!.sub,
          userEmail: req.auth!.email,
          giftId: gift.id,
          giftTitle: `${gift.recipientName} — ${gift.occasionTitle}`,
          tier,
          baseAmountInr: pricing.baseAmountInr,
          discountInr: pricing.discountInr,
          finalAmountInr: pricing.finalAmountInr,
          promoCode: pricing.appliedPromoCode,
          paymentProvider: 'razorpay',
          razorpayOrderId: rzpJson.id,
          status: 'pending',
          createdAt: new Date().toISOString(),
        };
        draft.orders.push(order);
        return order;
      });

      res.json({
        freeOrder: false,
        keyId,
        orderId: pendingOrder.id,
        razorpayOrderId: rzpJson.id,
        amountPaise: pricing.finalAmountInr * 100,
        currency: 'INR',
        giftTitle: pendingOrder.giftTitle,
      });
    } catch (err) {
      console.error('Razorpay request error:', err);
      res.status(502).json({ error: 'Unable to reach Razorpay gateway.' });
    }
  });

  app.post('/api/payments/verify', requireAuth, async (req: AuthenticatedRequest, res) => {
    const orderId = String(req.body?.orderId ?? '');
    const razorpayOrderId = String(req.body?.razorpay_order_id ?? '');
    const razorpayPaymentId = String(req.body?.razorpay_payment_id ?? '');
    const razorpaySignature = String(req.body?.razorpay_signature ?? '');

    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keySecret) {
      return res.status(503).json({ error: 'Razorpay verification secret missing on server.' });
    }

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: 'Incomplete payment verification payload.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpaySignature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    const result = await mutateStore((draft) => {
      const order = draft.orders.find((o) => o.id === orderId);
      if (!order) return { status: 404 as const };
      if (order.userId !== req.auth!.sub) return { status: 403 as const };
      if (order.razorpayOrderId !== razorpayOrderId) return { status: 400 as const };

      const now = new Date().toISOString();
      order.status = 'paid';
      order.razorpayPaymentId = razorpayPaymentId;
      order.paidAt = now;

      const gift = draft.gifts.find((g) => g.id === order.giftId);
      if (gift) {
        gift.status = 'published';
        gift.tier = order.tier;
        gift.orderId = order.id;
        gift.updatedAt = now;
      }

      if (order.promoCode) {
        const p = draft.promos.find((item) => item.code === order.promoCode);
        if (p) p.usageCount += 1;
      }

      return { status: 200 as const, order, gift };
    });

    if (result.status === 404) return res.status(404).json({ error: 'Order not found.' });
    if (result.status === 403) return res.status(403).json({ error: 'Access denied.' });
    if (result.status === 400) return res.status(400).json({ error: 'Order ID mismatch.' });

    res.json({
      verified: true,
      order: result.order,
      gift: result.gift ? withSignedGiftMedia(result.gift) : undefined,
    });
  });

  app.get('/api/orders/mine', requireAuth, async (req: AuthenticatedRequest, res) => {
    const store = await readStore();
    const orders = store.orders
      .filter((o) => o.userId === req.auth!.sub)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ orders });
  });

  // Admin Dashboard Endpoints
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    const store = await readStore();
    const paidOrders = store.orders.filter((o) => o.status === 'paid');
    const paidRevenueInr = paidOrders.reduce((sum, o) => sum + o.finalAmountInr, 0);
    const totalGiftViews = store.gifts.reduce((sum, g) => sum + g.viewCount, 0);

    const customers = store.users.map((u) => {
      const userGifts = store.gifts.filter((g) => g.ownerId === u.id);
      const userSpent = paidOrders
        .filter((o) => o.userId === u.id)
        .reduce((s, o) => s + o.finalAmountInr, 0);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        createdAt: u.createdAt,
        giftCount: userGifts.length,
        totalSpentInr: userSpent,
      };
    });

    res.json({
      metrics: {
        totalCustomers: store.users.length,
        totalOrders: store.orders.length,
        paidOrders: paidOrders.length,
        paidRevenueInr,
        publishedGifts: store.gifts.filter((g) => g.status === 'published').length,
        activeTemplates: store.templates.filter((t) => t.isActive).length,
        totalGiftViews,
      },
      customers,
      orders: [...store.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      templates: store.templates,
      promos: store.promos,
      gifts: store.gifts
        .slice()
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(withSignedGiftMedia),
    });
  });

  app.post('/api/admin/templates', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const title = String(body.title ?? '').trim().slice(0, 80);
    const tagline = String(body.tagline ?? '').trim().slice(0, 140);
    if (!title || !tagline) {
      return res.status(400).json({ error: 'Template title and tagline are required.' });
    }

    const template = await mutateStore((draft) => {
      const item = {
        id: `tpl-${crypto.randomBytes(4).toString('hex')}`,
        slug: sanitizeSlug(title) || `tpl-${crypto.randomBytes(3).toString('hex')}`,
        title,
        category: (body.category || 'love-letter') as GiftCategoryId,
        tagline,
        description: String(body.description || tagline).slice(0, 400),
        imageUrl: body.imageUrl ? String(body.imageUrl) : undefined,
        defaultTheme: body.defaultTheme || 'crimson-ivory',
        defaultAnimation: body.defaultAnimation || 'wax-envelope',
        recommendedTier: (body.recommendedTier || 'standard') as PackageTier,
        accentLabel: String(body.accentLabel || 'Custom Design').slice(0, 40),
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      draft.templates.unshift(item);
      return item;
    });

    res.status(201).json({ template });
  });

  app.put('/api/admin/templates/:id', requireAdmin, async (req, res) => {
    const tplId = String(req.params.id);
    const body = req.body ?? {};
    const updated = await mutateStore((draft) => {
      const idx = draft.templates.findIndex((t) => t.id === tplId);
      if (idx === -1) return null;
      draft.templates[idx] = {
        ...draft.templates[idx],
        title: body.title ? String(body.title).slice(0, 80) : draft.templates[idx].title,
        tagline: body.tagline ? String(body.tagline).slice(0, 140) : draft.templates[idx].tagline,
        description: body.description
          ? String(body.description).slice(0, 400)
          : draft.templates[idx].description,
        category: (body.category || draft.templates[idx].category) as GiftCategoryId,
        defaultTheme: body.defaultTheme || draft.templates[idx].defaultTheme,
        defaultAnimation: body.defaultAnimation || draft.templates[idx].defaultAnimation,
        recommendedTier: (body.recommendedTier || draft.templates[idx].recommendedTier) as PackageTier,
        isActive:
          typeof body.isActive === 'boolean' ? body.isActive : draft.templates[idx].isActive,
      };
      return draft.templates[idx];
    });
    if (!updated) return res.status(404).json({ error: 'Template not found.' });
    res.json({ template: updated });
  });

  app.post('/api/admin/promos', requireAdmin, async (req, res) => {
    const code = String(req.body?.code ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const description = String(req.body?.description ?? '').trim().slice(0, 140);
    const discountPercent = Math.min(100, Math.max(1, Number(req.body?.discountPercent || 10)));
    const maxDiscountInr = Math.min(2000, Math.max(10, Number(req.body?.maxDiscountInr || 150)));

    if (code.length < 3) {
      return res.status(400).json({ error: 'Promo code must be at least 3 alphanumeric characters.' });
    }

    const result = await mutateStore((draft) => {
      if (draft.promos.some((p) => p.code === code)) {
        return { conflict: true as const };
      }
      const promo = {
        id: `promo-${crypto.randomBytes(4).toString('hex')}`,
        code,
        description: description || `${discountPercent}% off up to ₹${maxDiscountInr}`,
        discountPercent,
        maxDiscountInr,
        isActive: true,
        usageCount: 0,
        createdAt: new Date().toISOString(),
      };
      draft.promos.unshift(promo);
      return { conflict: false as const, promo };
    });

    if (result.conflict) {
      return res.status(409).json({ error: 'Promo code already exists.' });
    }
    res.status(201).json({ promo: result.promo });
  });

  app.patch('/api/admin/promos/:id', requireAdmin, async (req, res) => {
    const promoId = String(req.params.id);
    const updated = await mutateStore((draft) => {
      const p = draft.promos.find((item) => item.id === promoId);
      if (!p) return null;
      if (typeof req.body?.isActive === 'boolean') {
        p.isActive = req.body.isActive;
      }
      return p;
    });
    if (!updated) return res.status(404).json({ error: 'Promo not found.' });
    res.json({ promo: updated });
  });

  // Vite dev middleware or production static build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DilSe server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
