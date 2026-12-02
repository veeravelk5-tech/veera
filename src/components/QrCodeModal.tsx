import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';

interface QrCodeModalProps {
  title: string;
  recipientName: string;
  senderName: string;
  shareSlug: string;
  hasPin: boolean;
  onClose: () => void;
  onOpenGift: (slug: string) => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({
  title,
  recipientName,
  senderName,
  shareSlug,
  hasPin,
  onClose,
  onOpenGift,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/?gift=${encodeURIComponent(shareSlug)}`;
  const whatsappText = encodeURIComponent(
    `Hi ${recipientName}, I created a special DilSe surprise for you. Open it here: ${shareUrl}`
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: '#1C1417',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback selection ignored cleanly
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share Private Gift Link and QR Code"
      className="fixed inset-0 z-50 bg-[#1C1417]/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E8DAD6] rounded-xl max-w-md w-full p-6 sm:p-8 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share dialog"
          className="absolute top-4 right-4 p-2 rounded-lg text-[#6E5A60] hover:text-[#1C1417] hover:bg-[#FAF7F5] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-medium text-[#9F1239] mb-1">
          Private Surprise Ready {hasPin ? '· PIN Protected' : '· Direct Private URL'}
        </p>
        <h3 className="font-display text-2xl font-semibold text-[#1C1417] mb-1">
          {title}
        </h3>
        <p className="text-sm text-[#6E5A60] mb-5">
          For {recipientName} · Crafted by {senderName}
        </p>

        {/* Printable QR Card */}
        <div className="bg-[#FAF7F5] border border-[#E8DAD6] rounded-lg p-5 flex flex-col items-center text-center mb-5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR code for ${recipientName}'s gift`}
              className="w-44 h-44 rounded-md border border-[#E8DAD6] bg-white p-2"
            />
          ) : (
            <div className="w-44 h-44 flex items-center justify-center text-xs text-[#6E5A60]">
              Generating QR...
            </div>
          )}
          <p className="mt-3 text-xs text-[#6E5A60]">
            Scan with any phone camera to reveal the surprise
          </p>
        </div>

        {/* Copy URL field */}
        <div className="flex items-center gap-2 mb-4">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Private gift URL"
            className="flex-1 text-xs font-mono-tabular bg-[#FAF7F5] border border-[#E8DAD6] rounded-lg px-3 py-2.5 text-[#1C1417] truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium bg-[#1C1417] text-white rounded-lg hover:bg-[#34262B] cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`dilse-qr-${shareSlug}.png`}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-[#E8DAD6] rounded-lg text-[#1C1417] hover:bg-[#FAF7F5] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Save QR
            </a>
          )}
          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium border border-[#E8DAD6] rounded-lg text-[#1C1417] hover:bg-[#FAF7F5] whitespace-nowrap"
          >
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => onOpenGift(shareSlug)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-[#9F1239] text-white rounded-lg hover:bg-[#881337] cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Gift
          </button>
        </div>
      </div>
    </div>
  );
};
