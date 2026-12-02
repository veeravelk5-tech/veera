import React, { useEffect, useState } from 'react';
import {
  Edit3,
  ExternalLink,
  Heart,
  LogOut,
  Plus,
  QrCode,
  Receipt,
  Trash2,
} from 'lucide-react';
import { api, setAuthToken } from '../lib/api';
import type { AuthUser, GiftProject, OrderRecord } from '../types';
import { AuthModal } from './AuthModal';
import { QrCodeModal } from './QrCodeModal';

interface CustomerDashboardProps {
  user: AuthUser | null;
  onUserAuthenticated: (user: AuthUser) => void;
  onLogout: () => void;
  onCreateNew: () => void;
  onEditGift: (gift: GiftProject) => void;
  onOpenGiftSlug: (slug: string) => void;
}

export const CustomerDashboard: React.FC<CustomerDashboardProps> = ({
  user,
  onUserAuthenticated,
  onLogout,
  onCreateNew,
  onEditGift,
  onOpenGiftSlug,
}) => {
  const [gifts, setGifts] = useState<GiftProject[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [qrGift, setQrGift] = useState<GiftProject | null>(null);

  const loadAccountData = async () => {
    setLoading(true);
    setError('');
    try {
      const [giftsRes, ordersRes] = await Promise.all([
        api.getMyGifts(),
        api.getMyOrders(),
      ]);
      setGifts(giftsRes.gifts);
      setOrders(ordersRes.orders);
    } catch (err: any) {
      setError(err?.message || 'Could not load your gifts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'customer') {
      loadAccountData();
    }
  }, [user]);

  const handleDeleteDraft = async (id: string) => {
    try {
      await api.deleteGift(id);
      setGifts((prev) => prev.filter((g) => g.id !== id));
    } catch (err: any) {
      setError(err?.message || 'Unable to delete draft.');
    }
  };

  if (!user || user.role !== 'customer') {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 relative z-10">
        <AuthModal
          title="Customer Dashboard"
          subtitle="Sign in or create an account to manage your personalized gifts, view recipient responses, and download QR codes & receipts."
          onSuccess={onUserAuthenticated}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-10 relative z-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E8DAD6]">
        <div>
          <p className="text-xs font-medium text-[#9F1239] mb-1">
            Customer Account · {user.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1417]">
            Welcome back, {user.name}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium bg-[#9F1239] text-white rounded-lg hover:bg-[#881337] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Surprise
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthToken(null);
              onLogout();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border border-[#E8DAD6] bg-white rounded-lg text-[#4B3B40] hover:bg-[#FAF7F5] cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Gifts Section */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
            Your Personalized Gifts
          </h2>
          <span className="text-xs text-[#6E5A60] font-mono-tabular">
            {gifts.length} {gifts.length === 1 ? 'Gift' : 'Gifts'}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 rounded-xl border border-[#E8DAD6] bg-white animate-pulse"
              />
            ))}
          </div>
        ) : gifts.length === 0 ? (
          <div className="bg-white border border-[#E8DAD6] rounded-xl p-10 text-center space-y-4">
            <Heart className="w-8 h-8 text-[#9F1239] mx-auto" />
            <h3 className="font-display text-2xl font-semibold text-[#1C1417]">
              No surprises created yet
            </h3>
            <p className="text-sm text-[#6E5A60] max-w-md mx-auto">
              Start crafting a digital love letter, proposal website, or birthday memory album in minutes.
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="px-5 py-2.5 text-xs font-medium bg-[#9F1239] text-white rounded-lg hover:bg-[#881337] cursor-pointer"
            >
              Create Your First Surprise
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {gifts.map((gift) => (
              <article
                key={gift.id}
                className="bg-white border border-[#E8DAD6] rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6E5A60] mb-1.5">
                    <span>
                      {gift.status === 'published' ? 'Published' : 'Draft'} · {gift.tier} plan
                      {gift.hasPin ? ' · PIN Locked' : ''}
                    </span>
                    <span className="font-mono-tabular">{gift.viewCount} views</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1C1417]">
                    For {gift.recipientName} — {gift.occasionTitle}
                  </h3>
                  <p className="text-xs text-[#6E5A60] mt-1 font-mono-tabular truncate">
                    /?gift={gift.shareSlug}
                  </p>

                  {gift.proposal.recipientAnswer && (
                    <div className="mt-3 p-3 rounded-lg bg-[#FAF7F5] border border-[#E8DAD6] text-xs">
                      <p className="font-semibold text-[#9F1239]">
                        Recipient answered: {gift.proposal.recipientAnswer.toUpperCase()}
                      </p>
                      {gift.proposal.recipientNote && (
                        <p className="text-[#4B3B40] mt-1">
                          “{gift.proposal.recipientNote}”
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#F0E6E3] flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditGift(gift)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E8DAD6] rounded-lg hover:bg-[#FAF7F5] cursor-pointer whitespace-nowrap"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>

                  {gift.status === 'published' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setQrGift(gift)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1C1417] text-white rounded-lg hover:bg-[#34262B] cursor-pointer whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Share & QR
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenGiftSlug(gift.shareSlug)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#9F1239] text-white rounded-lg hover:bg-[#881337] cursor-pointer whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Gift
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteDraft(gift.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Draft
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Order Receipts */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#9F1239]" />
          <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
            Order Receipts & Payments
          </h2>
        </div>

        <div className="bg-white border border-[#E8DAD6] rounded-xl overflow-x-auto">
          {orders.length === 0 ? (
            <p className="p-6 text-sm text-[#6E5A60]">
              Receipts appear here once you publish a Free, Standard, or Royal Keepsake gift.
            </p>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E8DAD6] bg-[#FAF7F5] text-xs text-[#6E5A60]">
                <tr>
                  <th className="py-3 px-4 font-medium">Receipt</th>
                  <th className="py-3 px-4 font-medium">Gift</th>
                  <th className="py-3 px-4 font-medium">Package</th>
                  <th className="py-3 px-4 font-medium">Method</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E6E3]">
                {orders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#FAF7F5]/70">
                    <td className="py-3 px-4 font-mono-tabular text-xs">
                      {ord.receiptNumber}
                    </td>
                    <td className="py-3 px-4">{ord.giftTitle}</td>
                    <td className="py-3 px-4 capitalize">{ord.tier}</td>
                    <td className="py-3 px-4 text-xs text-[#6E5A60]">
                      {ord.paymentProvider === 'free'
                        ? 'Free Plan'
                        : `Razorpay (${ord.razorpayPaymentId || 'Pending'})`}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-medium">
                      ₹{ord.finalAmountInr}
                    </td>
                    <td className="py-3 px-4 capitalize">{ord.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {qrGift && (
        <QrCodeModal
          title={qrGift.occasionTitle}
          recipientName={qrGift.recipientName}
          senderName={qrGift.senderName}
          shareSlug={qrGift.shareSlug}
          hasPin={qrGift.hasPin}
          onClose={() => setQrGift(null)}
          onOpenGift={(slug) => {
            setQrGift(null);
            onOpenGiftSlug(slug);
          }}
        />
      )}
    </div>
  );
};
