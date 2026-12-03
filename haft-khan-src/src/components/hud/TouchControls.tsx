import React from 'react';
import { TouchAction, UiLang } from './types';

interface LeftDpadProps {
  lang: UiLang;
  onTouchControl: (action: TouchAction, pressed: boolean) => void;
}

interface RightActionPadProps {
  lang: UiLang;
  flasks: number;
  spiritReady: boolean;
  onTouchControl: (action: TouchAction, pressed: boolean) => void;
}

function makeHoldHandlers(
  action: 'left' | 'right' | 'jump',
  onTouchControl: (action: TouchAction, pressed: boolean) => void
) {
  return {
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
      onTouchControl(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onTouchControl(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onTouchControl(action, false);
    },
    onLostPointerCapture: () => {
      onTouchControl(action, false);
    },
  };
}

function makeTapHandlers(
  action: 'attack' | 'mythic' | 'dodge' | 'flask',
  onTouchControl: (action: TouchAction, pressed: boolean) => void
) {
  return {
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onTouchControl(action, true);
    },
  };
}

export const TouchLeftDpad: React.FC<LeftDpadProps> = React.memo(({ lang, onTouchControl }) => {
  const isFa = lang === 'fa';
  return (
    <div className="flex items-center gap-2.5 pointer-events-auto opacity-80">
      <button
        type="button"
        aria-label={isFa ? 'حرکت به چپ' : 'Move Left'}
        {...makeHoldHandlers('left', onTouchControl)}
        className="touch-btn touch-btn-md w-10 h-10 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/35 active:scale-95 border border-[#d4a243]/50 text-[#f8ecd1] text-sm flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M15.5 5.5 9 12l6.5 6.5V5.5Z" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={isFa ? 'حرکت به راست' : 'Move Right'}
        {...makeHoldHandlers('right', onTouchControl)}
        className="touch-btn touch-btn-md w-10 h-10 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/35 active:scale-95 border border-[#d4a243]/50 text-[#f8ecd1] text-sm flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
          <path d="M8.5 5.5 15 12l-6.5 6.5V5.5Z" />
        </svg>
      </button>
    </div>
  );
});

export const TouchRightActionPad: React.FC<RightActionPadProps> = React.memo(({
  lang,
  flasks,
  spiritReady,
  onTouchControl,
}) => {
  const isFa = lang === 'fa';
  return (
    <div className="flex flex-col items-end gap-3 pointer-events-auto opacity-80">
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label={isFa ? 'جام انار' : 'Pomegranate Flask'}
          {...makeTapHandlers('flask', onTouchControl)}
          className={`touch-btn touch-btn-sm w-7 h-7 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#be123c]/45 active:scale-95 border text-[9px] font-bold flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform ${
            flasks > 0
              ? 'border-[#be123c]/75 text-[#fda4af]'
              : 'border-[#475569]/45 text-[#94a3b8]/50'
          }`}
        >
          <span>{isFa ? 'انار' : 'Q'}</span>
          <span className="absolute -top-1 -right-1 min-w-[13px] h-[13px] px-0.5 rounded-full bg-[#090b12] border border-[#be123c]/75 text-[8px] font-mono-num text-[#fda4af] flex items-center justify-center leading-none">
            {flasks}
          </span>
        </button>
        <button
          type="button"
          aria-label={isFa ? 'گریز' : 'Dodge'}
          {...makeTapHandlers('dodge', onTouchControl)}
          className="touch-btn touch-btn-sm w-7 h-7 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/35 active:scale-95 border border-[#94a3b8]/55 text-[#e2e8f0] text-[9px] font-bold flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform"
        >
          {isFa ? 'گریز' : '»'}
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={isFa ? 'فن اساطیری' : 'Mythic Skill'}
          {...makeTapHandlers('mythic', onTouchControl)}
          className={`touch-btn touch-btn-md w-9 h-9 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#25b0c4]/40 active:scale-95 border text-[10px] font-bold flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform ${
            spiritReady
              ? 'border-[#67e8f9]/85 text-[#67e8f9] shadow-[0_0_10px_rgba(37,176,196,0.45)]'
              : 'border-[#25b0c4]/45 text-[#67e8f9]/65'
          }`}
        >
          {isFa ? 'فن' : 'K'}
        </button>
        <button
          type="button"
          aria-label={isFa ? 'ضربه گرز' : 'Attack'}
          {...makeTapHandlers('attack', onTouchControl)}
          className="touch-btn touch-btn-md w-9 h-9 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/40 active:scale-95 border border-[#d4a243]/75 text-[#fde68a] text-[10px] font-bold flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
        >
          {isFa ? 'گرز' : 'J'}
        </button>
        <button
          type="button"
          aria-label={isFa ? 'پرش' : 'Jump'}
          {...makeHoldHandlers('jump', onTouchControl)}
          className="touch-btn touch-btn-md w-10 h-10 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/40 active:scale-95 border border-[#d4a243]/80 text-[#f8ecd1] text-[10px] font-bold flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
        >
          {isFa ? 'پرش' : '▲'}
        </button>
      </div>
    </div>
  );
});
