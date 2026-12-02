import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AuthUser } from '../types';

export type AppRoute = 'home' | 'studio' | 'dashboard' | 'admin' | 'sample' | 'gift';

interface NavbarProps {
  currentRoute: AppRoute;
  user: AuthUser | null;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, user, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: AppRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9F1239] hover:underline underline-offset-4 ${
      active ? 'text-[#9F1239] underline' : 'text-[#4B3B40]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F5]/95 backdrop-blur-sm border-b border-[#E8DAD6]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean brand wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-2xl font-semibold tracking-tight text-[#1C1417] whitespace-nowrap shrink-0 cursor-pointer"
        >
          DilSe
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          <button
            type="button"
            onClick={() => handleLink('home', 'explore-gifts')}
            className={navLinkClass(false)}
          >
            Explore Gifts
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'pricing')}
            className={navLinkClass(false)}
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('sample')}
            className={navLinkClass(currentRoute === 'sample')}
          >
            Sample Gift
          </button>
          <button
            type="button"
            onClick={() => handleLink('dashboard')}
            className={navLinkClass(currentRoute === 'dashboard')}
          >
            {user && user.role === 'customer' ? 'My Gifts' : 'Customer Login'}
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className={navLinkClass(currentRoute === 'admin')}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('studio')}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#9F1239] rounded-lg hover:bg-[#881337] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
          >
            Create Surprise
          </button>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg border border-[#E8DAD6] text-[#1C1417] hover:bg-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8DAD6] bg-[#FAF7F5] px-4 py-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => handleLink('home', 'explore-gifts')}
            className="text-left py-2 text-sm font-medium text-[#1C1417] cursor-pointer"
          >
            Explore Gifts
          </button>
          <button
            type="button"
            onClick={() => handleLink('home', 'pricing')}
            className="text-left py-2 text-sm font-medium text-[#1C1417] cursor-pointer"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleLink('sample')}
            className="text-left py-2 text-sm font-medium text-[#1C1417] cursor-pointer"
          >
            Sample Gift
          </button>
          <button
            type="button"
            onClick={() => handleLink('dashboard')}
            className="text-left py-2 text-sm font-medium text-[#1C1417] cursor-pointer"
          >
            {user && user.role === 'customer' ? 'My Gifts' : 'Customer Login'}
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className="text-left py-2 text-sm font-medium text-[#1C1417] cursor-pointer"
          >
            Admin
          </button>
        </div>
      )}
    </header>
  );
};
