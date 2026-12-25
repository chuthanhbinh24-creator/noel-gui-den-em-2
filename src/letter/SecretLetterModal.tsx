import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { SECRET_LETTER } from './thu';

interface SecretLetterModalProps {
  open: boolean;
  onClose: () => void;
}

export const SecretLetterModal: React.FC<SecretLetterModalProps> = React.memo(({
  open,
  onClose,
}) => {
  if (!open) return null;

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
        <div className="letter-scroll max-h-[68vh] overflow-y-auto px-7 py-6 space-y-5">
          <div className="space-y-3">
            <p
              className="text-lg italic font-semibold text-red-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {SECRET_LETTER.greeting}
            </p>

            {SECRET_LETTER.paragraphs.map((paragraph, index) =>
              paragraph === '' ? (
                <div key={index} className="h-2" aria-hidden="true" />
              ) : (
                <p key={index} className="text-[15px] leading-7 text-stone-700">
                  {paragraph}
                </p>
              ),
            )}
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
        </div>
      </div>
    </div>
  );
});
