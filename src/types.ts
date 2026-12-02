export type GiftCategoryId =
  | 'love-proposal'
  | 'marriage-proposal'
  | 'birthday'
  | 'anniversary'
  | 'valentine'
  | 'love-letter'
  | 'photo-album'
  | 'interactive-surprise';

export type PackageTier = 'free' | 'standard' | 'premium';

export type ThemeId =
  | 'crimson-ivory'
  | 'udaipur-gold'
  | 'midnight-rose'
  | 'blush-peony';

export type OpeningAnimationId =
  | 'wax-envelope'
  | 'velvet-giftbox'
  | 'curtain-reveal'
  | 'starlight-countdown';

export type MusicTrackId =
  | 'none'
  | 'sitar-serenade'
  | 'midnight-piano'
  | 'monsoon-acoustic'
  | 'shehnai-echo'
  | 'custom-upload';

export interface GiftTemplate {
  id: string;
  slug: string;
  title: string;
  category: GiftCategoryId;
  tagline: string;
  description: string;
  imageUrl?: string;
  defaultTheme: ThemeId;
  defaultAnimation: OpeningAnimationId;
  recommendedTier: PackageTier;
  accentLabel: string;
  isActive: boolean;
  createdAt: string;
}

export interface MediaItem {
  id: string;
  type: 'image' | 'video' | 'audio';
  url: string;
  caption?: string;
  dateLabel?: string;
}

export interface RevealNote {
  id: string;
  prompt: string;
  secretMessage: string;
}

export interface ProposalConfig {
  enabled: boolean;
  question: string;
  yesLabel: string;
  noLabel: string;
  yesResponseTitle: string;
  yesResponseMessage: string;
  recipientAnswer?: 'yes' | 'no';
  recipientNote?: string;
  answeredAt?: string;
}

export interface GiftProject {
  id: string;
  ownerId: string;
  ownerEmail: string;
  templateId: string;
  category: GiftCategoryId;
  tier: PackageTier;
  status: 'draft' | 'published';
  shareSlug: string;
  senderName: string;
  recipientName: string;
  occasionTitle: string;
  heroHeadline: string;
  loveLetter: string;
  theme: ThemeId;
  openingAnimation: OpeningAnimationId;
  musicTrack: MusicTrackId;
  customMusicUrl?: string;
  photos: MediaItem[];
  videos: MediaItem[];
  revealNotes: RevealNote[];
  proposal: ProposalConfig;
  accessPinHash?: string;
  hasPin: boolean;
  viewCount: number;
  orderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicGiftView {
  id: string;
  templateId: string;
  category: GiftCategoryId;
  tier: PackageTier;
  shareSlug: string;
  senderName: string;
  recipientName: string;
  occasionTitle: string;
  heroHeadline: string;
  loveLetter: string;
  theme: ThemeId;
  openingAnimation: OpeningAnimationId;
  musicTrack: MusicTrackId;
  customMusicUrl?: string;
  photos: MediaItem[];
  videos: MediaItem[];
  revealNotes: RevealNote[];
  proposal: ProposalConfig;
  hasPin: boolean;
  locked: boolean;
  viewCount: number;
}

export interface OrderRecord {
  id: string;
  receiptNumber: string;
  userId: string;
  userEmail: string;
  giftId: string;
  giftTitle: string;
  tier: PackageTier;
  baseAmountInr: number;
  discountInr: number;
  finalAmountInr: number;
  promoCode?: string;
  paymentProvider: 'razorpay' | 'free';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
  paidAt?: string;
}

export interface PromoOffer {
  id: string;
  code: string;
  description: string;
  discountPercent: number;
  maxDiscountInr: number;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  giftCount: number;
  totalSpentInr: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
}
