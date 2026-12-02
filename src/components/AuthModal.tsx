import React, { useState } from 'react';
import { X } from 'lucide-react';
import { api, setAuthToken } from '../lib/api';
import type { AuthUser } from '../types';

interface AuthModalProps {
  title?: string;
  subtitle?: string;
  onSuccess: (user: AuthUser) => void;
  onClose?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  title = 'Save & Publish Your Surprise',
  subtitle = 'Create a free DilSe account or sign in to save your keepsake, upload photos, and generate your private link.',
  onSuccess,
  onClose,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name, email, password, phone })
          : await api.login({ email, password });
      setAuthToken(res.token);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={
        onClose
          ? 'fixed inset-0 z-50 bg-[#1C1417]/60 backdrop-blur-xs flex items-center justify-center p-4'
          : 'w-full max-w-md mx-auto'
      }
    >
      <div className="bg-white border border-[#E8DAD6] rounded-xl max-w-md w-full p-6 sm:p-8 relative shadow-sm">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in modal"
            className="absolute top-4 right-4 p-2 rounded-lg text-[#6E5A60] hover:bg-[#FAF7F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1417] mb-1.5">
          {title}
        </h2>
        <p className="text-sm text-[#6E5A60] mb-6">{subtitle}</p>

        {/* Segmented Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4ECEA] rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              mode === 'register' ? 'bg-white text-[#1C1417] shadow-xs' : 'text-[#5A484D]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-medium rounded-md cursor-pointer transition-colors ${
              mode === 'login' ? 'bg-white text-[#1C1417] shadow-xs' : 'text-[#5A484D]'
            }`}
          >
            Sign In
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                  Your Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white focus:outline-2 focus:outline-[#9F1239]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                  WhatsApp / Phone (Optional, for receipts)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white focus:outline-2 focus:outline-[#9F1239]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4B3B40] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white focus:outline-2 focus:outline-[#9F1239]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4B3B40] mb-1">
              Password (min. 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white focus:outline-2 focus:outline-[#9F1239]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : mode === 'register'
              ? 'Create Account & Continue'
              : 'Sign In & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
};
