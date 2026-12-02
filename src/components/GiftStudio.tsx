import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Heart,
  ImagePlus,
  Lock,
  Music,
  Play,
  Plus,
  Save,
  Square,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  ANIMATION_OPTIONS,
  GIFT_CATEGORIES,
  MUSIC_OPTIONS,
  PRICING_TIERS,
  THEME_OPTIONS,
} from '../data/catalog';
import { api, loadRazorpayScript } from '../lib/api';
import { romanticAudio } from '../lib/audioSynth';
import type {
  AuthUser,
  GiftCategoryId,
  GiftProject,
  GiftTemplate,
  MediaItem,
  MusicTrackId,
  OpeningAnimationId,
  OrderRecord,
  PackageTier,
  PublicGiftView,
  RevealNote,
  ThemeId,
} from '../types';
import { AuthModal } from './AuthModal';
import { InteractiveGiftExperience } from './InteractiveGiftExperience';
import { QrCodeModal } from './QrCodeModal';

interface GiftStudioProps {
  user: AuthUser | null;
  templates: GiftTemplate[];
  initialTemplate?: GiftTemplate;
  initialTier?: PackageTier;
  editingGift?: GiftProject | null;
  onUserAuthenticated: (user: AuthUser) => void;
  onPublishedOrSaved: () => void;
  onOpenGiftSlug: (slug: string) => void;
}

export const GiftStudio: React.FC<GiftStudioProps> = ({
  user,
  templates,
  initialTemplate,
  initialTier,
  editingGift,
  onUserAuthenticated,
  onPublishedOrSaved,
  onOpenGiftSlug,
}) => {
  const defaultTemplate = initialTemplate || templates[0];

  const [giftId, setGiftId] = useState<string | null>(editingGift?.id || null);
  const [status, setStatus] = useState<'draft' | 'published'>(
    editingGift?.status || 'draft'
  );
  const [templateId, setTemplateId] = useState<string>(
    editingGift?.templateId || defaultTemplate?.id || 'tpl-velvet-love-letter'
  );
  const [category, setCategory] = useState<GiftCategoryId>(
    editingGift?.category || defaultTemplate?.category || 'love-proposal'
  );
  const [tier, setTier] = useState<PackageTier>(
    editingGift?.tier || initialTier || defaultTemplate?.recommendedTier || 'free'
  );

  const [senderName, setSenderName] = useState(editingGift?.senderName || '');
  const [recipientName, setRecipientName] = useState(editingGift?.recipientName || '');
  const [occasionTitle, setOccasionTitle] = useState(
    editingGift?.occasionTitle || 'A Special Surprise For You'
  );
  const [heroHeadline, setHeroHeadline] = useState(
    editingGift?.heroHeadline || 'Every moment with you is my favourite memory'
  );
  const [loveLetter, setLoveLetter] = useState(
    editingGift?.loveLetter ||
      `From our very first conversation to every quiet evening chai we've shared, you make ordinary days feel extraordinary.\n\nI built this little corner of the internet just for you—so whenever you open it, you remember how deeply you are cherished.`
  );

  const [theme, setTheme] = useState<ThemeId>(
    editingGift?.theme || defaultTemplate?.defaultTheme || 'crimson-ivory'
  );
  const [openingAnimation, setOpeningAnimation] = useState<OpeningAnimationId>(
    editingGift?.openingAnimation || defaultTemplate?.defaultAnimation || 'wax-envelope'
  );
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(
    editingGift?.musicTrack || 'sitar-serenade'
  );
  const [customMusicUrl, setCustomMusicUrl] = useState<string | undefined>(
    editingGift?.customMusicUrl
  );
  const [testingAudio, setTestingAudio] = useState(false);

  const [photos, setPhotos] = useState<MediaItem[]>(editingGift?.photos || []);
  const [videos, setVideos] = useState<MediaItem[]>(editingGift?.videos || []);
  const [revealNotes, setRevealNotes] = useState<RevealNote[]>(
    editingGift?.revealNotes?.length
      ? editingGift.revealNotes
      : [
          {
            id: 'note-1',
            prompt: 'My favourite moment with you',
            secretMessage: 'The evening we talked for hours and forgot to check the time.',
          },
          {
            id: 'note-2',
            prompt: 'One promise I want to make',
            secretMessage: 'To always bring you warmth, patience, and laughter on hard days.',
          },
        ]
  );

  const [proposalEnabled, setProposalEnabled] = useState<boolean>(
    editingGift?.proposal?.enabled ?? true
  );
  const [proposalQuestion, setProposalQuestion] = useState(
    editingGift?.proposal?.question || 'Will you stay by my side forever?'
  );
  const [yesLabel, setYesLabel] = useState(
    editingGift?.proposal?.yesLabel || 'Yes, Always!'
  );
  const [noLabel, setNoLabel] = useState(
    editingGift?.proposal?.noLabel || 'Let me think...'
  );
  const [yesResponseTitle, setYesResponseTitle] = useState(
    editingGift?.proposal?.yesResponseTitle || 'You made my heart soar!'
  );
  const [yesResponseMessage, setYesResponseMessage] = useState(
    editingGift?.proposal?.yesResponseMessage ||
      'Here is to every sunrise, monsoon chai, and celebration together.'
  );

  const [accessPin, setAccessPin] = useState('');
  const [clearPin, setClearPin] = useState(false);
  const [hasExistingPin, setHasExistingPin] = useState(Boolean(editingGift?.hasPin));
  const [customSlug, setCustomSlug] = useState(editingGift?.shareSlug || '');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountInr: number;
    finalAmountInr: number;
    description?: string;
  } | null>(null);
  const [promoMsg, setPromoMsg] = useState('');

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [uploadingType, setUploadingType] = useState<'image' | 'video' | 'audio' | null>(null);
  const [busyAction, setBusyAction] = useState<'save' | 'publish' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [completedShare, setCompletedShare] = useState<{
    gift: GiftProject;
    order?: OrderRecord;
  } | null>(null);

  useEffect(() => {
    return () => {
      romanticAudio.stop();
    };
  }, []);

  const currentTierSpec = useMemo(
    () => PRICING_TIERS.find((t) => t.id === tier) || PRICING_TIERS[0],
    [tier]
  );

  const finalPriceInr = useMemo(() => {
    if (appliedPromo) return appliedPromo.finalAmountInr;
    return currentTierSpec.priceInr;
  }, [appliedPromo, currentTierSpec]);

  const handleSelectTemplate = (tpl: GiftTemplate) => {
    setTemplateId(tpl.id);
    setCategory(tpl.category);
    setTheme(tpl.defaultTheme);
    setOpeningAnimation(tpl.defaultAnimation);
    if (!editingGift) {
      setTier(tpl.recommendedTier);
    }
  };

  const toggleAudioSample = () => {
    if (testingAudio) {
      romanticAudio.stop();
      setTestingAudio(false);
    } else if (musicTrack !== 'none') {
      romanticAudio.start(musicTrack, customMusicUrl);
      setTestingAudio(true);
    }
  };

  const handleMediaUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video' | 'audio'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!user) {
      setShowAuthModal(true);
      e.target.value = '';
      return;
    }

    setFeedback(null);
    setUploadingType(kind);
    try {
      for (const file of Array.from(files)) {
        if (kind === 'image' && photos.length >= currentTierSpec.photoLimit) {
          setFeedback({
            type: 'err',
            text: `Your ${currentTierSpec.name} plan allows up to ${currentTierSpec.photoLimit} photos. Upgrade plan for more.`,
          });
          break;
        }
        if (kind === 'video' && videos.length >= currentTierSpec.videoLimit) {
          setFeedback({
            type: 'err',
            text:
              currentTierSpec.videoLimit === 0
                ? 'Personal video clips require Standard Celebration or Royal Bespoke.'
                : `Your ${currentTierSpec.name} plan allows up to ${currentTierSpec.videoLimit} videos.`,
          });
          break;
        }

        const uploaded = await api.uploadMedia(file);
        if (kind === 'image') {
          setPhotos((prev) => [
            ...prev,
            {
              id: uploaded.id,
              type: 'image',
              url: uploaded.url,
              caption: '',
              dateLabel: '',
            },
          ]);
        } else if (kind === 'video') {
          setVideos((prev) => [
            ...prev,
            {
              id: uploaded.id,
              type: 'video',
              url: uploaded.url,
              caption: '',
            },
          ]);
        } else {
          setCustomMusicUrl(uploaded.url);
          setMusicTrack('custom-upload');
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Upload failed.' });
    } finally {
      setUploadingType(null);
      e.target.value = '';
    }
  };

  const buildPayload = () => ({
    templateId,
    category,
    tier,
    senderName: senderName.trim() || 'Someone Special',
    recipientName: recipientName.trim() || 'My Love',
    occasionTitle: occasionTitle.trim() || 'A Special Surprise',
    heroHeadline: heroHeadline.trim() || 'For you, always',
    loveLetter,
    theme,
    openingAnimation,
    musicTrack,
    customMusicUrl,
    photos,
    videos,
    revealNotes: revealNotes.filter((n) => n.prompt.trim() || n.secretMessage.trim()),
    proposal: {
      enabled: proposalEnabled,
      question: proposalQuestion,
      yesLabel,
      noLabel,
      yesResponseTitle,
      yesResponseMessage,
    },
    accessPin: accessPin.trim() || undefined,
    clearPin,
    customSlug: tier === 'premium' ? customSlug.trim() : undefined,
  });

  const persistDraft = async (): Promise<GiftProject> => {
    const payload = buildPayload();
    if (giftId) {
      const res = await api.updateGift(giftId, payload);
      setGiftId(res.gift.id);
      setHasExistingPin(res.gift.hasPin);
      setAccessPin('');
      setClearPin(false);
      return res.gift;
    }
    const res = await api.createGift(payload);
    setGiftId(res.gift.id);
    setHasExistingPin(res.gift.hasPin);
    setAccessPin('');
    setClearPin(false);
    return res.gift;
  };

  const handleSaveDraft = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!senderName.trim() || !recipientName.trim()) {
      setFeedback({
        type: 'err',
        text: 'Please enter both your name and your recipient’s name first.',
      });
      return;
    }
    setFeedback(null);
    setBusyAction('save');
    try {
      await persistDraft();
      setFeedback({ type: 'ok', text: 'Draft saved to your account.' });
      onPublishedOrSaved();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not save draft.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleApplyPromo = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!promoInput.trim()) return;
    setPromoMsg('');
    try {
      const res = await api.validatePromo({ tier, promoCode: promoInput.trim() });
      setAppliedPromo({
        code: res.promoCode || promoInput.trim().toUpperCase(),
        discountInr: res.discountInr,
        finalAmountInr: res.finalAmountInr,
        description: res.description,
      });
      setPromoMsg(`Applied ${res.promoCode}: saved ₹${res.discountInr}`);
    } catch (err: any) {
      setAppliedPromo(null);
      setPromoMsg(err?.message || 'Invalid promo code.');
    }
  };

  const handlePublishOrPay = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (!senderName.trim() || !recipientName.trim()) {
      setFeedback({
        type: 'err',
        text: 'Please enter both sender name and recipient name before publishing.',
      });
      return;
    }

    setFeedback(null);
    setBusyAction('publish');
    try {
      const savedGift = await persistDraft();

      // If already published, updating savedGift already persisted the edits
      if (status === 'published') {
        setCompletedShare({ gift: savedGift });
        onPublishedOrSaved();
        setBusyAction(null);
        return;
      }

      const orderRes = await api.createOrder({
        giftId: savedGift.id,
        tier,
        promoCode: appliedPromo?.code,
      });

      if (orderRes.freeOrder && orderRes.gift) {
        setStatus('published');
        setCompletedShare({ gift: orderRes.gift, order: orderRes.order });
        onPublishedOrSaved();
        setBusyAction(null);
        return;
      }

      // Paid Razorpay Checkout flow
      const loaded = await loadRazorpayScript();
      const RazorpayCtor = (window as unknown as { Razorpay?: new (opts: any) => any })
        .Razorpay;
      if (!loaded || !RazorpayCtor) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
      }

      const rzp = new RazorpayCtor({
        key: orderRes.keyId,
        amount: orderRes.amountPaise,
        currency: orderRes.currency || 'INR',
        name: 'DilSe Digital Gifting',
        description: orderRes.giftTitle,
        order_id: orderRes.razorpayOrderId,
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phone || '',
        },
        theme: {
          color: '#9F1239',
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await api.verifyPayment({
              orderId: orderRes.orderId!,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setStatus('published');
            if (verifyRes.gift) {
              setCompletedShare({ gift: verifyRes.gift, order: verifyRes.order });
            }
            onPublishedOrSaved();
          } catch (err: any) {
            setFeedback({
              type: 'err',
              text: err?.message || 'Payment verification failed.',
            });
          } finally {
            setBusyAction(null);
          }
        },
        modal: {
          ondismiss: () => {
            setBusyAction(null);
          },
        },
      });
      rzp.open();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Checkout failed.' });
      setBusyAction(null);
    }
  };

  const previewGiftData: PublicGiftView = {
    id: giftId || 'preview',
    templateId,
    category,
    tier,
    shareSlug: customSlug || 'preview',
    senderName: senderName.trim() || 'Aarav',
    recipientName: recipientName.trim() || 'Meera',
    occasionTitle: occasionTitle.trim() || 'A Special Surprise',
    heroHeadline: heroHeadline.trim() || 'For you, with all my heart',
    loveLetter,
    theme,
    openingAnimation,
    musicTrack,
    customMusicUrl,
    photos,
    videos,
    revealNotes,
    proposal: {
      enabled: proposalEnabled,
      question: proposalQuestion,
      yesLabel,
      noLabel,
      yesResponseTitle,
      yesResponseMessage,
    },
    hasPin: Boolean(accessPin || hasExistingPin),
    locked: false,
    viewCount: 0,
  };

  if (showFullPreview) {
    return (
      <InteractiveGiftExperience
        gift={previewGiftData}
        isPreview
        onBack={() => setShowFullPreview(false)}
      />
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 relative z-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#E8DAD6]">
        <div>
          <p className="text-xs font-medium text-[#9F1239] mb-1">
            {editingGift ? 'Edit Surprise Keepsake' : 'Gift Personalization Studio'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1417]">
            Craft your interactive surprise
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFullPreview(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-white border border-[#E8DAD6] rounded-lg text-[#1C1417] hover:bg-[#F4ECEA] cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            Live Interactive Preview
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1C1417] text-white rounded-lg hover:bg-[#34262B] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {busyAction === 'save' ? 'Saving...' : 'Save Draft'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-6 px-4 py-3 rounded-lg text-sm border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Cols: Customization Controls */}
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Template & Category */}
          <section className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
                01. Template & Occasion
              </h2>
              <p className="text-xs text-[#6E5A60] mt-0.5">
                Pick a starting design and match it to your celebration.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                  Website Template
                </label>
                <select
                  value={templateId}
                  onChange={(e) => {
                    const tpl = templates.find((t) => t.id === e.target.value);
                    if (tpl) handleSelectTemplate(tpl);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                  Gift Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GiftCategoryId)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                >
                  {GIFT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* 2. Names & Love Letter */}
          <section className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
                02. Names & Love Letter
              </h2>
              <p className="text-xs text-[#6E5A60] mt-0.5">
                Personalize the dedication and handwritten-style message.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                  Your Name (Sender)
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g., Aarav"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                  Partner / Recipient Name
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g., Meera"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                  Occasion Subtitle
                </label>
                <input
                  type="text"
                  value={occasionTitle}
                  onChange={(e) => setOccasionTitle(e.target.value)}
                  placeholder="Happy 2nd Anniversary"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={heroHeadline}
                  onChange={(e) => setHeroHeadline(e.target.value)}
                  placeholder="Two years of laughter and late-night chai"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4B3B40] mb-1.5">
                Personalized Message / Love Letter
              </label>
              <textarea
                rows={5}
                value={loveLetter}
                onChange={(e) => setLoveLetter(e.target.value)}
                placeholder="Write from your heart..."
                className="w-full px-3.5 py-3 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] focus:bg-white leading-relaxed"
              />
            </div>
          </section>

          {/* 3. Photos & Videos */}
          <section className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
                  03. Personal Photos & Videos
                </h2>
                <p className="text-xs text-[#6E5A60] mt-0.5 font-mono-tabular">
                  {photos.length}/{currentTierSpec.photoLimit} Photos · {videos.length}/
                  {currentTierSpec.videoLimit} Videos ({currentTierSpec.name})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#FAF7F5] border border-[#E8DAD6] rounded-lg hover:bg-[#F4ECEA] cursor-pointer whitespace-nowrap">
                  <ImagePlus className="w-3.5 h-3.5 text-[#9F1239]" />
                  {uploadingType === 'image' ? 'Uploading...' : 'Add Photos'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    className="hidden"
                    onChange={(e) => handleMediaUpload(e, 'image')}
                  />
                </label>
                <label
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border rounded-lg whitespace-nowrap ${
                    currentTierSpec.videoLimit === 0
                      ? 'bg-neutral-50 border-neutral-200 text-neutral-400 cursor-not-allowed'
                      : 'bg-[#FAF7F5] border-[#E8DAD6] text-[#1C1417] hover:bg-[#F4ECEA] cursor-pointer'
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                  {uploadingType === 'video' ? 'Uploading...' : 'Add Video'}
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    disabled={currentTierSpec.videoLimit === 0}
                    className="hidden"
                    onChange={(e) => handleMediaUpload(e, 'video')}
                  />
                </label>
              </div>
            </div>

            {photos.length === 0 && videos.length === 0 ? (
              <div className="border border-dashed border-[#D8C6C0] rounded-lg p-6 text-center text-xs text-[#6E5A60]">
                Upload favourite photographs (JPG, PNG, WebP) and add timeline dates or captions.
              </div>
            ) : (
              <div className="space-y-3">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="flex flex-col sm:flex-row gap-3 p-3 rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || `Uploaded memory ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-24 h-20 object-cover rounded-md shrink-0 bg-[#EAE0DC]"
                    />
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={photo.dateLabel || ''}
                        onChange={(e) =>
                          setPhotos((prev) =>
                            prev.map((p) =>
                              p.id === photo.id ? { ...p, dateLabel: e.target.value } : p
                            )
                          )
                        }
                        placeholder="Date (e.g., 14 Feb 2025)"
                        className="px-3 py-2 text-xs rounded-md border border-[#E8DAD6] bg-white"
                      />
                      <input
                        type="text"
                        value={photo.caption || ''}
                        onChange={(e) =>
                          setPhotos((prev) =>
                            prev.map((p) =>
                              p.id === photo.id ? { ...p, caption: e.target.value } : p
                            )
                          )
                        }
                        placeholder="Memory caption"
                        className="px-3 py-2 text-xs rounded-md border border-[#E8DAD6] bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                      }
                      aria-label="Remove photo"
                      className="p-2 text-[#6E5A60] hover:text-red-700 self-start cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {videos.map((vid, idx) => (
                  <div
                    key={vid.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <Video className="w-5 h-5 text-[#9F1239] shrink-0" />
                      <input
                        type="text"
                        value={vid.caption || ''}
                        onChange={(e) =>
                          setVideos((prev) =>
                            prev.map((v) =>
                              v.id === vid.id ? { ...v, caption: e.target.value } : v
                            )
                          )
                        }
                        placeholder={`Video clip ${idx + 1} caption`}
                        className="flex-1 px-3 py-2 text-xs rounded-md border border-[#E8DAD6] bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setVideos((prev) => prev.filter((v) => v.id !== vid.id))
                      }
                      aria-label="Remove video"
                      className="p-2 text-[#6E5A60] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Click-to-Reveal Secret Notes */}
          <section className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
                  04. Click-to-Reveal Secret Cards
                </h2>
                <p className="text-xs text-[#6E5A60] mt-0.5">
                  Interactive sealed notes your recipient taps to uncover.
                </p>
              </div>
              {revealNotes.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setRevealNotes((prev) => [
                      ...prev,
                      {
                        id: `note-${Date.now()}`,
                        prompt: 'A secret reason I adore you',
                        secretMessage: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-[#E8DAD6] rounded-lg hover:bg-[#FAF7F5] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Card
                </button>
              )}
            </div>

            <div className="space-y-3">
              {revealNotes.map((note, idx) => (
                <div
                  key={note.id}
                  className="p-3.5 rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular text-[#9F1239]">
                      Card 0{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealNotes((prev) => prev.filter((n) => n.id !== note.id))
                      }
                      aria-label="Remove reveal card"
                      className="text-[#6E5A60] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={note.prompt}
                    onChange={(e) =>
                      setRevealNotes((prev) =>
                        prev.map((n) =>
                          n.id === note.id ? { ...n, prompt: e.target.value } : n
                        )
                      )
                    }
                    placeholder="Card prompt (shown before tapping)"
                    className="w-full px-3 py-2 text-xs rounded-md border border-[#E8DAD6] bg-white"
                  />
                  <textarea
                    rows={2}
                    value={note.secretMessage}
                    onChange={(e) =>
                      setRevealNotes((prev) =>
                        prev.map((n) =>
                          n.id === note.id ? { ...n, secretMessage: e.target.value } : n
                        )
                      )
                    }
                    placeholder="Secret message revealed on tap..."
                    className="w-full px-3 py-2 text-xs rounded-md border border-[#E8DAD6] bg-white"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 5. Theme, Animation & Music */}
          <section className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
                05. Colors, Opening Animation & Music
              </h2>
            </div>

            <div>
              <p className="text-xs font-medium text-[#4B3B40] mb-2.5">Color Palette</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(THEME_OPTIONS) as ThemeId[]).map((tid) => {
                  const t = THEME_OPTIONS[tid];
                  const active = theme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setTheme(tid)}
                      className={`text-left p-3.5 rounded-lg border flex items-center gap-3 cursor-pointer transition-colors ${
                        active
                          ? 'border-[#9F1239] bg-[#FAF7F5]'
                          : 'border-[#E8DAD6] hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: t.swatchHex }}
                      />
                      <div>
                        <p className="text-xs font-semibold text-[#1C1417]">{t.name}</p>
                        <p className="text-[11px] text-[#6E5A60]">{t.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#4B3B40] mb-2.5">
                Surprise Opening Animation
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ANIMATION_OPTIONS.map((anim) => {
                  const active = openingAnimation === anim.id;
                  return (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() => setOpeningAnimation(anim.id)}
                      className={`text-left p-3.5 rounded-lg border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#9F1239] bg-[#FAF7F5]'
                          : 'border-[#E8DAD6] hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#1C1417]">{anim.name}</p>
                      <p className="text-[11px] text-[#6E5A60] mt-0.5">{anim.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#4B3B40]">Background Music</p>
                {musicTrack !== 'none' && (
                  <button
                    type="button"
                    onClick={toggleAudioSample}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E8DAD6] rounded-lg hover:bg-[#FAF7F5] cursor-pointer"
                  >
                    {testingAudio ? (
                      <>
                        <Square className="w-3 h-3 fill-current" /> Stop Melody
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" /> Test Melody
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MUSIC_OPTIONS.map((m) => {
                  const active = musicTrack === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMusicTrack(m.id);
                        if (testingAudio) {
                          romanticAudio.stop();
                          setTestingAudio(false);
                        }
                      }}
                      className={`text-left p-3 rounded-lg border cursor-pointer flex items-center justify-between ${
                        active
                          ? 'border-[#9F1239] bg-[#FAF7F5]'
                          : 'border-[#E8DAD6] hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-medium text-[#1C1417]">{m.name}</p>
                        <p className="text-[11px] text-[#6E5A60]">{m.mood}</p>
                      </div>
                      <Music className="w-3.5 h-3.5 text-[#6E5A60] shrink-0" />
                    </button>
                  );
                })}
              </div>

              {musicTrack === 'custom-upload' && (
                <div className="p-3.5 rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#4B3B40]">
                    {customMusicUrl
                      ? 'Custom audio uploaded and ready.'
                      : 'Upload an MP3 or WAV track (max 15MB).'}
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#E8DAD6] rounded-lg cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingType === 'audio' ? 'Uploading...' : 'Choose Audio'}
                    <input
                      type="file"
                      accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4"
                      className="hidden"
                      onChange={(e) => handleMediaUpload(e, 'audio')}
                    />
                  </label>
                </div>
              )}
            </div>
          </section>

          {/* 6. Interactive Proposal Prompt & Privacy PIN */}
          <section className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1C1417]">
                06. Interactive Question & Link Privacy
              </h2>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[#1C1417] cursor-pointer">
              <input
                type="checkbox"
                checked={proposalEnabled}
                onChange={(e) => setProposalEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#9F1239]"
              />
              Include an interactive Yes/No proposal or celebration question
            </label>

            {proposalEnabled && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                    Question Prompt
                  </label>
                  <input
                    type="text"
                    value={proposalQuestion}
                    onChange={(e) => setProposalQuestion(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                      Yes Button Label
                    </label>
                    <input
                      type="text"
                      value={yesLabel}
                      onChange={(e) => setYesLabel(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                      Playful No Label
                    </label>
                    <input
                      type="text"
                      value={noLabel}
                      onChange={(e) => setNoLabel(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                    Celebration Message After Clicking Yes
                  </label>
                  <input
                    type="text"
                    value={yesResponseMessage}
                    onChange={(e) => setYesResponseMessage(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#F0E6E3] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#4B3B40] mb-1">
                  <Lock className="w-3.5 h-3.5 text-[#9F1239]" />
                  Optional Privacy PIN (4–6 digits)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={accessPin}
                  onChange={(e) => {
                    setAccessPin(e.target.value.replace(/\D/g, ''));
                    setClearPin(false);
                  }}
                  placeholder={hasExistingPin ? 'PIN active (enter new to change)' : 'e.g., 1402'}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                />
                {hasExistingPin && (
                  <button
                    type="button"
                    onClick={() => {
                      setClearPin(true);
                      setHasExistingPin(false);
                      setAccessPin('');
                    }}
                    className="mt-1 text-xs text-[#9F1239] hover:underline cursor-pointer"
                  >
                    Remove existing PIN lock
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4B3B40] mb-1">
                  Custom Share URL Slug {tier !== 'premium' ? '(Royal Plan)' : ''}
                </label>
                <input
                  type="text"
                  disabled={tier !== 'premium'}
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  placeholder="aarav-for-meera"
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-lg border border-[#E8DAD6] bg-[#FAF7F5] disabled:opacity-50"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right 5 Cols: Live Summary Card + Tier & Razorpay Checkout */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          {/* Live Card Snapshot */}
          <div
            className={`rounded-xl border p-6 ${THEME_OPTIONS[theme].canvasBg} ${THEME_OPTIONS[theme].borderColor} ${THEME_OPTIONS[theme].textPrimary}`}
          >
            <div className="flex items-center justify-between text-xs mb-3">
              <span className={THEME_OPTIONS[theme].accentText}>Live Preview Snapshot</span>
              <Heart className={`w-4 h-4 ${THEME_OPTIONS[theme].accentText}`} />
            </div>
            <p className={`text-xs ${THEME_OPTIONS[theme].textMuted} mb-1`}>
              {occasionTitle || 'Special Surprise'} · For {recipientName || 'My Love'}
            </p>
            <h3 className="font-display text-2xl font-semibold mb-2">
              {heroHeadline || 'For you, with all my heart'}
            </h3>
            <p className={`text-xs line-clamp-3 ${THEME_OPTIONS[theme].textMuted} mb-4`}>
              {loveLetter}
            </p>
            <button
              type="button"
              onClick={() => setShowFullPreview(true)}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-medium text-white ${THEME_OPTIONS[theme].accentBg} cursor-pointer`}
            >
              Launch Interactive Preview
            </button>
          </div>

          {/* Package & Razorpay Checkout Module */}
          <div className="bg-white border border-[#E8DAD6] rounded-xl p-6 space-y-5">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#1C1417]">
                Package & Publish
              </h3>
              <p className="text-xs text-[#6E5A60]">
                {status === 'published'
                  ? 'This gift is published. Save changes anytime.'
                  : 'Select a package to generate your private URL & QR code.'}
              </p>
            </div>

            {status !== 'published' && (
              <div className="space-y-2.5">
                {PRICING_TIERS.map((t) => {
                  const selected = tier === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTier(t.id);
                        setAppliedPromo(null);
                        setPromoMsg('');
                      }}
                      className={`w-full text-left p-3.5 rounded-lg border flex items-center justify-between cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#9F1239] bg-[#FAF7F5]'
                          : 'border-[#E8DAD6] hover:bg-[#FAF7F5]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1C1417]">{t.name}</p>
                        <p className="text-xs text-[#6E5A60]">
                          {t.photoLimit} photos · {t.videoLimit} videos · {t.hostingLabel}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-sm font-semibold text-[#1C1417]">
                        ₹{t.priceInr}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Promo Code */}
            {status !== 'published' && currentTierSpec.priceInr > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4B3B40]">
                  Promo Code (try DILSE20 or FIRSTLOVE)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter promo code"
                    className="flex-1 px-3 py-2 text-xs font-mono-tabular rounded-lg border border-[#E8DAD6] bg-[#FAF7F5]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="px-4 py-2 text-xs font-medium bg-[#1C1417] text-white rounded-lg hover:bg-[#34262B] cursor-pointer whitespace-nowrap"
                  >
                    Apply
                  </button>
                </div>
                {promoMsg && (
                  <p
                    className={`text-xs ${
                      appliedPromo ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {promoMsg}
                  </p>
                )}
              </div>
            )}

            {/* Price Breakdown */}
            <div className="pt-3 border-t border-[#F0E6E3] space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6E5A60]">
                <span>{currentTierSpec.name}</span>
                <span className="font-mono-tabular">₹{currentTierSpec.priceInr}</span>
              </div>
              {appliedPromo && (
                <div className="flex justify-between text-emerald-700">
                  <span>Promo ({appliedPromo.code})</span>
                  <span className="font-mono-tabular">-₹{appliedPromo.discountInr}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-[#1C1417] pt-1.5 border-t border-[#F0E6E3]">
                <span>Total Payable (INR)</span>
                <span className="font-mono-tabular text-lg">
                  {status === 'published' ? 'Published' : `₹${finalPriceInr}`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePublishOrPay}
              disabled={busyAction !== null}
              className="w-full py-3.5 px-5 rounded-lg text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] disabled:opacity-50 cursor-pointer"
            >
              {busyAction === 'publish'
                ? 'Processing...'
                : status === 'published'
                ? 'Save & Share Private Link'
                : finalPriceInr === 0
                ? 'Publish Free Surprise & Get QR'
                : `Pay ₹${finalPriceInr} with Razorpay & Publish`}
            </button>

            <div className="flex items-center gap-2 text-[11px] text-[#6E5A60]">
              <Check className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />
              <span>UPI, Cards & NetBanking via Razorpay · Instant Receipt</span>
            </div>
          </div>
        </aside>
      </div>

      {showAuthModal && (
        <AuthModal
          onSuccess={(u) => {
            onUserAuthenticated(u);
            setShowAuthModal(false);
          }}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {completedShare && (
        <QrCodeModal
          title={completedShare.gift.occasionTitle}
          recipientName={completedShare.gift.recipientName}
          senderName={completedShare.gift.senderName}
          shareSlug={completedShare.gift.shareSlug}
          hasPin={completedShare.gift.hasPin}
          onClose={() => setCompletedShare(null)}
          onOpenGift={(slug) => {
            setCompletedShare(null);
            onOpenGiftSlug(slug);
          }}
        />
      )}
    </div>
  );
};
