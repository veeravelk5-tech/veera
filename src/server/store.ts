import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { INITIAL_TEMPLATES } from '../data/catalog.ts';
import type {
  GiftProject,
  GiftTemplate,
  OrderRecord,
  PromoOffer,
} from '../types.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  createdAt: string;
}

export interface AdminCredential {
  passwordHash: string;
  claimedByEmail: string;
  claimedAt: string;
}

export interface MediaRecord {
  filename: string;
  ownerId: string;
  mimeType: string;
  createdAt: string;
}

export interface StoreSchema {
  users: StoredUser[];
  adminCredential: AdminCredential | null;
  templates: GiftTemplate[];
  gifts: GiftProject[];
  orders: OrderRecord[];
  promos: PromoOffer[];
  media: MediaRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const DEFAULT_PROMOS: PromoOffer[] = [
  {
    id: 'promo-dilse20',
    code: 'DILSE20',
    description: '20% off Standard & Royal Keepsake plans (up to ₹150)',
    discountPercent: 20,
    maxDiscountInr: 150,
    isActive: true,
    usageCount: 0,
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'promo-firstlove',
    code: 'FIRSTLOVE',
    description: '15% welcome savings on your first personalized gift (up to ₹120)',
    discountPercent: 15,
    maxDiscountInr: 120,
    isActive: true,
    usageCount: 0,
    createdAt: '2026-02-01T10:00:00.000Z',
  },
];

let writeQueue: Promise<unknown> = Promise.resolve();
let cachedStore: StoreSchema | null = null;

async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

function createInitialStore(): StoreSchema {
  return {
    users: [],
    adminCredential: null,
    templates: INITIAL_TEMPLATES,
    gifts: [],
    orders: [],
    promos: DEFAULT_PROMOS,
    media: [],
  };
}

export async function readStore(): Promise<StoreSchema> {
  if (cachedStore) {
    return cachedStore;
  }
  await ensureDirs();
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreSchema>;
    cachedStore = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      adminCredential: parsed.adminCredential ?? null,
      templates:
        Array.isArray(parsed.templates) && parsed.templates.length > 0
          ? parsed.templates
          : INITIAL_TEMPLATES,
      gifts: Array.isArray(parsed.gifts) ? parsed.gifts : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      promos:
        Array.isArray(parsed.promos) && parsed.promos.length > 0
          ? parsed.promos
          : DEFAULT_PROMOS,
      media: Array.isArray(parsed.media) ? parsed.media : [],
    };
    return cachedStore;
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      const initial = createInitialStore();
      await persistStore(initial);
      cachedStore = initial;
      return initial;
    }
    throw err;
  }
}

async function persistStore(data: StoreSchema): Promise<void> {
  await ensureDirs();
  const tmpPath = `${STORE_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpPath, STORE_PATH);
}

export function mutateStore<T>(
  mutator: (draft: StoreSchema) => Promise<T> | T
): Promise<T> {
  const next = writeQueue.then(async () => {
    const current = await readStore();
    const cloned = structuredClone(current);
    const result = await mutator(cloned);
    await persistStore(cloned);
    cachedStore = cloned;
    return result;
  });
  writeQueue = next.catch(() => undefined);
  return next;
}

// Password / PIN hashing via scrypt
export function hashSecret(plainText: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainText, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(plainText: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(plainText, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}
