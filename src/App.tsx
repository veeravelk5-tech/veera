import React, { useCallback, useEffect, useState } from 'react';
import { FloatingHeartsBackdrop } from './components/FloatingHeartsBackdrop';
import { Navbar, type AppRoute } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { GiftStudio } from './components/GiftStudio';
import { CustomerDashboard } from './components/CustomerDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { InteractiveGiftExperience } from './components/InteractiveGiftExperience';
import { INITIAL_TEMPLATES } from './data/catalog';
import { api, setAuthToken } from './lib/api';
import type {
  AuthUser,
  GiftProject,
  GiftTemplate,
  PackageTier,
  PublicGiftView,
} from './types';

const SAMPLE_GIFT: PublicGiftView = {
  id: 'sample-udaipur',
  templateId: 'tpl-udaipur-proposal',
  category: 'marriage-proposal',
  tier: 'premium',
  shareSlug: 'sample-udaipur',
  senderName: 'Aarav',
  recipientName: 'Meera',
  occasionTitle: 'Udaipur Twilight Proposal',
  heroHeadline: 'Fourteen hundred mornings, and I still choose you first.',
  loveLetter: `From the rainy evening we got stuck outside that small bookstore in Indiranagar to watching the sun dip behind Lake Pichola, every chapter with you has felt effortless.\n\nThank you for making quiet mornings over filter coffee feel like festivals. I put together our favourite frames and a small question waiting at the bottom of this page.`,
  theme: 'udaipur-gold',
  openingAnimation: 'wax-envelope',
  musicTrack: 'sitar-serenade',
  photos: [
    {
      id: 's-1',
      type: 'image',
      url: '/src/assets/images/template_anniversary_timeline_1796219156112.jpg',
      dateLabel: '14 Oct 2023',
      caption: 'Our first quiet afternoon album & masala chai together',
    },
    {
      id: 's-2',
      type: 'image',
      url: '/src/assets/images/template_valentine_letter_1796219155925.jpg',
      dateLabel: '14 Feb 2024',
      caption: 'The handwritten letter I tucked into your travel bag',
    },
    {
      id: 's-3',
      type: 'image',
      url: '/src/assets/images/template_proposal_palace_1796219154642.jpg',
      dateLabel: '22 Nov 2026',
      caption: 'Lanterns by the lake — the evening everything changed',
    },
  ],
  videos: [],
  revealNotes: [
    {
      id: 'sr-1',
      prompt: 'The moment I knew it was you',
      secretMessage:
        'When you remembered how I take my ginger tea after only meeting me once.',
    },
    {
      id: 'sr-2',
      prompt: 'My favourite unspoken habit of yours',
      secretMessage:
        'How you hum quietly whenever you are cooking or packing for a weekend trip.',
    },
  ],
  proposal: {
    enabled: true,
    question: 'Meera, will you marry me and write every next chapter together?',
    yesLabel: 'Yes, Forever!',
    noLabel: 'Let me think...',
    yesResponseTitle: 'She said Yes!',
    yesResponseMessage:
      'Every sunrise, monsoon drive, and celebration ahead belongs to us.',
  },
  hasPin: false,
  locked: false,
  viewCount: 1,
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [templates, setTemplates] = useState<GiftTemplate[]>(INITIAL_TEMPLATES);

  const [studioTemplate, setStudioTemplate] = useState<GiftTemplate | undefined>(undefined);
  const [studioTier, setStudioTier] = useState<PackageTier | undefined>(undefined);
  const [editingGift, setEditingGift] = useState<GiftProject | null>(null);

  const [activeGiftSlug, setActiveGiftSlug] = useState<string | null>(null);
  const [publicGift, setPublicGift] = useState<PublicGiftView | null>(null);
  const [publicGiftLoading, setPublicGiftLoading] = useState(false);
  const [publicGiftError, setPublicGiftError] = useState('');
  const [giftUnlockToken, setGiftUnlockToken] = useState<string>('');

  const loadTemplates = useCallback(() => {
    api
      .getTemplates()
      .then((res) => {
        if (Array.isArray(res.templates) && res.templates.length > 0) {
          setTemplates(res.templates);
        }
      })
      .catch(() => undefined);
  }, []);

  const loadPublicGift = useCallback(async (slug: string, unlockToken?: string) => {
    setPublicGiftLoading(true);
    setPublicGiftError('');
    try {
      const res = await api.getPublicGift(slug, unlockToken);
      setPublicGift(res.gift);
    } catch (err: any) {
      setPublicGift(null);
      setPublicGiftError(err?.message || 'Surprise link not found.');
    } finally {
      setPublicGiftLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
    const params = new URLSearchParams(window.location.search);
    const giftSlug = params.get('gift');
    if (giftSlug) {
      setActiveGiftSlug(giftSlug);
      setRoute('gift');
      loadPublicGift(giftSlug);
    }

    const onPopState = () => {
      const p = new URLSearchParams(window.location.search);
      const slug = p.get('gift');
      if (slug) {
        setActiveGiftSlug(slug);
        setRoute('gift');
        loadPublicGift(slug);
      } else {
        setActiveGiftSlug(null);
        setPublicGift(null);
        setRoute('home');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [loadTemplates, loadPublicGift]);

  const navigate = (nextRoute: AppRoute, sectionId?: string) => {
    if (nextRoute !== 'gift') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('gift')) {
        url.searchParams.delete('gift');
        window.history.pushState({}, '', url.pathname + url.search);
      }
      setActiveGiftSlug(null);
      setPublicGift(null);
    }
    if (nextRoute === 'studio' && route !== 'studio') {
      setEditingGift(null);
    }
    setRoute(nextRoute);
    if (sectionId) {
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openGiftBySlug = (slug: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('gift', slug);
    window.history.pushState({}, '', url.pathname + url.search);
    setActiveGiftSlug(slug);
    setGiftUnlockToken('');
    setRoute('gift');
    loadPublicGift(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartCreate = (tpl?: GiftTemplate, tier?: PackageTier) => {
    setEditingGift(null);
    setStudioTemplate(tpl);
    setStudioTier(tier);
    setRoute('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditGift = (gift: GiftProject) => {
    setEditingGift(gift);
    setStudioTemplate(undefined);
    setStudioTier(undefined);
    setRoute('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Public Shared Gift View (?gift=<slug>)
  if (route === 'gift') {
    if (publicGiftLoading) {
      return (
        <div className="min-h-screen bg-[#FAF7F5] flex items-center justify-center p-6">
          <p className="font-display text-2xl text-[#1C1417]">
            Opening your private surprise...
          </p>
        </div>
      );
    }
    if (publicGiftError || !publicGift) {
      return (
        <div className="min-h-screen bg-[#FAF7F5] flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#1C1417]">
            Surprise Not Found
          </h1>
          <p className="text-sm text-[#6E5A60] max-w-md">
            {publicGiftError || 'This private gift link is unavailable or has been removed.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-5 py-2.5 text-xs font-medium bg-[#9F1239] text-white rounded-lg cursor-pointer"
          >
            Explore DilSe Gifts
          </button>
        </div>
      );
    }
    return (
      <InteractiveGiftExperience
        gift={publicGift}
        onBack={() => navigate('home')}
        onUnlockPin={async (pin) => {
          if (!activeGiftSlug) return;
          const res = await api.unlockPublicGift(activeGiftSlug, pin);
          setGiftUnlockToken(res.unlockToken);
          await loadPublicGift(activeGiftSlug, res.unlockToken);
        }}
        onSubmitResponse={async (answer, note) => {
          if (!activeGiftSlug) return;
          await api.respondToGift(activeGiftSlug, { answer, note }, giftUnlockToken);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F5] text-[#1C1417] relative">
      {route === 'home' && <FloatingHeartsBackdrop />}
      <Navbar currentRoute={route} user={user} onNavigate={navigate} />

      {route === 'home' && (
        <HomePage
          templates={templates}
          onStartCreate={handleStartCreate}
          onOpenSample={() => navigate('sample')}
        />
      )}

      {route === 'sample' && (
        <InteractiveGiftExperience
          gift={SAMPLE_GIFT}
          isPreview
          onBack={() => navigate('home')}
        />
      )}

      {route === 'studio' && (
        <GiftStudio
          key={editingGift ? editingGift.id : studioTemplate?.id || 'new'}
          user={user}
          templates={templates}
          initialTemplate={studioTemplate}
          initialTier={studioTier}
          editingGift={editingGift}
          onUserAuthenticated={(u) => setUser(u)}
          onPublishedOrSaved={() => undefined}
          onOpenGiftSlug={openGiftBySlug}
        />
      )}

      {route === 'dashboard' && (
        <CustomerDashboard
          user={user}
          onUserAuthenticated={(u) => setUser(u)}
          onLogout={() => {
            setAuthToken(null);
            setUser(null);
          }}
          onCreateNew={() => handleStartCreate()}
          onEditGift={handleEditGift}
          onOpenGiftSlug={openGiftBySlug}
        />
      )}

      {route === 'admin' && (
        <AdminDashboard
          user={user}
          onAdminAuthenticated={(u) => setUser(u)}
          onLogout={() => {
            setAuthToken(null);
            setUser(null);
          }}
          onTemplatesChanged={loadTemplates}
        />
      )}
    </div>
  );
}
