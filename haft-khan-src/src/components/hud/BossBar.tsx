import React from 'react';
import { MythicMechanicId } from '../../game/types';
import { UiLang } from './types';

interface BossBarProps {
  lang: UiLang;
  persianName: string;
  bossName: string;
  mechanicId: MythicMechanicId;
  bossHp: number;
  bossGhostHp: number;
  bossMaxHp: number;
  bossVeiled: boolean;
}

export const BossBar: React.FC<BossBarProps> = React.memo(({
  lang,
  persianName,
  bossName,
  mechanicId,
  bossHp,
  bossGhostHp,
  bossMaxHp,
  bossVeiled,
}) => {
  const isFa = lang === 'fa';
  const safeMax = Math.max(1, bossMaxHp);

  return (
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
          {isFa ? persianName : bossName}
        </span>
        <span className="text-[10px] sm:text-[11px] font-mono-num font-semibold text-[#fda4af] shrink-0">
          {bossVeiled
            ? mechanicId === 'oasis_spring'
              ? isFa ? 'سراب' : 'MIRAGE'
              : isFa ? 'تاریکی' : 'VEIL'
            : `${bossHp}/${bossMaxHp}`}
        </span>
      </div>
      <div className="relative w-full h-1.5 sm:h-2 bg-[#05060a] border border-[#d4a243]/50 overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 bg-[#d4a243] transition-transform duration-150 origin-left w-full"
          style={{ transform: `scaleX(${Math.max(0, bossGhostHp / safeMax)})` }}
        />
        <div
          className={`absolute inset-y-0 left-0 transition-transform duration-75 origin-left w-full ${
            bossVeiled ? 'bg-[#7e22ce]' : 'bg-[#be123c]'
          }`}
          style={{ transform: `scaleX(${Math.max(0, bossHp / safeMax)})` }}
        />
      </div>
    </div>
  );
});
