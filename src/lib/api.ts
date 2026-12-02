import type {
  AuthUser,
  CustomerSummary,
  GiftProject,
  GiftTemplate,
  OrderRecord,
  PromoOffer,
  PublicGiftView,
} from '../types';

// In-memory auth token only (never stored in localStorage/sessionStorage)
let authTokenMemory: string | null = null;

export function setAuthToken(token: string | null) {
  authTokenMemory = token;
}

export function getAuthToken(): string | null {
  return authTokenMemory;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (authTokenMemory && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${authTokenMemory}`);
  }
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      code?: string;
      status?: number;
    };
    err.code = data?.code;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  getTemplates: () => request<{ templates: GiftTemplate[] }>('/api/templates'),

  register: (payload: { name: string; email: string; password: string; phone?: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: AuthUser }>('/api/auth/me'),

  getAdminStatus: () =>
    request<{ envControlled: boolean; claimed: boolean; needsSetup: boolean }>(
      '/api/admin/status'
    ),

  adminSetup: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: { password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadMedia: async (file: File) => {
    const headers: Record<string, string> = {
      'Content-Type': file.type || 'application/octet-stream',
      'X-File-Name': encodeURIComponent(file.name),
    };
    if (authTokenMemory) {
      headers['Authorization'] = `Bearer ${authTokenMemory}`;
    }
    const res = await fetch('/api/upload', {
      method: 'POST',
      headers,
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Upload failed.');
    }
    return data as { id: string; url: string; basePath: string; mimeType: string };
  },

  getMyGifts: () => request<{ gifts: GiftProject[] }>('/api/gifts/mine'),

  createGift: (payload: Record<string, unknown>) =>
    request<{ gift: GiftProject }>('/api/gifts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGift: (id: string, payload: Record<string, unknown>) =>
    request<{ gift: GiftProject }>(`/api/gifts/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteGift: (id: string) =>
    request<{ deleted: boolean }>(`/api/gifts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getPublicGift: (slug: string, unlockToken?: string) =>
    request<{ gift: PublicGiftView }>(`/api/public/gift/${encodeURIComponent(slug)}`, {
      headers: unlockToken ? { 'X-Gift-Unlock': unlockToken } : undefined,
    }),

  unlockPublicGift: (slug: string, pin: string) =>
    request<{ unlockToken: string }>(`/api/public/gift/${encodeURIComponent(slug)}/unlock`, {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),

  respondToGift: (
    slug: string,
    payload: { answer: 'yes' | 'no'; note?: string },
    unlockToken?: string
  ) =>
    request<{ saved: boolean }>(`/api/public/gift/${encodeURIComponent(slug)}/respond`, {
      method: 'POST',
      headers: unlockToken ? { 'X-Gift-Unlock': unlockToken } : undefined,
      body: JSON.stringify(payload),
    }),

  getPaymentConfig: () =>
    request<{ configured: boolean; keyId: string | null }>('/api/payments/config'),

  validatePromo: (payload: { tier: string; promoCode: string }) =>
    request<{
      valid: boolean;
      promoCode?: string;
      description?: string;
      baseAmountInr: number;
      discountInr: number;
      finalAmountInr: number;
    }>('/api/promos/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createOrder: (payload: { giftId: string; tier: string; promoCode?: string }) =>
    request<{
      freeOrder: boolean;
      order?: OrderRecord;
      gift?: GiftProject;
      keyId?: string;
      orderId?: string;
      razorpayOrderId?: string;
      amountPaise?: number;
      currency?: string;
      giftTitle?: string;
    }>('/api/payments/create-order', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyPayment: (payload: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ verified: boolean; order: OrderRecord; gift?: GiftProject }>(
      '/api/payments/verify',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  getMyOrders: () => request<{ orders: OrderRecord[] }>('/api/orders/mine'),

  getAdminOverview: () =>
    request<{
      metrics: {
        totalCustomers: number;
        totalOrders: number;
        paidOrders: number;
        paidRevenueInr: number;
        publishedGifts: number;
        activeTemplates: number;
        totalGiftViews: number;
      };
      customers: CustomerSummary[];
      orders: OrderRecord[];
      templates: GiftTemplate[];
      promos: PromoOffer[];
      gifts: GiftProject[];
    }>('/api/admin/overview'),

  createAdminTemplate: (payload: Record<string, unknown>) =>
    request<{ template: GiftTemplate }>('/api/admin/templates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAdminTemplate: (id: string, payload: Record<string, unknown>) =>
    request<{ template: GiftTemplate }>(`/api/admin/templates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createAdminPromo: (payload: Record<string, unknown>) =>
    request<{ promo: PromoOffer }>('/api/admin/promos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleAdminPromo: (id: string, isActive: boolean) =>
    request<{ promo: PromoOffer }>(`/api/admin/promos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
};

export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
