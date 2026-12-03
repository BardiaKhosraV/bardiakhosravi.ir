import React from 'react';
import { UiLang } from './types';

interface RotateOverlayProps {
  lang: UiLang;
  onRequestLandscapeFullscreen: () => void;
  onDismissPortrait: () => void;
}

export const RotateOverlay: React.FC<RotateOverlayProps> = React.memo(({
  lang,
  onRequestLandscapeFullscreen,
  onDismissPortrait,
}) => {
  const isFa = lang === 'fa';
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFa ? 'چرخش صفحه به حالت افقی' : 'Rotate device to landscape'}
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center bg-[#05070d]/96 backdrop-blur-sm p-6"
    >
      <div className="w-full max-w-xs bg-[#090b12] border border-[#d4a243]/75 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.95)] flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 flex items-center justify-center text-[#d4a243]">
          <svg
            viewBox="0 0 64 64"
            className="w-14 h-14 animate-rotate-phone"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="20" y="10" width="24" height="44" rx="4" fill="#0d1322" />
            <line x1="29" y1="48" x2="35" y2="48" strokeOpacity="0.8" />
            <path d="M12 24a20 20 0 0 1 8-12" strokeOpacity="0.7" />
            <polyline points="11 19 12 25 18 24" strokeOpacity="0.7" />
          </svg>
        </div>

        <div className="space-y-1.5">
          <h2 className={`text-xl font-bold text-[#f8ecd1] ${isFa ? 'font-shahnameh' : 'font-display'}`}>
            {isFa ? 'گوشی را افقی کنید' : 'Rotate to Landscape'}
          </h2>
          <p className={`text-xs text-[#cbd5e1] leading-relaxed ${isFa ? 'font-persian-ui' : ''}`}>
            {isFa
              ? 'بازی هفت‌خوانِ رستم برای صفحهٔ افقی طراحی شده است. لطفاً گوشی را بچرخانید تا میدان نبرد و کنترل‌ها کامل نمایش داده شوند.'
              : 'Haft Khan is designed for widescreen landscape play. Please rotate your device for the full battleground and controls.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestLandscapeFullscreen}
          className={`w-full py-2.5 px-4 bg-[#d4a243] hover:bg-[#eab64d] text-[#07080d] font-bold text-xs cursor-pointer transition-colors ${
            isFa ? 'font-persian-ui text-sm' : 'tracking-wider uppercase'
          }`}
        >
          {isFa ? 'تمام‌صفحه و حالت افقی' : 'Fullscreen Landscape'}
        </button>

        <button
          type="button"
          onClick={onDismissPortrait}
          className="text-[11px] text-[#94a3b8] hover:text-[#e2e8f0] underline underline-offset-4 cursor-pointer"
        >
          {isFa ? 'فعلاً در حالت عمودی ادامه بده' : 'Continue in portrait anyway'}
        </button>
      </div>
    </div>
  );
});
