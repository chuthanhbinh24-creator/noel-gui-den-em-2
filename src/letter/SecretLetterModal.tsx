import React, { useRef, useState } from 'react';
import { ArrowDown, ExternalLink, Link2, Sparkles, X } from 'lucide-react';
import { GIFT_LINK, normalizeSafeExternalUrl } from '../config/mediaLinks';
import { SECRET_LETTER } from './thu';

interface SecretLetterModalProps {
  open: boolean;
  onClose: () => void;
}

export const SecretLetterModal: React.FC<SecretLetterModalProps> = React.memo(({
  open,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);

  if (!open) return null;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 28;
    if (atBottom && !scrolledToBottom) {
      setScrolledToBottom(true);
    }
  };

  const safeGiftUrl = normalizeSafeExternalUrl(GIFT_LINK.url);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-letter-title"
    >
      <div className="relative w-full max-w-[560px] rounded-2xl border border-amber-300/35 bg-[#fbf5e6] text-stone-800 shadow-2xl overflow-hidden">
        {/* Top Crimson Wax Seal Header */}
        <div className="flex items-center justify-between border-b border-amber-900/15 bg-[#f4ead2] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-800 text-amber-200 shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="secret-letter-title"
                className="text-xl font-bold text-red-950"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {SECRET_LETTER.title}
              </h2>
              <p className="text-xs text-stone-600">{SECRET_LETTER.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bức thư"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-600 hover:bg-amber-900/10 hover:text-stone-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Letter Content */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="letter-scroll max-h-[68vh] overflow-y-auto px-7 py-6 space-y-5"
        >
          <div className="space-y-3">
            <p
              className="text-lg italic font-semibold text-red-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {SECRET_LETTER.greeting}
            </p>

            {SECRET_LETTER.paragraphs.map((paragraph, index) => (
              <p key={index} className="text-[15px] leading-7 text-stone-700">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="pt-2 text-right">
            <p className="text-xs text-stone-500">{SECRET_LETTER.closingLabel}</p>
            <p
              className="mt-0.5 text-xl font-bold italic text-red-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {SECRET_LETTER.sender}
            </p>
          </div>

          {!scrolledToBottom && (
            <div className="flex items-center justify-center gap-2 py-2 text-xs font-medium text-amber-800">
              <ArrowDown className="h-3.5 w-3.5" />
              <span>Lướt xuống dưới để mở liên kết đặc biệt ở tab khác</span>
            </div>
          )}

          <div
            className={`mt-4 rounded-xl border p-5 transition-all duration-500 ${
              scrolledToBottom
                ? 'border-red-800/40 bg-gradient-to-br from-red-900 to-amber-900 text-amber-50 shadow-lg'
                : 'border-amber-900/20 bg-[#efe3c6] text-stone-800'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold opacity-90">
                <Link2 className="h-4 w-4" />
                <span>{GIFT_LINK.sectionLabel}</span>
              </div>
              <h4
                className="text-xl font-bold"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {GIFT_LINK.title}
              </h4>
              <p className="text-xs opacity-85 leading-relaxed">
                {scrolledToBottom
                  ? GIFT_LINK.hintUnlocked
                  : GIFT_LINK.hintLocked}
              </p>
            </div>

            {safeGiftUrl ? (
              <a
                href={safeGiftUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                  scrolledToBottom
                    ? 'bg-amber-400 text-stone-950 hover:bg-amber-300 shadow-md'
                    : 'bg-red-800 text-amber-50 hover:bg-red-700'
                }`}
              >
                <span>{GIFT_LINK.buttonLabel}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <div className="mt-4 flex w-full items-center justify-center rounded-xl border border-amber-900/20 bg-black/5 px-4 py-3 text-xs font-medium opacity-75">
                Chưa gắn đường link hợp lệ trong src/config/mediaLinks.ts
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
