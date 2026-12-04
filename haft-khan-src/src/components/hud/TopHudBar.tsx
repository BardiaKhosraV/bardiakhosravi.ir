import React, { useEffect, useState } from 'react';
import { HudSnapshot, LevelDef } from '../../game/types';
import { UiLang } from './types';
import { resolveUiAsset } from './portraits';

interface TopHudBarProps {
  hud: HudSnapshot;
  currentLevel: LevelDef;
  lang: UiLang;
  muted: boolean;
  isTouch: boolean;
  isShort: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onPauseToggle: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = React.memo(({
  hud,
  currentLevel,
  lang,
  muted,
  isTouch,
  isShort,
  isFullscreen,
  onToggleFullscreen,
  onToggleLang,
  onToggleMute,
  onRestart,
  onPauseToggle,
}) => {
  const [heroImgErr, setHeroImgErr] = useState(false);
  const isFa = lang === 'fa';
  const hpRatio = Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)));
  const ghostRatio = Math.max(hpRatio, Math.min(1, hud.ghostHp / Math.max(1, hud.maxHp)));
  const spiritRatio = Math.max(0, Math.min(1, hud.spirit / Math.max(1, hud.maxSpirit)));
  const spiritReady = hud.khan2Phase === 'track_ram' ? hud.spirit >= 15 : hud.spirit >= 50;
  const lowHp = hud.hp > 0 && hud.hp <= Math.max(1, Math.floor(hud.maxHp * 0.25));
  const isDesert = currentLevel.mechanicId === 'oasis_spring';
  const heatRatio = Math.max(0, Math.min(1, hud.desertHeat / 100));
  const isRakhsh = hud.playableHero === 'rakhsh';
  const heroPortrait = resolveUiAsset(isRakhsh ? 'portraits/rakhsh.webp' : 'portraits/rostam.webp');
  useEffect(() => { setHeroImgErr(false); }, [heroPortrait]);

  return (
    <div className="flex items-start justify-between gap-2 w-full">
      {/* Top-Left Cluster: Gilded Vitality, Spirit, Dodge & Flasks Frame */}
      <div
        className={`relative bg-[#080a12]/88 border shadow-[0_6px_20px_rgba(0,0,0,0.85)] select-none flex flex-col transition-colors duration-200 ${
          lowHp
            ? 'hud-low-hp-pulse border-[#ef4444]/85'
            : 'border-[#d4a243]/60'
        } ${
          isShort
            ? 'px-2 py-1.5 w-[204px] sm:w-[244px] gap-1'
            : 'px-2.5 py-2 w-[224px] sm:w-[268px] md:w-[288px] gap-1.5'
        }`}
        aria-label={isFa ? `سلامت: ${hud.hp} از ${hud.maxHp}` : `Health: ${hud.hp} of ${hud.maxHp}`}
      >
        {/* Subtle Persian manuscript corner ticks */}
        <span className="pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l border-[#f3d37a]/85" />
        <span className="pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r border-[#f3d37a]/85" />
        <span className="pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l border-[#f3d37a]/65" />
        <span className="pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r border-[#f3d37a]/65" />

        <div className="flex items-center gap-2">
          {/* Compact Hero Portrait Medallion */}
          <div
            className={`relative shrink-0 rounded-full overflow-hidden border bg-[#0e1019] ${
              lowHp
                ? 'border-[#f87171] shadow-[0_0_8px_rgba(239,68,68,0.65)]'
                : 'border-[#d4a243]/80 shadow-[0_0_8px_rgba(212,162,67,0.3)]'
            } ${isShort ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9'}`}
          >
            {!heroImgErr ? (
              <img
                src={heroPortrait}
                alt={isRakhsh ? 'Rakhsh' : 'Rostam'}
                draggable={false}
                onError={() => setHeroImgErr(true)}
                className="w-full h-full object-cover select-none"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#f3d37a]">
                ❖
              </div>
            )}
          </div>

          {/* Vitality & Spirit Bars Stack */}
          <div className="flex-1 min-w-0 flex flex-col gap-1">
            {/* Row 1: Hero Name + HP + Flasks */}
            <div className="flex items-center justify-between gap-1 text-[10px] leading-none">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`font-bold tracking-wider uppercase truncate ${
                    lowHp ? 'text-[#fecaca]' : 'text-[#f8ecd1]'
                  }`}
                >
                  {isRakhsh
                    ? isFa ? 'رخش' : 'RAKHSH'
                    : isFa ? 'رستم' : 'ROSTAM'}
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    lowHp ? 'text-[#f87171]' : 'text-[#e6dcc6]/90'
                  }`}
                >
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              <div
                className="flex items-center gap-1 shrink-0"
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
                      i < hud.flasks
                        ? 'bg-gradient-to-b from-[#f43f5e] to-[#9f1239] shadow-[0_0_5px_rgba(244,63,94,0.65)]'
                        : 'bg-[#070910]'
                    }`}
                  />
                ))}
                {!isTouch && (
                  <span className="text-[9px] font-mono-num text-[#d4a243]/90 ml-0.5">[Q]</span>
                )}
              </div>
            </div>

            {/* Row 2: Crimson Vitality Bar with Golden Ghost Trail */}
            <div className="relative h-2 sm:h-2.5 w-full bg-[#060810] border border-[#d4a243]/45 overflow-hidden rounded-[1px]">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#b45309] to-[#facc15] transition-[width] duration-200"
                style={{ width: `${ghostRatio * 100}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-100 ${
                  lowHp
                    ? 'bg-gradient-to-r from-[#991b1b] via-[#ef4444] to-[#fca5a5]'
                    : 'bg-gradient-to-r from-[#881337] via-[#be123c] to-[#e11d48]'
                }`}
                style={{ width: `${hpRatio * 100}%` }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-white/15" />
            </div>

            {/* Row 3: Farr-e Izadi Spirit Bar + Dodge Readiness Indicator */}
            <div className="flex items-center gap-1.5">
              <div className="relative h-1.5 flex-1 bg-[#060810] border border-[#25b0c4]/40 overflow-hidden rounded-[1px]">
                <div
                  className={`relative h-full transition-[width] duration-100 overflow-hidden ${
                    spiritReady
                      ? 'bg-gradient-to-r from-[#0891b2] via-[#22d3ee] to-[#a5f3fc] shadow-[0_0_7px_rgba(103,232,249,0.75)]'
                      : 'bg-[#0e7490]'
                  }`}
                  style={{ width: `${spiritRatio * 100}%` }}
                >
                  {spiritReady && (
                    <div className="spirit-ready-shimmer absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                  )}
                </div>
              </div>
              <span
                className={`text-[9px] font-mono-num leading-none shrink-0 ${
                  spiritReady ? 'text-[#67e8f9] font-bold' : 'text-[#25b0c4]/85'
                }`}
              >
                {isTouch ? hud.spirit : `[K] ${hud.spirit}`}
              </span>
              {/* Subtle Dodge-Ready Diamond Pip */}
              <span
                title={isFa ? 'آمادگی گریز' : 'Dodge Ready'}
                className={`inline-block w-1.5 h-1.5 rotate-45 border shrink-0 transition-all duration-150 ${
                  hud.dodgeReady
                    ? 'bg-[#fde047] border-[#fef9c3] shadow-[0_0_5px_rgba(253,224,71,0.8)]'
                    : 'bg-[#0b0e17] border-[#64748b]/60 opacity-45'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Khan I: Sleeping Rostam Bed Vigilance */}
        {isRakhsh && (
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
              <span className="px-1 py-0.5 border border-[#fde047] bg-[#7f1d1d]/85 text-[#fef08a] text-[8px] font-bold uppercase animate-pulse">
                {isFa ? 'پشتِ شیر' : 'BITE BACK'}
              </span>
            )}
          </div>
        )}

        {/* Khan II: Desert Thirst Gauge & Ram Tracking Badge */}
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
                {hud.ramAnchored
                  ? isFa ? 'میشِ ثابت' : 'RAM ANCHORED'
                  : hud.ramInSanctuary
                  ? isFa ? 'ردپای میش' : 'ON TRAIL'
                  : isFa ? 'در آفتاب' : 'OFF TRAIL'}
              </span>
            ) : null}
          </div>
        )}

        {/* Contextual Objective Clue */}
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
              ? isTouch
                ? 'تاخت میش: شکستن صخره و باد فیروزه‌ای · فراخوان/ثابت‌کردن میش با دکمه ضربه'
                : '[K] تاخت میش (سراب، صخره و باد فیروزه‌ای) · [J] فراخوان یا ثابت‌کردن میش'
              : isTouch
              ? 'Skill: Charge Ram (Mirages, Monoliths & Updrafts) · Attack: Call / Anchor Ram'
              : '[K] Ram Charge (Mirages, Monoliths & Updrafts) · [J] Call / Anchor Ram'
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
            ? (isTouch
                ? currentLevel.persianMechanicClue.replace(/\s*\[[^\]]+\]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim()
                : currentLevel.persianMechanicClue)
            : (isTouch
                ? currentLevel.mechanicClue.replace(/\s*\[[^\]]+\]\s*/g, ' ').replace(/\s{2,}/g, ' ').trim()
                : currentLevel.mechanicClue)}
        </div>

        {/* Owned Simorgh Relics Strip */}
        {hud.relics.length > 0 && !isShort && (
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
                <span style={{ color: rel.accent }}>◆</span> {isFa ? rel.persianName : rel.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Top-Right Cluster: Score + Live Combo Pill + Ornate Utility Buttons */}
      <div className="flex flex-col items-end gap-1.5">
        <div className="flex items-start gap-1.5 sm:gap-2">
          <div className="relative bg-[#080a12]/88 border border-[#d4a243]/65 px-2 sm:px-3 py-1 sm:py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.85)] text-right">
            <span className="pointer-events-none absolute -top-px -left-px w-1.5 h-1.5 border-t border-l border-[#f3d37a]/80" />
            <span className="pointer-events-none absolute -bottom-px -right-px w-1.5 h-1.5 border-b border-r border-[#f3d37a]/80" />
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
                  onToggleFullscreen();
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#080a12]/90 hover:bg-[#191d2b] active:scale-95 border border-[#d4a243]/65 hover:border-[#f3d37a] flex items-center justify-center text-[#f8ecd1] transition-all cursor-pointer"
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
              className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#080a12]/90 hover:bg-[#191d2b] active:scale-95 border border-[#d4a243]/65 hover:border-[#f3d37a] flex items-center justify-center text-[#fde68a] font-shahnameh font-bold text-[11px] sm:text-xs transition-all cursor-pointer"
            >
              {isFa ? 'فا' : 'EN'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              title={muted ? (isFa ? 'فعال‌سازی صدا [M]' : 'Unmute Audio [M]') : (isFa ? 'قطع صدا [M]' : 'Mute Audio [M]')}
              aria-label={muted ? (isFa ? 'فعال‌سازی صدا [M]' : 'Unmute Audio [M]') : (isFa ? 'قطع صدا [M]' : 'Mute Audio [M]')}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#080a12]/90 hover:bg-[#191d2b] active:scale-95 border border-[#d4a243]/65 hover:border-[#f3d37a] flex items-center justify-center text-[#f8ecd1] transition-all cursor-pointer"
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
              className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#080a12]/90 hover:bg-[#191d2b] active:scale-95 border border-[#d4a243]/65 hover:border-[#f3d37a] flex items-center justify-center text-[#f8ecd1] transition-all cursor-pointer"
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
              className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 bg-[#080a12]/90 hover:bg-[#191d2b] active:scale-95 border border-[#d4a243]/65 hover:border-[#f3d37a] flex items-center justify-center text-[#f8ecd1] transition-all cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="#d4a243">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Live Combat Combo Counter Pill */}
        {hud.comboCount >= 2 && (
          <div
            key={hud.comboCount}
            dir={isFa ? 'rtl' : 'ltr'}
            className="combo-pop-enter inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-gradient-to-r from-[#290b0f]/92 via-[#451314]/90 to-[#1c130a]/92 border border-[#f59e0b]/80 shadow-[0_0_12px_rgba(245,158,11,0.35)]"
          >
            <span className="font-mono-num text-xs sm:text-sm font-black text-[#fde047]">
              ×{hud.comboCount}
            </span>
            <span
              className={`text-[9px] sm:text-[10px] font-bold tracking-wider uppercase text-[#fef3c7] ${
                isFa ? 'font-persian-ui' : 'font-display'
              }`}
            >
              {isFa ? 'ضربه پیاپی' : 'COMBO'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
});
