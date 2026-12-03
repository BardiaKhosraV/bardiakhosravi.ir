import React, { useRef, useState, useCallback } from 'react';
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

/**
 * Unified slide-friendly directional pad.
 * Sliding the left thumb across the pill switches between Left / Neutral / Right
 * instantaneously without lifting the finger, with zero backdrop-blur GPU overhead.
 */
export const TouchLeftDpad: React.FC<LeftDpadProps> = React.memo(({ lang, onTouchControl }) => {
  const isFa = lang === 'fa';
  const padRef = useRef<HTMLDivElement | null>(null);
  const activeTouchIdRef = useRef<number | null>(null);
  const activeDirRef = useRef<'left' | 'right' | null>(null);
  const [activeDir, setActiveDir] = useState<'left' | 'right' | null>(null);

  const applyDirection = useCallback(
    (next: 'left' | 'right' | null) => {
      const prev = activeDirRef.current;
      if (prev === next) return;
      if (prev) onTouchControl(prev, false);
      if (next) onTouchControl(next, true);
      activeDirRef.current = next;
      setActiveDir(next);
    },
    [onTouchControl]
  );

  const resolveDirection = useCallback((clientX: number): 'left' | 'right' | null => {
    const el = padRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const rel = (clientX - rect.left) / Math.max(1, rect.width);
    if (rel < 0.44) return 'left';
    if (rel > 0.56) return 'right';
    return null;
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const t = e.changedTouches[0];
      if (!t) return;
      activeTouchIdRef.current = t.identifier;
      applyDirection(resolveDirection(t.clientX));
    },
    [applyDirection, resolveDirection]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = activeTouchIdRef.current;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (targetId === null || t.identifier === targetId) {
          activeTouchIdRef.current = t.identifier;
          applyDirection(resolveDirection(t.clientX));
          return;
        }
      }
    },
    [applyDirection, resolveDirection]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = activeTouchIdRef.current;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (targetId === null || e.changedTouches[i].identifier === targetId) {
          activeTouchIdRef.current = null;
          applyDirection(null);
          return;
        }
      }
    },
    [applyDirection]
  );

  return (
    <div
      ref={padRef}
      role="group"
      aria-label={isFa ? 'کنترل حرکت چپ و راست' : 'Directional Pad'}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="touch-dpad pointer-events-auto flex items-center justify-between w-[104px] h-[44px] px-1.5 rounded-full bg-[#090b12]/72 border border-[#d4a243]/45 shadow-[0_3px_12px_rgba(0,0,0,0.55)] select-none touch-none"
    >
      <div
        aria-hidden="true"
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-75 ${
          activeDir === 'left'
            ? 'bg-[#d4a243]/35 text-[#fef08a] scale-95'
            : 'text-[#f8ecd1]/80'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </div>

      <span aria-hidden="true" className="w-1 h-4 rounded-full bg-[#d4a243]/25" />

      <div
        aria-hidden="true"
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-75 ${
          activeDir === 'right'
            ? 'bg-[#d4a243]/35 text-[#fef08a] scale-95'
            : 'text-[#f8ecd1]/80'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </div>
    </div>
  );
});

interface ActionButtonProps {
  label: string;
  sizeClass: string;
  hitClass: 'touch-btn-sm' | 'touch-btn-md';
  toneClass: string;
  activeClass: string;
  hold?: boolean;
  onPress: (pressed: boolean) => void;
  children: React.ReactNode;
}

const IconActionButton: React.FC<ActionButtonProps> = React.memo(({
  label,
  sizeClass,
  hitClass,
  toneClass,
  activeClass,
  hold = false,
  onPress,
  children,
}) => {
  const [pressed, setPressed] = useState(false);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setPressed(true);
      onPress(true);
    },
    [onPress]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setPressed(false);
      if (hold) onPress(false);
    },
    [hold, onPress]
  );

  return (
    <button
      type="button"
      aria-label={label}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={`touch-btn ${hitClass} ${sizeClass} rounded-full border flex items-center justify-center shadow-[0_3px_10px_rgba(0,0,0,0.55)] select-none touch-none ${
        pressed ? `${activeClass} scale-92` : toneClass
      }`}
    >
      {children}
    </button>
  );
});

/**
 * Ergonomic right-thumb icon cluster (zero text, zero backdrop-blur).
 * Primary arc: Mythic Star (K), Gorz Mace (J), Leap Arrow (Jump).
 * Secondary top row: Pomegranate Flask (Q) + Dash Dodge (Shift).
 */
export const TouchRightActionPad: React.FC<RightActionPadProps> = React.memo(({
  lang,
  flasks,
  spiritReady,
  onTouchControl,
}) => {
  const isFa = lang === 'fa';

  const onFlask = useCallback((p: boolean) => onTouchControl('flask', p), [onTouchControl]);
  const onDodge = useCallback((p: boolean) => onTouchControl('dodge', p), [onTouchControl]);
  const onMythic = useCallback((p: boolean) => onTouchControl('mythic', p), [onTouchControl]);
  const onAttack = useCallback((p: boolean) => onTouchControl('attack', p), [onTouchControl]);
  const onJump = useCallback((p: boolean) => onTouchControl('jump', p), [onTouchControl]);

  return (
    <div className="flex flex-col items-end gap-3 pointer-events-auto select-none">
      {/* Upper secondary row: Flask + Dodge */}
      <div className="flex items-center gap-4 pr-1">
        <IconActionButton
          label={isFa ? 'جام انار' : 'Pomegranate Flask'}
          sizeClass="w-8 h-8"
          hitClass="touch-btn-sm"
          toneClass={
            flasks > 0
              ? 'bg-[#090b12]/72 border-[#be123c]/75 text-[#fda4af]'
              : 'bg-[#090b12]/50 border-[#475569]/40 text-[#94a3b8]/45'
          }
          activeClass="bg-[#be123c]/45 border-[#fda4af] text-white"
          onPress={onFlask}
        >
          {/* Pomegranate / Elixir Icon */}
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.5 4.5 11 6.5h2l1.5-2" />
            <circle cx="12" cy="13.5" r="6.2" fill="currentColor" fillOpacity="0.18" />
            <path d="M10 12.5c0-1.2.8-2 2-2" strokeOpacity="0.85" />
          </svg>
          <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#090b12] border border-[#be123c]/80 text-[8px] font-mono-num font-bold text-[#fda4af] flex items-center justify-center leading-none">
            {flasks}
          </span>
        </IconActionButton>

        <IconActionButton
          label={isFa ? 'گریز' : 'Dodge'}
          sizeClass="w-8 h-8"
          hitClass="touch-btn-sm"
          toneClass="bg-[#090b12]/72 border-[#94a3b8]/55 text-[#e2e8f0]"
          activeClass="bg-[#d4a243]/35 border-[#fde68a] text-white"
          onPress={onDodge}
        >
          {/* Swift Dash Double-Chevron Icon */}
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 17l5-5-5-5" />
            <path d="M12 17l5-5-5-5" />
            <path d="M19 7v10" strokeOpacity="0.7" />
          </svg>
        </IconActionButton>
      </div>

      {/* Primary combat/movement row: Mythic + Attack + Jump */}
      <div className="flex items-end gap-2.5">
        <IconActionButton
          label={isFa ? 'فن اساطیری' : 'Mythic Skill'}
          sizeClass="w-10 h-10"
          hitClass="touch-btn-md"
          toneClass={
            spiritReady
              ? 'bg-[#08171e]/82 border-[#67e8f9]/90 text-[#67e8f9] shadow-[0_0_12px_rgba(37,176,196,0.45)]'
              : 'bg-[#090b12]/70 border-[#25b0c4]/40 text-[#67e8f9]/55'
          }
          activeClass="bg-[#25b0c4]/45 border-[#a5f3fc] text-white"
          onPress={onMythic}
        >
          {/* Persian Shamsa / Mythic Burst Icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" fill="currentColor" fillOpacity="0.22" />
            <circle cx="12" cy="11" r="1.5" fill="currentColor" />
          </svg>
        </IconActionButton>

        <IconActionButton
          label={isFa ? 'ضربه گرز' : 'Attack'}
          sizeClass="w-11 h-11"
          hitClass="touch-btn-md"
          toneClass="bg-[#12100a]/80 border-[#d4a243]/85 text-[#fde68a]"
          activeClass="bg-[#d4a243]/45 border-[#fef08a] text-white"
          onPress={onAttack}
        >
          {/* Gorz / Strike Sword Icon */}
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.5 4.5 19.5 9.5 10 19l-5 1 1-5 8.5-10.5Z" fill="currentColor" fillOpacity="0.18" />
            <path d="M12.5 6.5 17.5 11.5" />
            <path d="M5 19l3-3" />
          </svg>
        </IconActionButton>

        <IconActionButton
          label={isFa ? 'پرش' : 'Jump'}
          sizeClass="w-12 h-12"
          hitClass="touch-btn-md"
          toneClass="bg-[#0d111a]/82 border-[#d4a243]/90 text-[#f8ecd1]"
          activeClass="bg-[#d4a243]/45 border-[#fef08a] text-white"
          hold
          onPress={onJump}
        >
          {/* Upward Leap Arrow Icon */}
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 19V6" />
            <path d="M6.5 11.5 12 6l5.5 5.5" />
          </svg>
        </IconActionButton>
      </div>
    </div>
  );
});
