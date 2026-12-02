import type {
  GiftCategoryId,
  GiftTemplate,
  MusicTrackId,
  OpeningAnimationId,
  PackageTier,
  ThemeId,
} from '../types';

export interface CategoryMeta {
  id: GiftCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const GIFT_CATEGORIES: CategoryMeta[] = [
  {
    id: 'love-proposal',
    label: 'Romantic Love Proposals',
    shortLabel: 'Love Proposals',
    description: 'Confess your feelings with interactive envelopes, music, and a playful Yes prompt.',
  },
  {
    id: 'marriage-proposal',
    label: 'Marriage Proposal Surprises',
    shortLabel: 'Marriage Proposals',
    description: 'Cinematic keepsakes crafted for the biggest question of your life.',
  },
  {
    id: 'birthday',
    label: 'Birthday Surprise Websites',
    shortLabel: 'Birthdays',
    description: 'Celebrate their milestone with memory timelines, wishes, and confetti bursts.',
  },
  {
    id: 'anniversary',
    label: 'Anniversary Gifts',
    shortLabel: 'Anniversaries',
    description: 'Chronicle your journey together through curated photos, dates, and heartfelt notes.',
  },
  {
    id: 'valentine',
    label: "Valentine's Day Surprises",
    shortLabel: "Valentine's",
    description: 'Wax-sealed digital love notes paired with intimate acoustic melodies.',
  },
  {
    id: 'love-letter',
    label: 'Personalized Love Letters',
    shortLabel: 'Love Letters',
    description: 'Long-form poetic stationery brought to life with gentle reveal animations.',
  },
  {
    id: 'photo-album',
    label: 'Digital Photo Albums & Timelines',
    shortLabel: 'Photo Albums',
    description: 'Interactive polaroid galleries and milestone chapters with captions and videos.',
  },
  {
    id: 'interactive-surprise',
    label: 'Interactive Surprise Experiences',
    shortLabel: 'Interactive',
    description: 'Multi-step mystery boxes, secret reveal cards, and playful couple quizzes.',
  },
];

export interface PricingTierInfo {
  id: PackageTier;
  name: string;
  audience: string;
  priceInr: number;
  billingLabel: string;
  photoLimit: number;
  videoLimit: number;
  hostingLabel: string;
  highlights: string[];
}

export const PRICING_TIERS: PricingTierInfo[] = [
  {
    id: 'free',
    name: 'Free Keepsake',
    audience: 'For sweet everyday notes',
    priceInr: 0,
    billingLabel: 'Free forever',
    photoLimit: 3,
    videoLimit: 0,
    hostingLabel: '30-day private link',
    highlights: [
      'Up to 3 personal photographs',
      'Wax-sealed envelope reveal animation',
      '3 click-to-reveal secret messages',
      'Built-in romantic ambient melody',
      'Private URL & downloadable QR code',
    ],
  },
  {
    id: 'standard',
    name: 'Standard Celebration',
    audience: 'For birthdays & anniversaries',
    priceInr: 299,
    billingLabel: 'One-time · Incl. GST',
    photoLimit: 12,
    videoLimit: 1,
    hostingLabel: '1-year private link',
    highlights: [
      'Up to 12 photos + 1 personal video clip',
      'All 4 reveal animations & custom themes',
      'Interactive proposal / surprise prompt',
      'Optional 4-digit privacy PIN lock',
      '1-year hosting + official Razorpay receipt',
    ],
  },
  {
    id: 'premium',
    name: 'Royal Bespoke',
    audience: 'For proposals & forever keepsakes',
    priceInr: 699,
    billingLabel: 'One-time · Lifetime',
    photoLimit: 30,
    videoLimit: 3,
    hostingLabel: 'Lifetime hosting',
    highlights: [
      'Up to 30 photos + 3 personal video clips',
      'Custom readable gift URL slug',
      'Printable gold-foil style QR card view',
      'Recipient reply notification saved in dashboard',
      'Lifetime hosting + unlimited future edits',
    ],
  },
];

export const THEME_OPTIONS: Record<
  ThemeId,
  {
    name: string;
    subtitle: string;
    canvasBg: string;
    surfaceBg: string;
    textPrimary: string;
    textMuted: string;
    accentBg: string;
    accentText: string;
    borderColor: string;
    swatchHex: string;
  }
> = {
  'crimson-ivory': {
    name: 'Sindoor & Silk Ivory',
    subtitle: 'Warm cotton paper with deep rose accents',
    canvasBg: 'bg-[#FAF7F5]',
    surfaceBg: 'bg-white',
    textPrimary: 'text-[#1C1417]',
    textMuted: 'text-[#6E5A60]',
    accentBg: 'bg-[#9F1239]',
    accentText: 'text-[#9F1239]',
    borderColor: 'border-[#E8DAD6]',
    swatchHex: '#9F1239',
  },
  'udaipur-gold': {
    name: 'Udaipur Twilight Gold',
    subtitle: 'Sandstone cream with burnished brass',
    canvasBg: 'bg-[#FAF6EE]',
    surfaceBg: 'bg-[#FFFDF9]',
    textPrimary: 'text-[#231B12]',
    textMuted: 'text-[#73624D]',
    accentBg: 'bg-[#A16207]',
    accentText: 'text-[#A16207]',
    borderColor: 'border-[#E7DBC6]',
    swatchHex: '#A16207',
  },
  'midnight-rose': {
    name: 'Midnight Velvet Rose',
    subtitle: 'Deep obsidian canvas with champagne rose',
    canvasBg: 'bg-[#140E12]',
    surfaceBg: 'bg-[#1F161C]',
    textPrimary: 'text-[#FBF5F7]',
    textMuted: 'text-[#C5AEB6]',
    accentBg: 'bg-[#E11D48]',
    accentText: 'text-[#FB7185]',
    borderColor: 'border-[#382732]',
    swatchHex: '#1F161C',
  },
  'blush-peony': {
    name: 'Morning Blush Peony',
    subtitle: 'Soft petal neutral with terracotta rose',
    canvasBg: 'bg-[#FDF6F7]',
    surfaceBg: 'bg-white',
    textPrimary: 'text-[#24161A]',
    textMuted: 'text-[#7A5D65]',
    accentBg: 'bg-[#BE185D]',
    accentText: 'text-[#BE185D]',
    borderColor: 'border-[#F0D9DF]',
    swatchHex: '#BE185D',
  },
};

export const ANIMATION_OPTIONS: {
  id: OpeningAnimationId;
  name: string;
  description: string;
}[] = [
  {
    id: 'wax-envelope',
    name: 'Wax-Sealed Envelope',
    description: 'Break the embossed crimson seal to unfold your handwritten letter.',
  },
  {
    id: 'velvet-giftbox',
    name: 'Velvet Keepsake Box',
    description: 'Untie the silk ribbon and lift the lid to reveal floating hearts.',
  },
  {
    id: 'curtain-reveal',
    name: 'Palace Arch Curtain',
    description: 'Silky theater drapes part gently as warm golden light fills the screen.',
  },
  {
    id: 'starlight-countdown',
    name: 'Starlight 3-2-1 Reveal',
    description: 'A dramatic heartbeat countdown culminating in a confetti shower.',
  },
];

export const MUSIC_OPTIONS: {
  id: MusicTrackId;
  name: string;
  mood: string;
}[] = [
  { id: 'sitar-serenade', name: 'Sitar & Santoor Serenade', mood: 'Warm Indian twilight' },
  { id: 'midnight-piano', name: 'Midnight Piano Waltz', mood: 'Gentle classical notes' },
  { id: 'monsoon-acoustic', name: 'Monsoon Acoustic Breeze', mood: 'Soft plucked chords' },
  { id: 'shehnai-echo', name: 'Royal Celebration Chime', mood: 'Festive auspicious glow' },
  { id: 'custom-upload', name: 'Upload Your Own Song', mood: 'Personal MP3 / WAV audio' },
  { id: 'none', name: 'Silent Stationery', mood: 'No background music' },
];

export const INITIAL_TEMPLATES: GiftTemplate[] = [
  {
    id: 'tpl-udaipur-proposal',
    slug: 'udaipur-twilight-proposal',
    title: 'Udaipur Twilight Proposal',
    category: 'marriage-proposal',
    tagline: 'Sandstone arches, diya glow, and a forever question.',
    description:
      'Designed for marriage proposals that deserve cinematic stillness. Features a velvet gift box reveal, photo timeline, secret vows, and a celebratory Yes finale.',
    imageUrl: '/src/assets/images/template_proposal_palace_1796219154642.jpg',
    defaultTheme: 'udaipur-gold',
    defaultAnimation: 'velvet-giftbox',
    recommendedTier: 'premium',
    accentLabel: 'Marriage Proposal',
    isActive: true,
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'tpl-velvet-love-letter',
    slug: 'sindoor-wax-love-letter',
    title: 'Sindoor Wax-Seal Letter',
    category: 'love-letter',
    tagline: 'Deckle-edge cotton stationery sealed with crimson wax.',
    description:
      'An intimate digital love letter inspired by heirloom Indian correspondence. Break the seal to unveil your words, favourite snapshots, and whispered promises.',
    imageUrl: '/src/assets/images/template_valentine_letter_1796219155925.jpg',
    defaultTheme: 'crimson-ivory',
    defaultAnimation: 'wax-envelope',
    recommendedTier: 'free',
    accentLabel: 'Love Letter',
    isActive: true,
    createdAt: '2026-01-18T10:00:00.000Z',
  },
  {
    id: 'tpl-peony-birthday',
    slug: 'morning-peony-birthday',
    title: 'Morning Peony Celebration',
    category: 'birthday',
    tagline: 'Sunlit wishes, milestone memories, and joyful confetti.',
    description:
      'A radiant birthday tribute filled with personal wishes, candid video moments, and tap-to-open gift cards from the people who cherish them most.',
    imageUrl: '/src/assets/images/template_birthday_celebration_1796219155303.jpg',
    defaultTheme: 'blush-peony',
    defaultAnimation: 'starlight-countdown',
    recommendedTier: 'standard',
    accentLabel: 'Birthday Surprise',
    isActive: true,
    createdAt: '2026-01-20T10:00:00.000Z',
  },
  {
    id: 'tpl-heirloom-anniversary',
    slug: 'heirloom-chai-timeline',
    title: 'Heirloom Memory Timeline',
    category: 'anniversary',
    tagline: 'Every trip, inside joke, and milestone chapter in one album.',
    description:
      'Chronicle your years together with polaroid-framed memories, date captions, video clips, and hidden notes tucked between every chapter.',
    imageUrl: '/src/assets/images/template_anniversary_timeline_1796219156112.jpg',
    defaultTheme: 'crimson-ivory',
    defaultAnimation: 'curtain-reveal',
    recommendedTier: 'standard',
    accentLabel: 'Anniversary Album',
    isActive: true,
    createdAt: '2026-01-22T10:00:00.000Z',
  },
  {
    id: 'tpl-first-confession',
    slug: 'midnight-confession-proposal',
    title: 'Midnight Confession',
    category: 'love-proposal',
    tagline: 'Playful build-up leading to "Will you be mine?"',
    description:
      'Crafted for confessing a crush or asking someone out in style. Includes 4 secret clues, midnight rose palette, and an interactive Yes/No prompt.',
    defaultTheme: 'midnight-rose',
    defaultAnimation: 'wax-envelope',
    recommendedTier: 'free',
    accentLabel: 'Love Proposal',
    isActive: true,
    createdAt: '2026-01-25T10:00:00.000Z',
  },
  {
    id: 'tpl-valentine-serenade',
    slug: 'february-rose-serenade',
    title: 'February Rose Serenade',
    category: 'valentine',
    tagline: 'Seven reasons I adore you, scored with gentle sitar chimes.',
    description:
      "A Valentine's keepsake built around click-to-reveal love cards, a shared song, and a cherished photo strip.",
    defaultTheme: 'crimson-ivory',
    defaultAnimation: 'velvet-giftbox',
    recommendedTier: 'standard',
    accentLabel: "Valentine's Special",
    isActive: true,
    createdAt: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'tpl-polaroid-archive',
    slug: 'polaroid-chronicles',
    title: 'Polaroid Chronicles',
    category: 'photo-album',
    tagline: 'Clean gallery grid for travel diaries and couple portraits.',
    description:
      'Let your photographs take center stage with generous white margins, handwritten date captions, and full-screen slideshow viewing.',
    defaultTheme: 'udaipur-gold',
    defaultAnimation: 'curtain-reveal',
    recommendedTier: 'standard',
    accentLabel: 'Digital Album',
    isActive: true,
    createdAt: '2026-02-05T10:00:00.000Z',
  },
  {
    id: 'tpl-mystery-keepsake',
    slug: 'mystery-treasure-chest',
    title: 'Mystery Keepsake Box',
    category: 'interactive-surprise',
    tagline: 'Unlock 5 sequential surprises before the final reveal.',
    description:
      'An interactive multi-step gift where your partner taps through sealed clues, personal photos, and a surprise invitation at the end.',
    defaultTheme: 'midnight-rose',
    defaultAnimation: 'starlight-countdown',
    recommendedTier: 'premium',
    accentLabel: 'Interactive Surprise',
    isActive: true,
    createdAt: '2026-02-10T10:00:00.000Z',
  },
];
