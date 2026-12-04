import React, { useEffect, useRef, useState, useCallback } from 'react';
import { TouchAction, UiLang } from './types';

interface LeftDpadProps {
  lang: UiLang;
  onTouchControl: (action: TouchAction, pressed: boolean) => void;
}

interface RightActionPadProps {
  lang: UiLang;
  flasks: number;
  spiritReady: boolean;
  dodgeReady: boolean;
  dodgeCooldownRatio: number;
  onTouchControl: (action: TouchAction, pressed: boolean) => void;
}

function resolveUiAsset(name: string): string {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  return `${base.replace(/\/$/, '')}/assets/ui/${name}`;
}

export const TouchLeftDpad: React.FC<LeftDpadProps> = React.memo(({ lang, onTouchControl }) => {
  const isFa = lang === 'fa';
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const touchIdRef = useRef<number | null>(null);
  const anchorRef = useRef<{ x: number; y: number } | null>(null);
  const activeDirRef = useRef<'left' | 'right' | null>(null);
  const [ringOk, setRingOk] = useState(true);
  const [knobOk, setKnobOk] = useState(true);

  const [joystick, setJoystick] = useState<{
    active: boolean;
    cx: number;
    cy: number;
    dx: number;
    dy: number;
    dir: 'left' | 'right' | null;
  }>({ active: false, cx: 64, cy: 96, dx: 0, dy: 0, dir: null });

  const applyDirection = useCallback(
    (next: 'left' | 'right' | null) => {
      const prev = activeDirRef.current;
      if (prev === next) return;
      if (prev) onTouchControl(prev, false);
      if (next) onTouchControl(next, true);
      activeDirRef.current = next;
    },
    [onTouchControl]
  );

  // Release any held direction immediately if the joystick unmounts (e.g. dialogue opens or pause triggers)
  useEffect(() => {
    return () => {
      if (activeDirRef.current) {
        onTouchControl(activeDirRef.current, false);
        activeDirRef.current = null;
      }
      touchIdRef.current = null;
      anchorRef.current = null;
    };
  }, [onTouchControl]);

  const updateFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rawDx = clientX - anchor.x;
      const rawDy = clientY - anchor.y;
      const maxRadius = 36;
      const dist = Math.hypot(rawDx, rawDy);
      const scale = dist > maxRadius ? maxRadius / dist : 1;
      const dx = rawDx * scale;
      const dy = rawDy * scale * 0.4;

      let dir: 'left' | 'right' | null = null;
      if (rawDx < -8) dir = 'left';
      else if (rawDx > 8) dir = 'right';

      applyDirection(dir);
      setJoystick((prev) => ({ ...prev, dx, dy, dir }));
    },
    [applyDirection]
  );

  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (touchIdRef.current !== null) return;
    const t = e.changedTouches[0];
    const zone = zoneRef.current;
    if (!t || !zone) return;

    const rect = zone.getBoundingClientRect();
    const localX = Math.max(48, Math.min(rect.width - 48, t.clientX - rect.left));
    const localY = Math.max(48, Math.min(rect.height - 48, t.clientY - rect.top));

    touchIdRef.current = t.identifier;
    anchorRef.current = { x: t.clientX, y: t.clientY };
    setJoystick({ active: true, cx: localX, cy: localY, dx: 0, dy: 0, dir: null });
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = touchIdRef.current;
      if (targetId === null) return;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.identifier === targetId) {
          updateFromPoint(t.clientX, t.clientY);
          return;
        }
      }
    },
    [updateFromPoint]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = touchIdRef.current;
      if (targetId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === targetId) {
          touchIdRef.current = null;
          anchorRef.current = null;
          applyDirection(null);
          setJoystick((prev) => ({ ...prev, active: false, dx: 0, dy: 0, dir: null }));
          return;
        }
      }
    },
    [applyDirection]
  );

  return (
    <div
      ref={zoneRef}
      role="group"
      aria-label={isFa ? 'جوی‌استیک حرکت' : 'Movement Joystick'}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative pointer-events-auto w-[164px] sm:w-[184px] h-[152px] select-none touch-none"
    >
      <div
        aria-hidden="true"
        style={{
          left: `${joystick.active ? joystick.cx : 64}px`,
          top: `${joystick.active ? joystick.cy : 98}px`,
        }}
        className={`absolute -translate-x-1/2 -translate-y-1/2 w-[96px] h-[96px] rounded-full flex items-center justify-center transition-opacity duration-100 ${
          joystick.active ? 'opacity-95' : 'opacity-50'
        }`}
      >
        {ringOk ? (
          <img
            src={resolveUiAsset('joy-ring.webp')}
            alt=""
            draggable={false}
            onError={() => setRingOk(false)}
            className={`absolute inset-0 w-full h-full rounded-full object-cover pointer-events-none ${
              joystick.active ? 'drop-shadow-[0_0_14px_rgba(212,162,67,0.45)]' : ''
            }`}
          />
        ) : (
          <div className="absolute inset-0 rounded-full bg-[#090b12]/55 border border-[#d4a243]/60" />
        )}

        {joystick.dir === 'left' && (
          <div className="absolute left-1 w-3 h-7 rounded-full bg-[#fde047]/35 blur-[2px] pointer-events-none" />
        )}
        {joystick.dir === 'right' && (
          <div className="absolute right-1 w-3 h-7 rounded-full bg-[#fde047]/35 blur-[2px] pointer-events-none" />
        )}

        <div
          style={{
            transform: `translate3d(${joystick.dx}px, ${joystick.dy}px, 0)`,
          }}
          className={`relative w-[42px] h-[42px] rounded-full flex items-center justify-center pointer-events-none ${
            joystick.active ? 'scale-105' : 'scale-95'
          }`}
        >
          {knobOk ? (
            <img
              src={resolveUiAsset('joy-knob.webp')}
              alt=""
              draggable={false}
              onError={() => setKnobOk(false)}
              className="w-full h-full rounded-full object-cover drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#d4a243]/85 border-2 border-[#fef08a]" />
          )}
        </div>
      </div>
    </div>
  );
});

interface ActionMedallionProps {
  action: TouchAction;
  ariaLabel: string;
  assetName: string;
  sizeClass: string;
  posStyle: React.CSSProperties;
  glowClass?: string;
  badge?: number;
  cooldownRatio?: number;
  disabled?: boolean;
  onTouchControl: (action: TouchAction, pressed: boolean) => void;
  fallbackIcon: React.ReactNode;
}

const ActionMedallion: React.FC<ActionMedallionProps> = React.memo(
  ({
    action,
    ariaLabel,
    assetName,
    sizeClass,
    posStyle,
    glowClass = '',
    badge,
    cooldownRatio = 0,
    disabled = false,
    onTouchControl,
    fallbackIcon,
  }) => {
    const activeTouchIdRef = useRef<number | null>(null);
    const [pressed, setPressed] = useState(false);
    const [imgOk, setImgOk] = useState(true);

    const handleTouchStart = useCallback(
      (e: React.TouchEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        const t = e.changedTouches[0];
        if (!t) return;
        activeTouchIdRef.current = t.identifier;
        setPressed(true);
        onTouchControl(action, true);
      },
      [action, disabled, onTouchControl]
    );

    const handleTouchEnd = useCallback(
      (e: React.TouchEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        const targetId = activeTouchIdRef.current;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (targetId === null || e.changedTouches[i].identifier === targetId) {
            activeTouchIdRef.current = null;
            setPressed(false);
            onTouchControl(action, false);
            return;
          }
        }
      },
      [action, onTouchControl]
    );

    // Ensure unmounting while held (e.g. dialogue freeze) releases the button cleanly
    useEffect(() => {
      return () => {
        if (activeTouchIdRef.current !== null) {
          activeTouchIdRef.current = null;
          onTouchControl(action, false);
        }
      };
    }, [action, onTouchControl]);

    const onCooldown = cooldownRatio > 0.02;

    return (
      <button
        type="button"
        aria-label={ariaLabel}
        style={posStyle}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className={`touch-medallion touch-btn touch-btn-md absolute rounded-full flex items-center justify-center select-none touch-none shadow-[0_4px_16px_rgba(0,0,0,0.8)] ${sizeClass} ${glowClass} ${
          pressed ? 'scale-90 brightness-125' : ''
        } ${disabled ? 'opacity-35 grayscale' : onCooldown ? 'opacity-55' : 'opacity-[0.92]'}`}
      >
        {imgOk ? (
          <img
            src={resolveUiAsset(assetName)}
            alt=""
            draggable={false}
            onError={() => setImgOk(false)}
            className="w-full h-full rounded-full object-cover pointer-events-none"
          />
        ) : (
          <div className="w-full h-full rounded-full bg-[#0e1018]/90 border border-[#d4a243]/75 flex items-center justify-center">
            {fallbackIcon}
          </div>
        )}

        {onCooldown && (
          <div
            aria-hidden="true"
            style={{
              background: `conic-gradient(rgba(6,7,10,0.72) ${Math.round(cooldownRatio * 360)}deg, transparent 0deg)`,
            }}
            className="absolute inset-0 rounded-full pointer-events-none"
          />
        )}

        {pressed && (
          <div
            aria-hidden="true"
            className="absolute inset-[-2px] rounded-full border-2 border-[#fef08a]/90 pointer-events-none"
          />
        )}

        {typeof badge === 'number' && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#7f1d1d] border border-[#f87171] text-[10px] font-mono-num font-bold text-[#fef2f2] flex items-center justify-center leading-none shadow-[0_2px_6px_rgba(0,0,0,0.85)] pointer-events-none">
            {badge}
          </span>
        )}
      </button>
    );
  }
);

export const TouchRightActionPad: React.FC<RightActionPadProps> = React.memo(
  ({ lang, flasks, spiritReady, dodgeReady, dodgeCooldownRatio, onTouchControl }) => {
    const isFa = lang === 'fa';
    return (
      <div
        dir="ltr"
        className="relative pointer-events-auto w-[198px] h-[156px] select-none touch-none"
      >
        <ActionMedallion
          action="attack"
          ariaLabel={isFa ? 'ضربه گرز' : 'Mace Attack'}
          assetName="btn-attack.webp"
          sizeClass="w-[60px] h-[60px]"
          posStyle={{ right: '68px', bottom: '8px' }}
          onTouchControl={onTouchControl}
          fallbackIcon={
            <svg viewBox="0 0 24 24" className="w-7 h-7 text-[#f59e0b]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.5 4.5l5 5-9.5 9.5-5-5 9.5-9.5z" />
            </svg>
          }
        />

        <ActionMedallion
          action="jump"
          ariaLabel={isFa ? 'پرش' : 'Jump'}
          assetName="btn-jump.webp"
          sizeClass="w-[56px] h-[56px]"
          posStyle={{ right: '4px', bottom: '30px' }}
          onTouchControl={onTouchControl}
          fallbackIcon={
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#fef08a]" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5" />
              <path d="M6 11l6-6 6 6" />
            </svg>
          }
        />

        <ActionMedallion
          action="dodge"
          ariaLabel={isFa ? 'گریز' : 'Dodge'}
          assetName="btn-dodge.webp"
          sizeClass="w-[46px] h-[46px]"
          posStyle={{ right: '136px', bottom: '6px' }}
          cooldownRatio={dodgeReady ? 0 : dodgeCooldownRatio}
          onTouchControl={onTouchControl}
          fallbackIcon={
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#e2e8f0]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 7l5 5-5 5" />
              <path d="M13 7l5 5-5 5" />
            </svg>
          }
        />

        <ActionMedallion
          action="mythic"
          ariaLabel={isFa ? 'فن سیمرغ' : 'Mythic Skill'}
          assetName="btn-skill.webp"
          sizeClass="w-[46px] h-[46px]"
          posStyle={{ right: '116px', bottom: '64px' }}
          glowClass={spiritReady ? 'shamsa-ready-pulse' : 'opacity-65'}
          onTouchControl={onTouchControl}
          fallbackIcon={
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#5eead4]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
            </svg>
          }
        />

        <ActionMedallion
          action="flask"
          ariaLabel={isFa ? 'جام انار' : 'Pomegranate Flask'}
          assetName="btn-flask.webp"
          sizeClass="w-[42px] h-[42px]"
          posStyle={{ right: '52px', bottom: '92px' }}
          badge={flasks}
          disabled={flasks <= 0}
          onTouchControl={onTouchControl}
          fallbackIcon={
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#fca5a5]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 3h6" />
              <path d="M10 3v4.5L6.5 13a4.5 4.5 0 003.8 7h3.4a4.5 4.5 0 003.8-7L14 7.5V3" />
            </svg>
          }
        />
      </div>
    );
  }
);
