import React, { useEffect, useState, useCallback } from 'react';
import { HudSnapshot, RelicId } from '../game/types';
import { LEVELS } from '../game/levels';

export type UiLang = 'fa' | 'en';
export type TouchAction = 'left' | 'right' | 'jump' | 'attack' | 'mythic' | 'dodge' | 'flask';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  lang: UiLang;
  onStartRun: () => void;
  onSelectRelic: (id: RelicId) => void;
  onDismissDialogue: () => void;
  onResume: () => void;
  onPauseToggle: () => void;
  onAutoPause?: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onTouchControl?: (action: TouchAction, pressed: boolean) => void;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || coarse;
}

function getViewportInfo() {
  if (typeof window === 'undefined') {
    return { isTouch: false, isPortrait: false, isShort: false, isNarrow: false };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    isTouch: detectTouchDevice(),
    isPortrait: h > w,
    isShort: h <= 500,
    isNarrow: w < 768,
  };
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  lang,
  onStartRun,
  onSelectRelic,
  onDismissDialogue,
  onResume,
  onPauseToggle,
  onAutoPause,
  onRestart,
  onReturnTitle,
  onToggleMute,
  onToggleLang,
  onTouchControl,
}) => {
  const [viewport, setViewport] = useState(getViewportInfo);
  const [portraitDismissed, setPortraitDismissed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncViewport = () => {
      const next = getViewportInfo();
      setViewport(next);
      if (!next.isPortrait) {
        setPortraitDismissed(false);
      }
    };
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    syncViewport();
    syncFullscreen();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  const showRotatePrompt =
    viewport.isPortrait && (viewport.isTouch || viewport.isNarrow) && !portraitDismissed;

  useEffect(() => {
    if (showRotatePrompt && hud.state === 'playing' && onAutoPause) {
      onAutoPause();
    }
  }, [showRotatePrompt, hud.state, onAutoPause]);

  const handleRequestLandscapeFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    const docEl = document.documentElement;
    const lockLandscape = () => {
      try {
        const orient = screen.orientation as unknown as {
          lock?: (mode: string) => Promise<void>;
        };
        if (orient && typeof orient.lock === 'function') {
          orient.lock('landscape').catch(() => {});
        }
      } catch {
        // Ignore browsers that block orientation lock
      }
    };

    if (!document.fullscreenElement && typeof docEl.requestFullscreen === 'function') {
      docEl
        .requestFullscreen()
        .then(lockLandscape)
        .catch(lockLandscape);
    } else {
      lockLandscape();
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      handleRequestLandscapeFullscreen();
    }
  }, [handleRequestLandscapeFullscreen]);

  const isTouch = viewport.isTouch;
  const currentLevel = LEVELS[hud.khanIndex] || LEVELS[0];
  const isFa = lang === 'fa';
  const spiritReady = hud.spirit >= 28;

  const bindHoldButton = (action: 'left' | 'right' | 'jump') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
      onTouchControl?.(action, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onTouchControl?.(action, false);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onTouchControl?.(action, false);
    },
    onLostPointerCapture: () => {
      onTouchControl?.(action, false);
    },
  });

  const bindTapButton = (action: 'attack' | 'mythic' | 'dodge' | 'flask') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onTouchControl?.(action, true);
    },
  });

  return (
    <div dir="ltr" className="fixed inset-0 pointer-events-none z-10 flex flex-col justify-between hud-safe-inset">
      {/* =====================================================================
          STATE 1: MINIMALIST BLASPHEMOUS × SHAHNAMEH TITLE SCREEN
          Responsive for both desktop 16:9 and compact mobile landscape.
      ===================================================================== */}
      {hud.state === 'title' && (
        <main className="flex flex-col justify-between h-full w-full max-w-6xl mx-auto">
          <div
            className={`flex flex-col items-center text-center w-full max-w-[390px] pointer-events-auto ${
              viewport.isShort
                ? 'mt-1 ml-1 sm:ml-4 max-w-[300px]'
                : 'mt-6 sm:mt-10 md:mt-16 ml-1 md:ml-8'
            }`}
          >
            {/* Open, Unboxed Bespoke Inline SVG Title Emblem */}
            <svg
              viewBox="0 0 420 148"
              className={`w-full h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] ${
                viewport.isShort ? 'max-w-[235px] mb-1.5' : 'max-w-[320px] sm:max-w-[370px] mb-3'
              }`}
              role="img"
              aria-label={isFa ? 'هفت‌خوانِ رستم' : 'Haft Khan: The Seven Trials of Rostam'}
            >
              {/* Ornate Bull-Headed Mace & Crescent Crest */}
              <path
                d="M175 18 L202 18 M218 18 L245 18"
                stroke="#d4a243"
                strokeWidth="1.2"
                strokeOpacity="0.7"
              />
              <circle cx="210" cy="18" r="6" fill="none" stroke="#d4a243" strokeWidth="1.8" />
              <path
                d="M204 14 L200 7 M216 14 L220 7"
                stroke="#d4a243"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Monumental Unilingual Title */}
              <text
                x="210"
                y="68"
                textAnchor="middle"
                fill="#f8ecd1"
                fontFamily={isFa ? 'Amiri, Vazirmatn, Almarai, serif' : 'Cinzel, Georgia, serif'}
                fontWeight="700"
                fontSize={isFa ? '44' : '30'}
                letterSpacing={isFa ? undefined : '4'}
              >
                {isFa ? 'هفت‌خوانِ رستم' : 'THE SEVEN TRIALS'}
              </text>

              {/* Hairline Gold Filigree Rule with Center Diamond */}
              <line x1="36" y1="88" x2="196" y2="88" stroke="#d4a243" strokeWidth="1" strokeOpacity="0.65" />
              <polygon points="210,83 215,88 210,93 205,88" fill="#d4a243" />
              <line x1="224" y1="88" x2="384" y2="88" stroke="#d4a243" strokeWidth="1" strokeOpacity="0.65" />

              {/* Clean Display Wordmark */}
              <text
                x="210"
                y="124"
                textAnchor="middle"
                fill="#d4a243"
                fontFamily={isFa ? 'Vazirmatn, Almarai, Amiri, serif' : 'Cinzel, Georgia, serif'}
                fontWeight="700"
                fontSize={isFa ? '19' : '22'}
                letterSpacing={isFa ? undefined : '5'}
              >
                {isFa ? 'حماسهٔ پهلوانی شاهنامه' : 'HAFT KHAN OF ROSTAM'}
              </text>
            </svg>

            {/* Single Poised Shahnameh Verse — No Box, Clean Typography */}
            <p
              dir={isFa ? 'rtl' : 'ltr'}
              className={`text-[#f3e8d2] hud-stroke ${
                viewport.isShort ? 'mb-3 text-xs' : 'mb-6 sm:mb-9 text-sm md:text-base'
              } ${isFa ? 'font-shahnameh text-center' : 'italic tracking-wide text-center'}`}
            >
              {isFa
                ? 'به نامِ خداوندِ جان و خرد ❖ کزین برتر اندیشه برنگذرد'
                : 'Seven trials of fire and shadow await the champion of Iran.'}
            </p>

            {/* Primary Action CTA — Stark Tarnished Gold & Obsidian */}
            <div className={`flex flex-col items-center ${viewport.isShort ? 'gap-2.5' : 'gap-5'}`}>
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (isTouch) handleRequestLandscapeFullscreen();
                  onStartRun();
                }}
                className={`group relative bg-[#0e1018]/92 hover:bg-[#1b1924] text-[#f8ecd1] border border-[#d4a243] shadow-[0_8px_28px_rgba(0,0,0,0.88)] transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-3 ${
                  viewport.isShort ? 'px-6 py-2' : 'px-9 py-3'
                }`}
              >
                <span className="w-1.5 h-1.5 rotate-45 bg-[#d4a243] group-hover:scale-125 transition-transform" />
                <span
                  className={
                    isFa
                      ? `font-shahnameh font-bold tracking-wide ${viewport.isShort ? 'text-base' : 'text-xl'}`
                      : `font-display font-bold tracking-[0.18em] uppercase ${viewport.isShort ? 'text-sm' : 'text-base'}`
                  }
                >
                  {isFa ? 'آغازِ هفت‌خوان' : 'Begin Pilgrimage'}
                </span>
                <span className="w-1.5 h-1.5 rotate-45 bg-[#d4a243] group-hover:scale-125 transition-transform" />
              </button>

              {/* Quiet Unboxed Inline Preferences */}
              <div className="flex items-center justify-center gap-3 sm:gap-4 text-xs tracking-wider text-[#e2e8f0]/90 hud-stroke">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleLang();
                  }}
                  aria-label={isFa ? 'تغییر زبان به انگلیسی [L]' : 'Switch to Persian [L]'}
                  className="hover:text-[#fde68a] transition-colors cursor-pointer underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                >
                  {isFa ? 'زبان: فارسی' : 'Language: English'}
                </button>
                <span aria-hidden="true" className="text-[#d4a243]/60">·</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  aria-label={
                    muted
                      ? isFa ? 'فعال‌سازی صدا [M]' : 'Unmute Audio [M]'
                      : isFa ? 'قطع صدا [M]' : 'Mute Audio [M]'
                  }
                  className="hover:text-[#fde68a] transition-colors cursor-pointer underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                >
                  {muted
                    ? isFa ? 'صدا: خاموش' : 'Audio: Muted'
                    : isFa ? 'صدا: روشن' : 'Audio: On'}
                </button>
                {isTouch && (
                  <>
                    <span aria-hidden="true" className="text-[#d4a243]/60">·</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleToggleFullscreen();
                      }}
                      className="hover:text-[#fde68a] transition-colors cursor-pointer underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                    >
                      {isFullscreen
                        ? isFa ? 'خروج تمام‌صفحه' : 'Exit Fullscreen'
                        : isFa ? 'تمام‌صفحه' : 'Fullscreen'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Single Flat Borderless Control-Hint Line in Bottom Safe Margin */}
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            className={`text-[11px] sm:text-xs text-[#e6dcc6]/80 hud-stroke ${
              isFa ? 'font-persian-ui text-right' : 'tracking-wide'
            }`}
          >
            {isTouch
              ? isFa
                ? 'حالت افقی موبایل · کنترل‌های لمسی پایین صفحه فعال هستند'
                : 'Mobile landscape · Compact touch controls active in gameplay'
              : isFa
              ? 'حرکت: A/D · پرش: Space · ضربه: J · فنّ اساطیری: K · گریز: Shift/C · جام انار: Q · توقف: Esc'
              : 'A/D Move · Space Jump · J Attack · K Mythic Skill · Shift/C Dodge · Q Flask · Esc Pause'}
          </div>
        </main>
      )}

      {/* =====================================================================
          STATE 2: PLAYING PERIMETER HUD (>= 85% Unobstructed Playfield)
      ===================================================================== */}
      {hud.state !== 'title' && (
        <>
          <div className="flex flex-col gap-1.5 sm:gap-2.5 w-full">
            <div className="flex items-start justify-between gap-2 w-full">
              {/* Top-Left Cluster: Clean Shahnameh Vitality, Spirit & Flasks Bar */}
              {(() => {
                const hpRatio = Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)));
                const ghostRatio = Math.max(0, Math.min(1, hud.ghostHp / Math.max(1, hud.maxHp)));
                const spiritRatio = Math.max(0, Math.min(1, hud.spirit / Math.max(1, hud.maxSpirit)));
                const isDesert = currentLevel.mechanicId === 'oasis_spring';
                const heatRatio = Math.max(0, Math.min(1, hud.desertHeat / 100));

                return (
                  <div
                    className={`bg-[#090b12]/86 border border-[#d4a243]/60 shadow-[0_6px_18px_rgba(0,0,0,0.82)] select-none flex flex-col ${
                      viewport.isShort
                        ? 'px-2 py-1.5 w-[192px] sm:w-[228px] gap-1'
                        : 'px-2.5 py-2 w-[210px] sm:w-[252px] md:w-[272px] gap-1.5'
                    }`}
                    aria-label={isFa ? `سلامت: ${hud.hp} از ${hud.maxHp}` : `Health: ${hud.hp} of ${hud.maxHp}`}
                  >
                    {/* Row 1: Player Name + Numeric HP + Flask Pips */}
                    <div className="flex items-center justify-between gap-1.5 text-[10px] leading-none">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[#f8ecd1] tracking-wider uppercase">
                          {hud.playableHero === 'rakhsh'
                            ? isFa ? 'رخش' : 'RAKHSH'
                            : isFa ? 'رستم' : 'ROSTAM'}
                        </span>
                        <span className="font-mono-num font-bold text-[#e6dcc6]/90">
                          {hud.hp}/{hud.maxHp}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1"
                        aria-label={
                          isFa
                            ? `جام‌های انار: ${hud.flasks} از ${hud.maxFlasks}`
                            : `Pomegranate Flasks: ${hud.flasks} of ${hud.maxFlasks}`
                        }
                      >
                        {Array.from({ length: hud.maxFlasks }).map((_, i) => (
                          <span
                            key={i}
                            className={`inline-block w-1.5 h-2.5 sm:w-2 sm:h-3 border border-[#d4a243]/85 transition-colors ${
                              i < hud.flasks ? 'bg-[#be123c] shadow-[0_0_5px_rgba(190,18,60,0.65)]' : 'bg-[#070910]'
                            }`}
                          />
                        ))}
                        {!isTouch && (
                          <span className="text-[9px] font-mono-num text-[#d4a243]/90 ml-0.5">[Q]</span>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Clean Crimson Vitality Bar with Trailing Gold Ghost Bar */}
                    <div className="relative h-2 sm:h-2.5 w-full bg-[#070910] border border-[#d4a243]/40 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#d4a243]/70 transition-[width] duration-200"
                        style={{ width: `${ghostRatio * 100}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 bg-[#be123c] transition-[width] duration-100"
                        style={{ width: `${hpRatio * 100}%` }}
                      />
                    </div>

                    {/* Row 3: Slim Spirit / Farr-e Izadi Bar */}
                    <div className="flex items-center gap-1.5">
                      <div className="relative h-1.5 flex-1 bg-[#070910] border border-[#25b0c4]/35 overflow-hidden">
                        <div
                          className={`h-full transition-[width] duration-100 ${
                            spiritReady ? 'bg-[#67e8f9] shadow-[0_0_6px_rgba(103,232,249,0.7)]' : 'bg-[#25b0c4]'
                          }`}
                          style={{ width: `${spiritRatio * 100}%` }}
                        />
                      </div>
                      <span className={`text-[9px] font-mono-num leading-none ${spiritReady ? 'text-[#67e8f9] font-bold' : 'text-[#25b0c4]/85'}`}>
                        {isTouch ? hud.spirit : `[K] ${hud.spirit}`}
                      </span>
                    </div>

                    {/* Row 4 (Khan I): Sleeping Rostam Bed Vigilance & Back-Bite Indicator */}
                    {hud.playableHero === 'rakhsh' && (
                      <div className="flex items-center justify-between gap-1.5 pt-0.5 border-t border-[#d4a243]/20 text-[9px] leading-none">
                        <div className="flex items-center gap-1.5">
                          <span className={(hud.slumberHp ?? 3) <= 1 ? 'text-[#ef4444] font-bold' : 'text-[#d4a243]'}>
                            {isFa ? 'بستر رستم' : 'ROSTAM BED'}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: hud.maxSlumberHp ?? 3 }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`inline-block w-2.5 h-1.5 border border-[#d4a243]/80 ${
                                  idx < (hud.slumberHp ?? 3) ? 'bg-[#f59e0b]' : 'bg-[#070910]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {hud.backExposed && (
                          <span className="px-1 py-0.5 border border-[#fde047] bg-[#7f1d1d]/80 text-[#fef08a] text-[8px] font-bold uppercase animate-pulse">
                            {isFa ? 'پشتِ شیر' : 'BITE BACK'}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Row 4 (Khan II Desert Survival): Blistering Thirst Gauge & Ram Tracking Badge */}
                    {isDesert && (
                      <div className="flex items-center justify-between gap-1.5 pt-0.5 border-t border-[#d4a243]/20 text-[9px] leading-none">
                        <div className="flex items-center gap-1.5 flex-1">
                          <span className={hud.desertHeat >= 75 ? 'text-[#ef4444] font-bold' : 'text-[#fbbf24] font-semibold'}>
                            {isFa ? 'تشنگی' : 'THIRST'}
                          </span>
                          <div className="relative h-1.5 flex-1 bg-[#070910] border border-[#fb923c]/50 overflow-hidden">
                            <div
                              className={`h-full transition-[width] duration-100 ${
                                hud.desertHeat >= 75
                                  ? 'bg-[#ef4444]'
                                  : hud.khan2Phase?.startsWith('oasis')
                                  ? 'bg-[#22d3ee]'
                                  : 'bg-[#fb923c]'
                              }`}
                              style={{ width: `${heatRatio * 100}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-[#fef08a]">{hud.desertHeat}%</span>
                        </div>

                        {hud.khan2Phase?.startsWith('oasis') ? (
                          <span className="px-1 py-0.5 border border-[#4ade80]/70 bg-[#14532d]/50 text-[#86efac] text-[8px] font-semibold uppercase">
                            {isFa ? 'چشمه' : 'OASIS'}
                          </span>
                        ) : hud.ramActive ? (
                          <span
                            className={`px-1 py-0.5 border text-[8px] font-semibold uppercase tracking-wide ${
                              hud.ramInSanctuary
                                ? 'border-[#25b0c4]/70 bg-[#25b0c4]/15 text-[#67e8f9]'
                                : 'border-[#ef4444]/60 bg-[#ef4444]/15 text-[#fca5a5]'
                            }`}
                          >
                            {hud.ramInSanctuary
                              ? isFa ? 'ردپای میش' : 'ON TRAIL'
                              : isFa ? 'در آفتاب' : 'OFF TRAIL'}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {/* Row 5: Minimalist Mechanic Clue + Relics */}
                    <div dir={isFa ? 'rtl' : 'ltr'} className="text-[9px] sm:text-[10px] text-[#e6dcc6]/80 truncate pt-0.5 border-t border-[#d4a243]/20">
                      {hud.prologuePhase === 'courtyard'
                        ? isFa
                          ? 'بدرود با زال و رودابه · سوار شدن بر رخش در دروازه →'
                          : 'Bid farewell to Zal & Rudabeh · Mount Rakhsh at gate →'
                        : hud.prologuePhase === 'hunt'
                        ? hud.onagerHunted
                          ? isFa
                            ? 'گورخر شکار شد! سوی نیزار شبانه در شرق بتازید →'
                            : 'Onager snared! Ride east to the evening reedbeds →'
                          : isFa
                          ? 'پرتاب کمند بر گورخرِ در حال فرار'
                          : 'Cast Kamand Lasso to snare a fleeing Onager'
                        : hud.prologuePhase === 'camp'
                        ? isFa
                          ? 'بر خاشاک خشکی جرقه بزنید تا آتش افروخته شود'
                          : 'Strike flint on the dry brushpile to light camp'
                        : hud.prologuePhase === 'sleep_fade'
                        ? isFa
                          ? 'آرامشِ پیش از توفان... ورود به خوان اول'
                          : 'Peaceful rest before the storm... Entering Khan I'
                        : hud.khan2Phase === 'march'
                        ? isFa
                          ? 'ژوپین به دست در ریگِ سوزان پیش بروید...'
                          : 'Lean on your Zupin and stagger through the blinding sun...'
                        : hud.khan2Phase === 'collapse'
                        ? isFa
                          ? 'نیایش رستم در اوج تشنگی و فرسودگی...'
                          : 'Collapsed upon burning sand — Rostam prays to Yazdan...'
                        : hud.khan2Phase === 'track_ram'
                        ? isFa
                          ? 'روشنایی ردپای میش · ردپای فیروزه‌ای را تا چشمه گم مکنید →'
                          : 'Reveal Mirage Tracks · Follow the Ram to the Oasis Spring →'
                        : hud.khan2Phase === 'oasis_wash'
                        ? isFa
                          ? 'در کنار چشمه تنِ رخش را پاک بشویید'
                          : 'Wash Rakhsh in the miraculous turquoise spring'
                        : hud.khan2Phase === 'oasis_hunt'
                        ? isFa
                          ? 'با تیر و کمان گورخرِ مرغزار را شکار کنید'
                          : 'Draw bow & shoot the meadow Onager'
                        : hud.khan2Phase === 'oasis_oath'
                        ? isFa
                          ? 'پیمان با رخش پیش از خواب: «اگر دشمن آید سوی من بپوی»...'
                          : 'The sacred command to Rakhsh before rest...'
                        : isFa
                        ? currentLevel.persianMechanicClue
                        : currentLevel.mechanicClue}
                    </div>

                    {hud.relics.length > 0 && !viewport.isShort && (
                      <div className="pt-0.5 border-t border-[#d4a243]/20 flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9px] text-[#d4a243] uppercase tracking-wider">
                          {isFa ? 'یادگارها:' : 'Relics:'}
                        </span>
                        {hud.relics.map((rel) => (
                          <span
                            key={rel.id}
                            title={isFa ? `${rel.persianName}: ${rel.persianDescription}` : `${rel.name}: ${rel.description}`}
                            className="text-[9px] text-[#f8ecd1] font-medium"
                          >
                            ◆ {isFa ? rel.persianName : rel.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Top-Right Cluster: Khan Progress, Score & Square Icon Buttons */}
              <div className="flex items-start gap-1.5 sm:gap-2">
                <div className="bg-[#090b12]/88 border border-[#d4a243]/70 px-2 sm:px-3 py-1 sm:py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.85)] text-right">
                  <div className="text-[9px] sm:text-[10px] font-semibold tracking-wider text-[#d4a243] uppercase whitespace-nowrap">
                    {isFa
                      ? `${currentLevel.persianNumberLabel} · امتیاز`
                      : currentLevel.khanNumber === 0
                      ? 'PROLOGUE · SCORE'
                      : `KHAN ${currentLevel.khanNumber}/7 · SCORE`}
                  </div>
                  <div className="text-sm sm:text-lg font-mono-num font-bold text-[#f8ecd1] leading-tight">
                    {hud.score}
                  </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                  {isTouch && (
                    <button
                      type="button"
                      tabIndex={-1}
                      title={isFullscreen ? (isFa ? 'خروج تمام‌صفحه' : 'Exit Fullscreen') : (isFa ? 'تمام‌صفحه' : 'Fullscreen')}
                      aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        handleToggleFullscreen();
                      }}
                      className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#090b12]/88 hover:bg-[#191d2b] border border-[#d4a243]/70 flex items-center justify-center text-[#f8ecd1] cursor-pointer"
                    >
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="2">
                        {isFullscreen ? (
                          <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
                        ) : (
                          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                        )}
                      </svg>
                    </button>
                  )}

                  <button
                    type="button"
                    tabIndex={-1}
                    title={isFa ? 'تغییر زبان به انگلیسی [L]' : 'Switch to Persian [L]'}
                    aria-label={isFa ? 'تغییر زبان [L]' : 'Toggle Language [L]'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleLang();
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#090b12]/88 hover:bg-[#191d2b] border border-[#d4a243]/70 flex items-center justify-center text-[#fde68a] font-shahnameh font-bold text-[11px] sm:text-xs cursor-pointer"
                  >
                    {isFa ? 'فا' : 'EN'}
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    title={
                      muted
                        ? isFa ? 'فعال‌سازی صدا [M]' : 'Unmute Audio [M]'
                        : isFa ? 'قطع صدا [M]' : 'Mute Audio [M]'
                    }
                    aria-label={
                      muted
                        ? isFa ? 'فعال‌سازی صدا [M]' : 'Unmute Audio [M]'
                        : isFa ? 'قطع صدا [M]' : 'Mute Audio [M]'
                    }
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleMute();
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#090b12]/88 hover:bg-[#191d2b] border border-[#d4a243]/70 flex items-center justify-center text-[#f8ecd1] cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#d4a243" />
                      {muted ? (
                        <path d="M22 9l-6 6M16 9l6 6" stroke="#ef4444" strokeWidth="2.5" />
                      ) : (
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      )}
                    </svg>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    title={isFa ? 'شروع دوباره [R]' : 'Restart Run [R]'}
                    aria-label={isFa ? 'شروع دوباره [R]' : 'Restart Run [R]'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onRestart();
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#090b12]/88 hover:bg-[#191d2b] border border-[#d4a243]/70 flex items-center justify-center text-[#f8ecd1] cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    title={isFa ? 'توقف نبرد [P]' : 'Pause Game [P]'}
                    aria-label={isFa ? 'توقف نبرد [P]' : 'Pause Game [P]'}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onPauseToggle();
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#090b12]/88 hover:bg-[#191d2b] border border-[#d4a243]/70 flex items-center justify-center text-[#f8ecd1] cursor-pointer"
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="#d4a243">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Top-Center Compact Lore Subtitle (never blocks the battleground) */}
            {hud.activeDialogue && hud.pendingRelicChoices.length === 0 && (
              <div className="w-full flex justify-center mt-0.5 pointer-events-none">
                <div
                  onClick={onDismissDialogue}
                  className="pointer-events-auto cursor-pointer w-full max-w-md sm:max-w-lg bg-[#07080e]/80 border-y border-[#d4a243]/50 px-3 py-1 sm:px-4 sm:py-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.75)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${
                        hud.activeDialogue.isRostam ? 'text-[#d4a243]' : 'text-[#f87171]'
                      }`}
                    >
                      {isFa ? hud.activeDialogue.persianSpeaker : hud.activeDialogue.speaker}
                    </span>
                    <span className="text-[9px] text-[#94a3b8]/80">×</span>
                  </div>
                  <p
                    dir={isFa ? 'rtl' : 'ltr'}
                    className={`text-[11px] sm:text-xs md:text-sm text-[#f8ecd1] leading-snug ${
                      isFa ? 'font-shahnameh text-right' : 'italic text-left'
                    }`}
                  >
                    {isFa ? hud.activeDialogue.persianText : `“${hud.activeDialogue.text}”`}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Row: Compact Corner Android Touch Controls + Centered Boss Health Bar */}
          <div dir="ltr" className="relative w-full flex items-end justify-between gap-2 pointer-events-none select-none">
            {/* Left Micro D-Pad (Touch Devices Only) */}
            {isTouch && onTouchControl && hud.state === 'playing' && hud.pendingRelicChoices.length === 0 ? (
              <div className="flex items-center gap-1.5 pointer-events-auto opacity-80">
                <button
                  type="button"
                  aria-label={isFa ? 'حرکت به چپ' : 'Move Left'}
                  {...bindHoldButton('left')}
                  className="w-10 h-10 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/35 active:scale-95 border border-[#d4a243]/50 text-[#f8ecd1] text-sm flex items-center justify-center touch-none shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
                    <path d="M15.5 5.5 9 12l6.5 6.5V5.5Z" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={isFa ? 'حرکت به راست' : 'Move Right'}
                  {...bindHoldButton('right')}
                  className="w-10 h-10 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/35 active:scale-95 border border-[#d4a243]/50 text-[#f8ecd1] text-sm flex items-center justify-center touch-none shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
                    <path d="M8.5 5.5 15 12l-6.5 6.5V5.5Z" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="w-1" />
            )}

            {/* Center Boss Health Bar (never pushes corner buttons upward) */}
            <div className="flex-1 flex justify-center px-1">
              {hud.bossActive && (
                <div className="w-full max-w-[200px] sm:max-w-[280px] md:max-w-md bg-[#07090f]/86 border border-[#d4a243]/55 px-2.5 sm:px-3.5 py-1 sm:py-1.5">
                  <div className="flex items-center justify-between gap-2 mb-0.5 sm:mb-1">
                    <span
                      dir={isFa ? 'rtl' : 'ltr'}
                      className={`truncate ${
                        isFa
                          ? 'font-shahnameh text-xs sm:text-sm font-bold text-[#f8ecd1]'
                          : 'font-display text-[10px] sm:text-xs font-bold text-[#f8ecd1] tracking-wider uppercase'
                      }`}
                    >
                      {isFa ? currentLevel.boss.persianName : hud.bossName}
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-mono-num font-semibold text-[#fda4af] shrink-0">
                      {hud.bossVeiled
                        ? currentLevel.mechanicId === 'oasis_spring'
                          ? isFa ? 'سراب' : 'MIRAGE'
                          : isFa ? 'تاریکی' : 'VEIL'
                        : `${hud.bossHp}/${hud.bossMaxHp}`}
                    </span>
                  </div>
                  <div className="relative w-full h-1.5 sm:h-2 bg-[#05060a] border border-[#d4a243]/50 overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-[#d4a243] transition-transform duration-150 origin-left w-full"
                      style={{ transform: `scaleX(${Math.max(0, hud.bossGhostHp / hud.bossMaxHp)})` }}
                    />
                    <div
                      className={`absolute inset-y-0 left-0 transition-transform duration-75 origin-left w-full ${
                        hud.bossVeiled ? 'bg-[#7e22ce]' : 'bg-[#be123c]'
                      }`}
                      style={{ transform: `scaleX(${Math.max(0, hud.bossHp / hud.bossMaxHp)})` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right Micro Action Pad (Touch Devices Only) */}
            {isTouch && onTouchControl && hud.state === 'playing' && hud.pendingRelicChoices.length === 0 ? (
              <div className="flex flex-col items-end gap-1.5 pointer-events-auto opacity-80">
                {/* Tiny Upper Row: Flask + Dodge */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={isFa ? 'جام انار' : 'Pomegranate Flask'}
                    {...bindTapButton('flask')}
                    className={`relative w-7 h-7 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#be123c]/45 active:scale-95 border text-[9px] font-bold flex items-center justify-center touch-none shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform ${
                      hud.flasks > 0
                        ? 'border-[#be123c]/75 text-[#fda4af]'
                        : 'border-[#475569]/45 text-[#94a3b8]/50'
                    }`}
                  >
                    <span>{isFa ? 'انار' : 'Q'}</span>
                    <span className="absolute -top-1 -right-1 min-w-[13px] h-[13px] px-0.5 rounded-full bg-[#090b12] border border-[#be123c]/75 text-[8px] font-mono-num text-[#fda4af] flex items-center justify-center leading-none">
                      {hud.flasks}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={isFa ? 'گریز' : 'Dodge'}
                    {...bindTapButton('dodge')}
                    className="w-7 h-7 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/35 active:scale-95 border border-[#94a3b8]/55 text-[#e2e8f0] text-[9px] font-bold flex items-center justify-center touch-none shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform"
                  >
                    {isFa ? 'گریز' : '»'}
                  </button>
                </div>

                {/* Compact Main Row: Mythic + Attack + Jump */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={isFa ? 'فن اساطیری' : 'Mythic Skill'}
                    {...bindTapButton('mythic')}
                    className={`w-9 h-9 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#25b0c4]/40 active:scale-95 border text-[10px] font-bold flex items-center justify-center touch-none shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform ${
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
                    {...bindTapButton('attack')}
                    className="w-9 h-9 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/40 active:scale-95 border border-[#d4a243]/75 text-[#fde68a] text-[10px] font-bold flex items-center justify-center touch-none shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
                  >
                    {isFa ? 'گرز' : 'J'}
                  </button>
                  <button
                    type="button"
                    aria-label={isFa ? 'پرش' : 'Jump'}
                    {...bindHoldButton('jump')}
                    className="w-10 h-10 rounded-full bg-[#070910]/55 backdrop-blur-[2px] active:bg-[#d4a243]/40 active:scale-95 border border-[#d4a243]/80 text-[#f8ecd1] text-[10px] font-bold flex items-center justify-center touch-none shadow-[0_2px_10px_rgba(0,0,0,0.6)] transition-transform"
                  >
                    {isFa ? 'پرش' : '▲'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-1" />
            )}
          </div>
        </>
      )}

      {/* =====================================================================
          STATE 2B: ROGUELIKE SIMORGH RELIC ALTAR (BETWEEN KHANS)
      ===================================================================== */}
      {hud.state === 'playing' && hud.pendingRelicChoices.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="relic-altar-title"
          className="fixed inset-0 flex items-center justify-center bg-[#05060a]/88 pointer-events-auto z-20 p-2 sm:p-4"
        >
          <div className="w-full max-w-3xl max-h-[calc(100dvh-1rem)] overflow-y-auto bg-[#090b12] border border-[#d4a243] p-3.5 sm:p-6 md:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.95)] text-center">
            <div
              className={`text-[11px] sm:text-xs font-bold text-[#d4a243] mb-0.5 sm:mb-1 ${
                isFa ? 'font-persian-ui' : 'tracking-[0.2em] uppercase'
              }`}
            >
              {isFa
                ? `${currentLevel.persianNumberLabel} به پیروزی رسید · محراب سیمرغ`
                : `Khan ${currentLevel.khanNumber} Cleared · Altar of Simorgh`}
            </div>
            <h2
              id="relic-altar-title"
              className={`text-lg sm:text-2xl md:text-3xl font-bold text-[#f8ecd1] mb-1 sm:mb-2 ${
                isFa ? 'font-shahnameh' : 'font-display'
              }`}
            >
              {isFa ? 'یادگاری برای خوانِ پیش‌رو برگزین' : 'Claim a Shahnameh Relic'}
            </h2>
            <p
              dir={isFa ? 'rtl' : 'ltr'}
              className={
                isFa
                  ? 'font-shahnameh text-xs sm:text-base text-[#d4a243]/90 mb-2 sm:mb-3'
                  : 'italic text-xs sm:text-sm text-[#d4a243]/90 mb-2 sm:mb-3'
              }
            >
              {isFa
                ? `${currentLevel.persianVictoryMesra1} ❖ ${currentLevel.persianVictoryMesra2}`
                : currentLevel.couplet}
            </p>
            {hud.activeDialogue && (
              <p
                dir={isFa ? 'rtl' : 'ltr'}
                className="text-[11px] sm:text-xs text-[#e6dcc6]/90 bg-[#05060b]/75 border-y border-[#d4a243]/35 px-3 py-1 sm:py-1.5 mb-3 sm:mb-5 max-w-xl mx-auto"
              >
                <span className="text-[#d4a243] font-semibold">
                  {isFa ? hud.activeDialogue.persianSpeaker : hud.activeDialogue.speaker}:{' '}
                </span>
                {isFa ? hud.activeDialogue.persianText : `“${hud.activeDialogue.text}”`}
              </p>
            )}

            <div className={`grid grid-cols-1 min-[560px]:grid-cols-3 gap-2.5 sm:gap-4 ${isFa ? 'text-right' : 'text-left'}`}>
              {hud.pendingRelicChoices.map((relic, idx) => (
                <button
                  key={relic.id}
                  type="button"
                  onClick={() => onSelectRelic(relic.id)}
                  dir={isFa ? 'rtl' : 'ltr'}
                  className={`group bg-[#10131d] hover:bg-[#191d2b] border border-[#d4a243]/50 hover:border-[#facc15] p-3 sm:p-4 transition-colors cursor-pointer flex flex-col justify-between ${
                    isFa ? 'text-right' : 'text-left'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
                      <span
                        className="w-5 h-5 sm:w-6 sm:h-6 rotate-45 border border-[#d4a243] flex items-center justify-center text-[10px] font-mono-num shrink-0"
                        style={{ backgroundColor: `${relic.accent}33`, color: relic.accent }}
                      >
                        <span className="-rotate-45">{idx + 1}</span>
                      </span>
                      <h3
                        className={
                          isFa
                            ? 'font-shahnameh text-sm sm:text-base font-bold text-[#fde68a]'
                            : 'font-display text-xs sm:text-sm font-bold text-[#fde68a]'
                        }
                      >
                        {isFa ? relic.persianName : relic.name}
                      </h3>
                    </div>
                    <p
                      className={`text-[11px] sm:text-xs text-[#cbd5e1] leading-relaxed ${
                        isFa ? 'font-persian-ui text-right' : ''
                      }`}
                    >
                      {isFa ? relic.persianDescription : relic.description}
                    </p>
                  </div>
                  <div
                    className={`mt-2.5 sm:mt-4 pt-1.5 sm:pt-2 border-t border-[#d4a243]/25 text-[10px] sm:text-[11px] font-bold text-[#d4a243] group-hover:text-[#fef08a] ${
                      isFa ? 'font-persian-ui' : 'tracking-wider uppercase'
                    }`}
                  >
                    {isFa ? `برگزیدن [${idx + 1}]` : `Forge Relic [${idx + 1}]`}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STATE 3: PAUSE MODAL CARD
      ===================================================================== */}
      {hud.state === 'paused' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-modal-title"
          className="fixed inset-0 flex items-center justify-center bg-[#05060a]/85 pointer-events-auto z-20 p-3"
        >
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            className="w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-[#090b12] border border-[#d4a243] p-4 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.95)] text-center"
          >
            <div
              className={`text-xs font-semibold text-[#d4a243] mb-1 ${
                isFa ? 'font-persian-ui' : 'tracking-widest uppercase'
              }`}
            >
              {isFa
                ? `${currentLevel.persianNumberLabel} · توقف`
                : currentLevel.khanNumber === 0
                ? 'Prologue · Paused'
                : `Khan ${currentLevel.khanNumber} · Paused`}
            </div>
            <h2
              id="pause-modal-title"
              className={`text-xl sm:text-2xl font-bold text-[#f8ecd1] mb-3 sm:mb-5 ${
                isFa ? 'font-shahnameh' : 'font-display'
              }`}
            >
              {isFa ? currentLevel.persianTitle : currentLevel.title}
            </h2>

            <div className="grid grid-cols-2 gap-3 mb-4 sm:mb-6 bg-[#06070c] border border-[#d4a243]/30 p-2.5 sm:p-3">
              <div>
                <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
                  {isFa ? 'امتیاز' : 'Score'}
                </div>
                <div className="text-base sm:text-lg font-mono-num font-bold text-[#f8ecd1]">{hud.score}</div>
              </div>
              <div>
                <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
                  {isFa ? 'شماره سفر' : 'Run Seed'}
                </div>
                <div className="text-base sm:text-lg font-mono-num font-bold text-[#d4a243]">#{hud.runSeed}</div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onResume}
                className={`w-full py-2 sm:py-2.5 px-4 bg-[#d4a243] hover:bg-[#eab64d] text-[#07080d] font-bold text-sm cursor-pointer ${
                  isFa ? 'font-shahnameh text-base' : 'font-display tracking-wider uppercase'
                }`}
              >
                {isFa ? 'ادامه نبرد' : 'Resume'}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2 sm:py-2.5 px-4 bg-[#121622] hover:bg-[#1c2233] text-[#f8ecd1] border border-[#d4a243]/50 font-semibold text-sm cursor-pointer"
              >
                {isFa ? 'آغازِ سفرِ تازه' : 'New Pilgrimage'}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2 px-4 bg-transparent hover:bg-[#121622] text-[#94a3b8] font-semibold text-sm cursor-pointer"
              >
                {isFa ? 'صفحه نخست' : 'Title Screen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STATE 4: ROGUELIKE RUN END (VICTORY / PERMADEATH DEFEAT) MODAL
      ===================================================================== */}
      {hud.state === 'gameover' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="outcome-modal-title"
          className="fixed inset-0 flex items-center justify-center bg-[#05060a]/88 pointer-events-auto z-20 p-3"
        >
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            className="w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-[#090b12] border border-[#d4a243] p-4 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.95)] text-center"
          >
            <div
              className={`text-xs font-bold text-[#d4a243] mb-1 ${
                isFa ? 'font-persian-ui' : 'tracking-[0.2em] uppercase'
              }`}
            >
              {hud.outcome === 'campaign_victory'
                ? isFa ? 'پیروزی بر هفت‌خوان مازندران' : 'Seven Trials Conquered'
                : isFa
                ? `درگذشت در ${currentLevel.persianNumberLabel}`
                : currentLevel.khanNumber === 0
                ? 'Fallen in Prologue'
                : `Fallen in Khan ${currentLevel.khanNumber}`}
            </div>

            <h2
              id="outcome-modal-title"
              className={`text-xl sm:text-2xl font-bold mb-2 sm:mb-3 ${
                hud.outcome === 'campaign_victory' ? 'text-[#f8ecd1]' : 'text-[#ef4444]'
              } ${isFa ? 'font-shahnameh' : 'font-display'}`}
            >
              {hud.outcome === 'campaign_victory'
                ? isFa ? 'دیوِ سپید به خاک افتاد و دیدهٔ کاووس روشن گشت' : 'Div-e Sepid Slain · Kay Kawus Restored'
                : isFa ? 'تهمتن به خاک افتاد' : 'Rostam Has Fallen'}
            </h2>

            <p
              className={
                isFa
                  ? 'font-shahnameh text-sm sm:text-base text-[#e6dcc6] mb-2 sm:mb-3'
                  : 'italic text-xs sm:text-sm text-[#e6dcc6] mb-2 sm:mb-3'
              }
            >
              {isFa
                ? `${currentLevel.persianVictoryMesra1} ❖ ${currentLevel.persianVictoryMesra2}`
                : currentLevel.couplet}
            </p>
            {hud.outcome === 'campaign_victory' && hud.activeDialogue && (
              <p className="text-xs text-[#d4a243]/95 bg-[#05060b]/75 border-y border-[#d4a243]/35 px-3 py-1.5 mb-3 sm:mb-5">
                {isFa ? hud.activeDialogue.persianText : `“${hud.activeDialogue.text}”`}
              </p>
            )}

            {/* 3 Tabular-Nums Roguelike Run Summary Stat Tiles */}
            <div className="grid grid-cols-3 gap-2 mb-4 sm:mb-6 bg-[#06070c] border border-[#d4a243]/35 p-2.5 sm:p-3">
              <div>
                <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
                  {isFa ? 'خوان' : 'Trial'}
                </div>
                <div className="text-sm sm:text-base font-mono-num font-bold text-[#f8ecd1]">
                  {isFa
                    ? currentLevel.khanNumber === 0
                      ? 'مقدمه'
                      : `${currentLevel.khanNumber} / ۷`
                    : currentLevel.khanNumber === 0
                    ? 'Prologue'
                    : `Khan ${currentLevel.khanNumber}/7`}
                </div>
              </div>
              <div>
                <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
                  {isFa ? 'دشمن / یادگار' : 'Slain / Relics'}
                </div>
                <div className="text-sm sm:text-base font-mono-num font-bold text-[#d4a243]">
                  {hud.kills} / {hud.relics.length}
                </div>
              </div>
              <div>
                <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
                  {isFa ? 'امتیاز / رکورد' : 'Score / Best'}
                </div>
                <div className="text-sm sm:text-base font-mono-num font-bold text-[#67e8f9]">
                  {hud.score} / {hud.bestScore}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-start="true"
                onClick={onStartRun}
                className={`w-full py-2.5 sm:py-3 px-4 bg-[#d4a243] hover:bg-[#eab64d] text-[#07080d] font-bold text-sm cursor-pointer ${
                  isFa ? 'font-shahnameh text-base' : 'font-display tracking-wider uppercase'
                }`}
              >
                {isFa ? 'آغازِ سفرِ تازه' : 'New Pilgrimage'}
              </button>

              <button
                type="button"
                onClick={onReturnTitle}
                className="w-full py-2 sm:py-2.5 px-4 bg-transparent hover:bg-[#121622] text-[#94a3b8] font-semibold text-sm cursor-pointer"
              >
                {isFa ? 'صفحه نخست' : 'Title Screen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MOBILE PORTRAIT OVERLAY: ROTATE TO LANDSCAPE PROMPT
      ===================================================================== */}
      {showRotatePrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isFa ? 'چرخش صفحه به حالت افقی' : 'Rotate device to landscape'}
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center bg-[#05070d]/96 backdrop-blur-sm p-6"
        >
          <div className="w-full max-w-xs bg-[#090b12] border border-[#d4a243]/75 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.95)] flex flex-col items-center text-center gap-4">
            {/* Animated Phone Rotation Icon */}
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
              onClick={handleRequestLandscapeFullscreen}
              className={`w-full py-2.5 px-4 bg-[#d4a243] hover:bg-[#eab64d] text-[#07080d] font-bold text-xs cursor-pointer transition-colors ${
                isFa ? 'font-persian-ui text-sm' : 'tracking-wider uppercase'
              }`}
            >
              {isFa ? 'تمام‌صفحه و حالت افقی' : 'Fullscreen Landscape'}
            </button>

            <button
              type="button"
              onClick={() => setPortraitDismissed(true)}
              className="text-[11px] text-[#94a3b8] hover:text-[#e2e8f0] underline underline-offset-4 cursor-pointer"
            >
              {isFa ? 'فعلاً در حالت عمودی ادامه بده' : 'Continue in portrait anyway'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
