import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Heart, Lock, QrCode, Sparkles } from 'lucide-react';
import { GIFT_CATEGORIES, PRICING_TIERS } from '../data/catalog';
import type { GiftCategoryId, GiftTemplate, PackageTier } from '../types';

interface HomePageProps {
  templates: GiftTemplate[];
  onStartCreate: (template?: GiftTemplate, tier?: PackageTier) => void;
  onOpenSample: () => void;
}

const TIER_PRICE_LABEL: Record<PackageTier, string> = {
  free: 'Free · ₹0',
  standard: 'Standard · ₹299',
  premium: 'Royal · ₹699',
};

export const HomePage: React.FC<HomePageProps> = ({
  templates,
  onStartCreate,
  onOpenSample,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | GiftCategoryId>('all');

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === 'all') return templates;
    return templates.filter((t) => t.category === selectedCategory);
  }, [templates, selectedCategory]);

  return (
    <main className="relative z-10">
      {/* 1. Hero Section */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-4">
            <p className="text-xs sm:text-sm font-medium text-[#9F1239] mb-4">
              Bespoke Digital Gifting Across India
            </p>
            <h1
              className="font-display font-semibold text-[#1C1417] leading-[1.06] tracking-tight mb-5 text-balance max-w-xl"
              style={{ fontSize: 'clamp(2.35rem, 4.2vw, 3.75rem)' }}
            >
              Turn your love story into a private digital surprise.
            </h1>
            <p className="text-base sm:text-lg text-[#5A484D] leading-relaxed max-w-xl mb-8">
              Craft personalized proposal websites, birthday memory timelines, and wax-sealed love letters with your photos, videos, and music. Share instantly via a PIN-protected link or printed QR code.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onStartCreate()}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-white bg-[#9F1239] rounded-lg hover:bg-[#881337] transition-colors cursor-pointer whitespace-nowrap"
              >
                Create Your Surprise
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#explore-gifts"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-[#1C1417] bg-white border border-[#E8DAD6] rounded-lg hover:bg-[#F4ECEA] transition-colors whitespace-nowrap"
              >
                Explore Gifts
              </a>
              <button
                type="button"
                onClick={onOpenSample}
                className="px-3 py-3 text-sm font-medium text-[#9F1239] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                View Live Sample
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-72 sm:h-96 lg:h-full min-h-[380px] rounded-xl overflow-hidden border border-[#E8DAD6] bg-[#EAE0DC] relative">
              <img
                src="/src/assets/images/hero_romantic_keepsake_1796219154540.jpg"
                alt="Handmade cotton paper love letter with crimson wax seal and fresh damask roses"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                <p className="text-xs text-white/85 mb-0.5">
                  Wax-Sealed Keepsakes · Interactive Proposals · Memory Timelines
                </p>
                <p className="font-display text-xl font-medium">
                  Designed for quiet moments and unforgettable celebrations
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column Summary Strip below Hero Split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-8 border-t border-[#E8DAD6]">
          <div>
            <p className="font-display text-2xl font-semibold text-[#1C1417] tabular-nums">
              8 Occasions
            </p>
            <p className="text-xs sm:text-sm text-[#6E5A60] mt-0.5">
              Proposals, Birthdays, Anniversaries & Letters
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold text-[#1C1417] tabular-nums">
              ₹0 to ₹699
            </p>
            <p className="text-xs sm:text-sm text-[#6E5A60] mt-0.5">
              Transparent INR pricing via Razorpay & UPI
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold text-[#1C1417]">
              Private PIN & QR
            </p>
            <p className="text-xs sm:text-sm text-[#6E5A60] mt-0.5">
              Protected photos, videos & scannable keepsake QR
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold text-[#1C1417]">
              Live Preview
            </p>
            <p className="text-xs sm:text-sm text-[#6E5A60] mt-0.5">
              Experience every animation before you publish
            </p>
          </div>
        </div>
      </section>

      {/* 2. Explore Gifts & Category Filter */}
      <section
        id="explore-gifts"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-[#E8DAD6]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#9F1239] mb-2">
              Curated Gift Collection
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1417] text-balance">
              Choose an experience crafted for your occasion
            </h2>
          </div>
          <p className="text-sm text-[#6E5A60] max-w-sm">
            Every template includes custom names, personal photos, secret reveal notes, and background melodies.
          </p>
        </div>

        {/* Category Segmented Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F4ECEA] rounded-lg mb-9">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-white text-[#1C1417] shadow-xs'
                : 'text-[#5A484D] hover:text-[#1C1417]'
            }`}
          >
            All Occasions
          </button>
          {GIFT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-white text-[#1C1417] shadow-xs'
                  : 'text-[#5A484D] hover:text-[#1C1417]'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>

        {/* 3-Column Uniform Template Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="bg-white border border-[#E8DAD6] rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] bg-[#F4ECEA] overflow-hidden relative">
                {tpl.imageUrl ? (
                  <img
                    src={tpl.imageUrl}
                    alt={tpl.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-7 flex flex-col justify-between bg-gradient-to-br from-[#FBF6F3] to-[#EFE2DE] text-[#1C1417]">
                    <div className="flex items-center justify-between text-xs text-[#9F1239]">
                      <span>{tpl.accentLabel}</span>
                      <Heart className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-display text-2xl font-semibold leading-snug mb-1">
                        {tpl.title}
                      </p>
                      <p className="text-xs text-[#6E5A60] line-clamp-2">
                        {tpl.tagline}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#6E5A60] mb-1.5">
                    <span>{tpl.accentLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-[#9F1239]">
                      {TIER_PRICE_LABEL[tpl.recommendedTier]}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1C1417] mb-1.5">
                    {tpl.title}
                  </h3>
                  <p className="text-sm text-[#5A484D] leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0E6E3] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onStartCreate(tpl)}
                    className="flex-1 py-2.5 px-4 text-xs font-medium text-white bg-[#9F1239] rounded-lg hover:bg-[#881337] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Personalize This
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSample}
                    className="py-2.5 px-3.5 text-xs font-medium text-[#1C1417] border border-[#E8DAD6] rounded-lg hover:bg-[#FAF7F5] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Preview
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. How It Works (Editorial Numbering) */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-[#E8DAD6]">
        <div className="max-w-xl mb-10">
          <p className="text-xs font-medium text-[#9F1239] mb-2">
            Crafted in Minutes
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1417] text-balance">
            How your surprise comes to life
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="bg-white border border-[#E8DAD6] rounded-xl p-6 sm:p-7">
            <div className="flex items-center justify-between mb-4">
              <span className="font-display text-2xl font-semibold text-[#9F1239]">01.</span>
              <Sparkles className="w-4 h-4 text-[#6E5A60]" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1C1417] mb-2">
              Personalize Every Detail
            </h3>
            <p className="text-sm text-[#5A484D] leading-relaxed">
              Add your names, write your letter, upload favourite photos and video clips, choose an opening animation, and set a romantic background melody.
            </p>
          </div>

          <div className="bg-white border border-[#E8DAD6] rounded-xl p-6 sm:p-7">
            <div className="flex items-center justify-between mb-4">
              <span className="font-display text-2xl font-semibold text-[#9F1239]">02.</span>
              <Lock className="w-4 h-4 text-[#6E5A60]" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1C1417] mb-2">
              Live Preview & PIN Privacy
            </h3>
            <p className="text-sm text-[#5A484D] leading-relaxed">
              Test the complete opening experience on desktop and mobile before publishing. Optionally lock your photos and messages behind a 4-digit secret PIN.
            </p>
          </div>

          <div className="bg-white border border-[#E8DAD6] rounded-xl p-6 sm:p-7">
            <div className="flex items-center justify-between mb-4">
              <span className="font-display text-2xl font-semibold text-[#9F1239]">03.</span>
              <QrCode className="w-4 h-4 text-[#6E5A60]" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1C1417] mb-2">
              Share Private Link or QR
            </h3>
            <p className="text-sm text-[#5A484D] leading-relaxed">
              Send your private link over WhatsApp or print the high-resolution QR code inside a flower bouquet, greeting card, or birthday cake box.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Transparent Indian Rupee Pricing */}
      <section
        id="pricing"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 sm:py-16 border-t border-[#E8DAD6]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#9F1239] mb-2">
              Transparent Indian Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1417] text-balance">
              Simple one-time packages in ₹ INR
            </h2>
          </div>
          <p className="text-sm text-[#6E5A60]">
            Apply code <span className="font-mono-tabular font-medium text-[#9F1239]">DILSE20</span> at checkout for 20% off paid keepsakes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
          {PRICING_TIERS.map((tier) => {
            const isFeatured = tier.id === 'standard';
            return (
              <div
                key={tier.id}
                className={`rounded-xl p-7 flex flex-col justify-between border ${
                  isFeatured
                    ? 'bg-[#1C1417] text-white border-[#1C1417]'
                    : 'bg-white text-[#1C1417] border-[#E8DAD6]'
                }`}
              >
                <div>
                  <p
                    className={`text-xs font-medium mb-1 ${
                      isFeatured ? 'text-[#FDA4AF]' : 'text-[#9F1239]'
                    }`}
                  >
                    {tier.audience}
                  </p>
                  <h3 className="font-display text-2xl font-semibold mb-3">
                    {tier.name}
                  </h3>
                  <div className="flex items-baseline gap-2 mb-6">
                    <span className="font-display text-4xl font-semibold tabular-nums">
                      ₹{tier.priceInr}
                    </span>
                    <span
                      className={`text-xs ${
                        isFeatured ? 'text-white/75' : 'text-[#6E5A60]'
                      }`}
                    >
                      {tier.billingLabel}
                    </span>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {tier.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isFeatured ? 'text-[#FDA4AF]' : 'text-[#9F1239]'
                          }`}
                        />
                        <span className={isFeatured ? 'text-white/90' : 'text-[#4B3B40]'}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onStartCreate(undefined, tier.id)}
                  className={`w-full py-3 px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isFeatured
                      ? 'bg-[#9F1239] text-white hover:bg-[#BE123C]'
                      : 'bg-[#FAF7F5] text-[#1C1417] border border-[#E8DAD6] hover:bg-[#F4ECEA]'
                  }`}
                >
                  Start with {tier.name}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E8DAD6] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-display text-xl font-semibold text-[#1C1417]">DilSe</p>
            <p className="text-xs text-[#6E5A60] mt-1">
              Personalized digital keepsakes crafted for couples & celebrations across India.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#6E5A60]">
            <a href="#explore-gifts" className="hover:text-[#1C1417]">
              Gift Templates
            </a>
            <a href="#pricing" className="hover:text-[#1C1417]">
              Pricing (INR)
            </a>
            <button
              type="button"
              onClick={onOpenSample}
              className="hover:text-[#1C1417] cursor-pointer"
            >
              Sample Gift
            </button>
            <span>Razorpay & UPI Supported</span>
          </div>
        </div>
      </footer>
    </main>
  );
};
