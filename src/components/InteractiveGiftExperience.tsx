import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Heart,
  Lock,
  Music,
  Pause,
  Play,
  Sparkles,
  VolumeX,
  X,
} from 'lucide-react';
import { THEME_OPTIONS } from '../data/catalog';
import { romanticAudio } from '../lib/audioSynth';
import type { PublicGiftView } from '../types';

interface InteractiveGiftExperienceProps {
  gift: PublicGiftView;
  isPreview?: boolean;
  onUnlockPin?: (pin: string) => Promise<void>;
  onSubmitResponse?: (answer: 'yes' | 'no', note?: string) => Promise<void>;
  onBack?: () => void;
}

export const InteractiveGiftExperience: React.FC<InteractiveGiftExperienceProps> = ({
  gift,
  isPreview = false,
  onUnlockPin,
  onSubmitResponse,
  onBack,
}) => {
  const theme = THEME_OPTIONS[gift.theme] || THEME_OPTIONS['crimson-ivory'];
  const isDarkTheme = gift.theme === 'midnight-rose';

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [isOpened, setIsOpened] = useState(false);
  const [countdownStep, setCountdownStep] = useState<number | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const [noDodgeCount, setNoDodgeCount] = useState(0);
  const [answered, setAnswered] = useState<'yes' | 'no' | undefined>(
    gift.proposal.recipientAnswer
  );
  const [replyNote, setReplyNote] = useState(gift.proposal.recipientNote || '');
  const [replySaved, setReplySaved] = useState(false);
  const [savingReply, setSavingReply] = useState(false);

  useEffect(() => {
    return () => {
      romanticAudio.stop();
    };
  }, []);

  const fireHeartConfetti = () => {
    const colors = ['#9F1239', '#E11D48', '#D97706', '#FDA4AF', '#FFF1F2'];
    confetti({
      particleCount: 75,
      spread: 70,
      origin: { y: 0.62 },
      colors,
    });
    setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 55,
        origin: { x: 0.15, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 55,
        origin: { x: 0.85, y: 0.65 },
        colors,
      });
    }, 220);
  };

  const triggerOpen = () => {
    if (gift.openingAnimation === 'starlight-countdown' && countdownStep === null) {
      setCountdownStep(3);
      let current = 3;
      const timer = window.setInterval(() => {
        current -= 1;
        if (current <= 0) {
          window.clearInterval(timer);
          setCountdownStep(null);
          setIsOpened(true);
          fireHeartConfetti();
          if (gift.musicTrack !== 'none') {
            romanticAudio.start(gift.musicTrack, gift.customMusicUrl);
            setMusicPlaying(true);
          }
        } else {
          setCountdownStep(current);
        }
      }, 650);
      return;
    }

    setIsOpened(true);
    fireHeartConfetti();
    if (gift.musicTrack !== 'none') {
      romanticAudio.start(gift.musicTrack, gift.customMusicUrl);
      setMusicPlaying(true);
    }
  };

  const toggleMusic = () => {
    if (musicPlaying) {
      romanticAudio.stop();
      setMusicPlaying(false);
    } else if (gift.musicTrack !== 'none') {
      romanticAudio.start(gift.musicTrack, gift.customMusicUrl);
      setMusicPlaying(true);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUnlockPin) return;
    setPinError('');
    setUnlocking(true);
    try {
      await onUnlockPin(pinInput.trim());
    } catch (err: any) {
      setPinError(err?.message || 'Incorrect PIN.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleProposalAnswer = async (ans: 'yes' | 'no') => {
    setAnswered(ans);
    if (ans === 'yes') {
      fireHeartConfetti();
    }
    if (onSubmitResponse && !isPreview) {
      try {
        await onSubmitResponse(ans, replyNote);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleSaveReplyNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyNote.trim()) return;
    setSavingReply(true);
    try {
      if (onSubmitResponse && !isPreview) {
        await onSubmitResponse(answered || 'yes', replyNote.trim());
      }
      setReplySaved(true);
    } finally {
      setSavingReply(false);
    }
  };

  const dodgePrompts = [
    gift.proposal.noLabel || 'Let me think...',
    'Wait, look at our photos first!',
    'Are you completely sure?',
    'Think about our chai dates!',
    'Okay, my heart only accepts Yes',
  ];

  // 1. PIN Locked Screen
  if (gift.locked) {
    return (
      <div className={`min-h-[82vh] ${theme.canvasBg} ${theme.textPrimary} flex items-center justify-center p-4`}>
        <div className={`max-w-md w-full ${theme.surfaceBg} border ${theme.borderColor} rounded-xl p-8 text-center shadow-sm`}>
          <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-[#E8DAD6] flex items-center justify-center">
            <Lock className={`w-5 h-5 ${theme.accentText}`} />
          </div>
          <p className={`text-xs font-medium ${theme.textMuted} mb-1`}>
            Private Surprise for {gift.recipientName}
          </p>
          <h2 className="font-display text-3xl font-semibold mb-2">
            Enter Your Secret PIN
          </h2>
          <p className={`text-sm ${theme.textMuted} mb-6`}>
            {gift.senderName} locked this keepsake with a private passcode so only you can view it.
          </p>
          <form onSubmit={handlePinSubmit} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter 4–6 digit PIN"
              aria-label="Gift access PIN"
              className={`w-full text-center font-mono-tabular text-lg tracking-widest px-4 py-3 rounded-lg border ${theme.borderColor} bg-transparent focus:outline-2 focus:outline-[#9F1239]`}
            />
            {pinError && (
              <p className="text-xs text-red-600 font-medium">{pinError}</p>
            )}
            <button
              type="submit"
              disabled={unlocking || pinInput.trim().length < 4}
              className={`w-full py-3 rounded-lg text-sm font-medium text-white ${theme.accentBg} hover:opacity-95 disabled:opacity-50 cursor-pointer`}
            >
              {unlocking ? 'Verifying...' : 'Unlock My Surprise'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-[85vh] ${theme.canvasBg} ${theme.textPrimary} relative overflow-x-hidden`}>
      {/* Floating Control Strip */}
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between gap-4 relative z-20">
        {onBack ? (
          <button
            type="button"
            onClick={() => {
              romanticAudio.stop();
              onBack();
            }}
            className={`inline-flex items-center gap-2 text-xs sm:text-sm font-medium ${theme.textMuted} hover:underline cursor-pointer whitespace-nowrap`}
          >
            <ArrowLeft className="w-4 h-4" />
            {isPreview ? 'Back to Editor' : 'Return to DilSe'}
          </button>
        ) : (
          <span className={`text-xs ${theme.textMuted}`}>
            {isPreview ? 'Live Interactive Preview' : `Crafted with DilSe`}
          </span>
        )}

        {gift.musicTrack !== 'none' && isOpened && (
          <button
            type="button"
            onClick={toggleMusic}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border ${theme.borderColor} ${theme.surfaceBg} cursor-pointer whitespace-nowrap`}
          >
            {musicPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause Melody
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Play Melody
              </>
            )}
          </button>
        )}
      </div>

      {/* Stage 1: Unopened Surprise Animation Stage */}
      <AnimatePresence mode="wait">
        {!isOpened ? (
          <motion.div
            key="closed-stage"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.35 }}
            className="max-w-xl mx-auto px-4 py-14 sm:py-20 text-center"
          >
            <p className={`text-xs font-medium ${theme.textMuted} mb-3`}>
              {gift.occasionTitle} · For {gift.recipientName}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-tight mb-8 text-balance">
              {gift.senderName} sent you a private surprise
            </h1>

            {/* Visual Stage matching chosen openingAnimation */}
            <div
              className={`relative mx-auto max-w-md ${theme.surfaceBg} border ${theme.borderColor} rounded-xl p-8 sm:p-10 shadow-sm mb-8`}
            >
              {gift.openingAnimation === 'wax-envelope' && (
                <div className="space-y-6">
                  <div className="mx-auto w-60 h-38 relative border border-[#D8C6C0] rounded-lg bg-[#FAF5F0] shadow-inner flex items-center justify-center overflow-hidden">
                    <div
                      className="absolute inset-x-0 top-0 h-20 border-b border-[#D8C6C0]"
                      style={{
                        clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                        backgroundColor: '#F3EAE3',
                      }}
                    />
                    <div className="relative z-10 w-14 h-14 rounded-full bg-[#9F1239] text-white flex items-center justify-center shadow-md border-2 border-[#C2843C]/60">
                      <Heart className="w-6 h-6 fill-current" />
                    </div>
                  </div>
                  <p className={`text-sm ${theme.textMuted}`}>
                    Tap below to break the crimson wax seal and unfold your letter.
                  </p>
                </div>
              )}

              {gift.openingAnimation === 'velvet-giftbox' && (
                <div className="space-y-6">
                  <div className="mx-auto w-48 h-40 relative flex flex-col items-center justify-end">
                    <div className="w-44 h-10 bg-[#881337] rounded-t-md border-b-2 border-[#D97706] relative flex items-center justify-center">
                      <div className="w-8 h-full bg-[#D97706]/85" />
                    </div>
                    <div className="w-40 h-24 bg-[#9F1239] rounded-b-md relative flex items-center justify-center">
                      <div className="w-8 h-full bg-[#D97706]/85" />
                    </div>
                  </div>
                  <p className={`text-sm ${theme.textMuted}`}>
                    Untie the gold silk ribbon to lift the velvet keepsake lid.
                  </p>
                </div>
              )}

              {gift.openingAnimation === 'curtain-reveal' && (
                <div className="space-y-6">
                  <div className="mx-auto w-56 h-36 rounded-t-full border border-[#D4B483] bg-gradient-to-b from-[#9F1239]/90 to-[#4C0519] flex items-center justify-center text-white relative overflow-hidden">
                    <div className="absolute inset-y-0 left-0 w-1/2 border-r border-[#FDE68A]/30 bg-black/10" />
                    <Sparkles className="w-8 h-8 text-[#FDE68A] relative z-10" />
                  </div>
                  <p className={`text-sm ${theme.textMuted}`}>
                    Part the palace curtains to step inside your curated memories.
                  </p>
                </div>
              )}

              {gift.openingAnimation === 'starlight-countdown' && (
                <div className="space-y-6">
                  <div className="mx-auto w-28 h-28 rounded-full border-2 border-[#C2843C]/60 flex items-center justify-center">
                    <span className="font-display text-5xl font-semibold">
                      {countdownStep !== null ? countdownStep : '3'}
                    </span>
                  </div>
                  <p className={`text-sm ${theme.textMuted}`}>
                    {countdownStep !== null
                      ? 'Hold your breath...'
                      : 'Start the 3-second heartbeat countdown to reveal.'}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={triggerOpen}
                disabled={countdownStep !== null}
                className={`mt-6 w-full py-3.5 px-6 rounded-lg text-sm font-medium text-white ${theme.accentBg} hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60`}
              >
                {countdownStep !== null
                  ? `Revealing in ${countdownStep}...`
                  : gift.openingAnimation === 'wax-envelope'
                  ? 'Break Seal & Open Letter'
                  : gift.openingAnimation === 'velvet-giftbox'
                  ? 'Untie Ribbon & Open Box'
                  : gift.openingAnimation === 'curtain-reveal'
                  ? 'Part Curtains & Reveal'
                  : 'Begin Surprise Countdown'}
              </button>
            </div>

            {gift.musicTrack !== 'none' && (
              <p className={`inline-flex items-center gap-1.5 text-xs ${theme.textMuted}`}>
                <Music className="w-3.5 h-3.5" />
                Includes a personalized background melody
              </p>
            )}
          </motion.div>
        ) : (
          /* Stage 2: Full Interactive Revealed Gift */
          <motion.div
            key="opened-stage"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-[920px] mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-14"
          >
            {/* Hero Dedication */}
            <section className="text-center max-w-2xl mx-auto pt-4">
              <p className={`text-xs font-medium ${theme.accentText} mb-2`}>
                {gift.occasionTitle} · From {gift.senderName} to {gift.recipientName}
              </p>
              <h1 className="font-display text-4xl sm:text-6xl font-semibold leading-[1.08] text-balance mb-4">
                {gift.heroHeadline}
              </h1>
              <div className={`w-16 h-px mx-auto ${isDarkTheme ? 'bg-[#5B3D47]' : 'bg-[#D6C2BC]'}`} />
            </section>

            {/* Love Letter Stationery Card */}
            {gift.loveLetter && (
              <section
                className={`${theme.surfaceBg} border ${theme.borderColor} rounded-xl p-7 sm:p-12 shadow-sm`}
              >
                <p className={`text-xs font-medium ${theme.textMuted} mb-4`}>
                  Dearest {gift.recipientName},
                </p>
                <div className="font-display text-xl sm:text-2xl leading-relaxed whitespace-pre-line">
                  {gift.loveLetter}
                </div>
                <p className={`mt-8 font-display text-xl italic ${theme.accentText}`}>
                  Forever yours, {gift.senderName}
                </p>
              </section>
            )}

            {/* Memory Gallery & Videos */}
            {(gift.photos.length > 0 || gift.videos.length > 0) && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <p className={`text-xs font-medium ${theme.textMuted} mb-1`}>
                      Memory Timeline
                    </p>
                    <h2 className="font-display text-3xl font-semibold">
                      Moments We Cherish
                    </h2>
                  </div>
                  <p className={`text-xs ${theme.textMuted} font-mono-tabular`}>
                    {gift.photos.length} Photos
                    {gift.videos.length > 0 ? ` · ${gift.videos.length} Video` : ''}
                  </p>
                </div>

                {gift.photos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {gift.photos.map((photo, idx) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setLightboxUrl(photo.url)}
                        className={`text-left group ${theme.surfaceBg} border ${theme.borderColor} rounded-xl overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer`}
                      >
                        <div className="aspect-[4/3] bg-[#EAE0DC] overflow-hidden relative">
                          <img
                            src={photo.url}
                            alt={photo.caption || `Memory ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          />
                        </div>
                        {(photo.dateLabel || photo.caption) && (
                          <div className="p-4">
                            {photo.dateLabel && (
                              <p className={`text-xs font-mono-tabular ${theme.accentText} mb-1`}>
                                {photo.dateLabel}
                              </p>
                            )}
                            {photo.caption && (
                              <p className="text-sm leading-snug">{photo.caption}</p>
                            )}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {gift.videos.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    {gift.videos.map((vid, idx) => (
                      <div
                        key={vid.id}
                        className={`${theme.surfaceBg} border ${theme.borderColor} rounded-xl overflow-hidden p-3`}
                      >
                        <video
                          src={vid.url}
                          controls
                          playsInline
                          className="w-full aspect-video rounded-lg bg-black"
                        />
                        <p className={`mt-2.5 px-1 text-sm ${theme.textMuted}`}>
                          {vid.caption || `Personal Video Message ${idx + 1}`}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Click-to-Reveal Secret Notes */}
            {gift.revealNotes.length > 0 && (
              <section className="space-y-6">
                <div>
                  <p className={`text-xs font-medium ${theme.textMuted} mb-1`}>
                    Interactive Keepsakes
                  </p>
                  <h2 className="font-display text-3xl font-semibold">
                    Tap Each Envelope to Reveal
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {gift.revealNotes.map((note, idx) => {
                    const open = Boolean(revealedIds[note.id]);
                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() =>
                          setRevealedIds((prev) => ({
                            ...prev,
                            [note.id]: !prev[note.id],
                          }))
                        }
                        className={`text-left p-6 rounded-xl border transition-all duration-150 cursor-pointer ${
                          open
                            ? `${theme.surfaceBg} ${theme.borderColor}`
                            : `${theme.surfaceBg} ${theme.borderColor} hover:border-[#9F1239]`
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`text-xs font-mono-tabular ${theme.accentText}`}>
                            0{idx + 1}. {open ? 'Opened' : 'Tap to reveal'}
                          </span>
                          <Heart
                            className={`w-4 h-4 ${
                              open ? `${theme.accentText} fill-current` : theme.textMuted
                            }`}
                          />
                        </div>
                        <p className="font-medium text-sm mb-2">{note.prompt}</p>
                        {open ? (
                          <p className={`text-sm leading-relaxed ${theme.textMuted} pt-2 border-t ${theme.borderColor}`}>
                            {note.secretMessage}
                          </p>
                        ) : (
                          <p className={`text-xs ${theme.textMuted}`}>
                            Sealed message waiting for your tap
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Interactive Proposal / Surprise Question */}
            {gift.proposal.enabled && (
              <section
                className={`${theme.surfaceBg} border ${theme.borderColor} rounded-xl p-8 sm:p-12 text-center shadow-sm`}
              >
                {answered !== 'yes' ? (
                  <div className="max-w-lg mx-auto">
                    <p className={`text-xs font-medium ${theme.accentText} mb-2`}>
                      One Last Question
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-6 text-balance">
                      {gift.proposal.question}
                    </h2>
                    <div className="flex flex-wrap items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleProposalAnswer('yes')}
                        className={`px-7 py-3.5 rounded-lg text-sm font-medium text-white ${theme.accentBg} hover:opacity-95 cursor-pointer whitespace-nowrap`}
                      >
                        {gift.proposal.yesLabel || 'Yes, Forever!'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (noDodgeCount < 4) {
                            setNoDodgeCount((c) => c + 1);
                          } else {
                            handleProposalAnswer('no');
                          }
                        }}
                        className={`px-6 py-3.5 rounded-lg text-sm font-medium border ${theme.borderColor} hover:bg-black/5 cursor-pointer whitespace-nowrap transition-transform duration-150`}
                        style={{
                          transform:
                            noDodgeCount > 0 && noDodgeCount < 4
                              ? `translate(${(noDodgeCount % 2 === 0 ? 1 : -1) * 18}px, ${
                                  noDodgeCount * -4
                                }px)`
                              : undefined,
                        }}
                      >
                        {dodgePrompts[Math.min(noDodgeCount, dodgePrompts.length - 1)]}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-lg mx-auto space-y-4">
                    <div className={`w-12 h-12 mx-auto rounded-full ${theme.accentBg} text-white flex items-center justify-center`}>
                      <Heart className="w-6 h-6 fill-current" />
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                      {gift.proposal.yesResponseTitle}
                    </h2>
                    <p className={`text-base ${theme.textMuted}`}>
                      {gift.proposal.yesResponseMessage}
                    </p>

                    {/* Optional Reply Note back to Sender */}
                    {!isPreview && (
                      <form onSubmit={handleSaveReplyNote} className="pt-4 space-y-3 text-left">
                        <label className={`block text-xs font-medium ${theme.textMuted}`}>
                          Send a short note back to {gift.senderName} (saved in their dashboard)
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={replyNote}
                            onChange={(e) => setReplyNote(e.target.value)}
                            placeholder="Write your reaction here..."
                            className={`flex-1 px-3.5 py-2.5 text-sm rounded-lg border ${theme.borderColor} bg-transparent`}
                          />
                          <button
                            type="submit"
                            disabled={savingReply || !replyNote.trim()}
                            className={`px-4 py-2.5 rounded-lg text-xs font-medium text-white ${theme.accentBg} cursor-pointer whitespace-nowrap disabled:opacity-50`}
                          >
                            {replySaved ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Sent
                              </span>
                            ) : savingReply ? (
                              'Sending...'
                            ) : (
                              'Send Reply'
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Quiet Audio Mute/Footer */}
            <footer className={`pt-6 border-t ${theme.borderColor} flex items-center justify-between text-xs ${theme.textMuted}`}>
              <span>DilSe Private Keepsake</span>
              {musicPlaying && (
                <button
                  type="button"
                  onClick={toggleMusic}
                  className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <VolumeX className="w-3.5 h-3.5" /> Mute Audio
                </button>
              )}
            </footer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close photo preview"
            className="absolute top-4 right-4 p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Enlarged memory"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
};
