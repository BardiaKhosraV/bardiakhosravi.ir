import React, { useEffect, useState } from 'react';
import { BossId, MythicMechanicId } from '../../game/types';
import { UiLang } from './types';
import { resolveBossPortrait } from './portraits';

interface BossBarProps {
  lang: UiLang;
  bossId: BossId;
  persianName: string;
  bossName: string;
  mechanicId: MythicMechanicId;
  bossHp: number;
  bossGhostHp: number;
  bossMaxHp: number;
  bossVeiled: boolean;
  bossPhase: 1 | 2;
  bossTelegraphing: boolean;
}

export const BossBar: React.FC<BossBarProps> = React.memo(({
  lang,
  bossId,
  persianName,
  bossName,
  mechanicId,
  bossHp,
  bossGhostHp,
  bossMaxHp,
  bossVeiled,
  bossPhase,
  bossTelegraphing,
}) => {
  const [imgErr, setImgErr] = useState(false);
  const isFa = lang === 'fa';
  const safeMax = Math.max(1, bossMaxHp);
  const hpRatio = Math.max(0, Math.min(1, bossHp / safeMax));
  const ghostRatio = Math.max(hpRatio, Math.min(1, bossGhostHp / safeMax));
  const isPhase2 = bossPhase === 2;
  const portraitSrc = resolveBossPortrait(bossId);
  useEffect(() => { setImgErr(false); }, [portraitSrc]);

  const statusLabel = bossVeiled
    ? mechanicId === 'oasis_spring'
      ? isFa ? 'سراب' : 'MIRAGE'
      : isFa ? 'تاریکی' : 'VEIL'
    : `${bossHp}/${bossMaxHp}`;

  return (
    <div
      className={`relative w-full max-w-[235px] sm:max-w-[310px] md:max-w-[430px] flex items-center gap-2 sm:gap-2.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-sm transition-all duration-150 ${
        bossTelegraphing
          ? 'boss-bar-telegraph bg-[#19090d]/92 border border-[#fb7185]/85'
          : isPhase2
            ? 'bg-[#12080d]/90 border border-[#e11d48]/70 shadow-[0_0_14px_rgba(225,29,72,0.28)]'
            : 'bg-[#080a11]/90 border border-[#d4a243]/60 shadow-[0_4px_14px_rgba(0,0,0,0.65)]'
      }`}
    >
      {/* Subtle gilded top corner filigree accents */}
      <span className="pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l border-[#f3d37a]/80" />
      <span className="pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r border-[#f3d37a]/80" />
      <span className="pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l border-[#f3d37a]/60" />
      <span className="pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r border-[#f3d37a]/60" />

      {/* Circular Boss Portrait Medallion */}
      <div
        className={`relative shrink-0 w-7 h-7 sm:w-9 sm:h-9 rounded-full overflow-hidden border transition-all duration-150 ${
          bossTelegraphing
            ? 'border-[#fde047] ring-2 ring-[#f43f5e]/75 scale-105'
            : isPhase2
              ? 'boss-portrait-phase2 border-[#fb7185]'
              : 'border-[#d4a243]/80'
        } bg-[#100b14]`}
      >
        {!imgErr ? (
          <img
            src={portraitSrc}
            alt={bossName}
            draggable={false}
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover select-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[11px] font-bold text-[#f3d37a]">
            ❖
          </div>
        )}
        {bossTelegraphing && (
          <div className="absolute inset-0 bg-[#f43f5e]/25 flex items-center justify-center">
            <span className="text-[11px] sm:text-xs font-black text-[#fef08a] drop-shadow-[0_0_4px_rgba(0,0,0,0.95)]">
              !
            </span>
          </div>
        )}
      </div>

      {/* Name, Phase II Badge, HP Readout & Ornate Track */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1.5 mb-0.5 sm:mb-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              dir={isFa ? 'rtl' : 'ltr'}
              className={`truncate ${
                isFa
                  ? 'font-shahnameh text-[11px] sm:text-sm font-bold text-[#f8ecd1]'
                  : 'font-display text-[10px] sm:text-xs font-bold text-[#f8ecd1] tracking-wider uppercase'
              }`}
            >
              {isFa ? persianName : bossName}
            </span>
            {isPhase2 && (
              <span
                dir={isFa ? 'rtl' : 'ltr'}
                className="boss-phase-badge shrink-0 px-1 py-[1px] text-[8px] sm:text-[9px] font-bold tracking-wider uppercase rounded-[2px] bg-[#9f1239]/85 text-[#fef08a] border border-[#fb7185]/70 leading-none"
              >
                {isFa ? 'فاز ۲' : 'II'}
              </span>
            )}
          </div>

          <span
            className={`text-[9px] sm:text-[11px] font-mono-num font-semibold shrink-0 ${
              bossVeiled
                ? 'text-[#d8b4fe]'
                : bossTelegraphing
                  ? 'text-[#fde047]'
                  : 'text-[#fda4af]'
            }`}
          >
            {statusLabel}
          </span>
        </div>

        {/* HP Track with 50% Phase Notch & Smooth Golden Ghost Drain */}
        <div className="relative w-full h-2 sm:h-2.5 bg-[#05060b] border border-[#d4a243]/55 overflow-hidden rounded-[1px]">
          {/* Trailing golden damage chunk */}
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ca8a04] to-[#facc15] transition-transform duration-150 origin-left w-full"
            style={{ transform: `scaleX(${ghostRatio})` }}
          />
          {/* Live HP fill */}
          <div
            className={`absolute inset-y-0 left-0 transition-transform duration-75 origin-left w-full ${
              bossVeiled
                ? 'bg-gradient-to-r from-[#581c87] via-[#7e22ce] to-[#a855f7]'
                : isPhase2
                  ? 'bg-gradient-to-r from-[#881337] via-[#e11d48] to-[#fb7185]'
                  : 'bg-gradient-to-r from-[#7f1d1d] via-[#be123c] to-[#e11d48]'
            }`}
            style={{ transform: `scaleX(${hpRatio})` }}
          />
          {/* Subtle metallic top sheen */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-white/15" />

          {/* 50% Phase-II Threshold Notch */}
          <div
            className={`pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] ${
              isPhase2 ? 'bg-[#fda4af]/65' : 'bg-[#fef08a]/90 shadow-[0_0_4px_#facc15]'
            }`}
          />
        </div>
      </div>
    </div>
  );
});
