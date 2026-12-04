import React from 'react';
import { DialogueEntry, HudSnapshot, LevelDef } from '../../game/types';
import { UiLang } from './types';
import { resolveUiAsset } from './portraits';

interface GameOverModalProps {
  lang: UiLang;
  currentLevel: LevelDef;
  outcome: HudSnapshot['outcome'];
  kills: number;
  relicCount: number;
  score: number;
  bestScore: number;
  activeDialogue: DialogueEntry | null;
  onStartRun: () => void;
  onReturnTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = React.memo(({
  lang,
  currentLevel,
  outcome,
  kills,
  relicCount,
  score,
  bestScore,
  activeDialogue,
  onStartRun,
  onReturnTitle,
}) => {
  const isFa = lang === 'fa';
  const isVictory = outcome === 'campaign_victory';
  const isNewBest = score > 0 && score >= bestScore;
  const cornerSrc = resolveUiAsset('dialogue-corner.webp');
  const emblemSrc = resolveUiAsset(isVictory ? 'simorgh-emblem.webp' : 'khan-crest.webp');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-modal-title"
      className="modal-backdrop-enter fixed inset-0 flex items-center justify-center bg-[#04050a]/90 pointer-events-auto z-[40] p-3"
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className={`modal-panel-enter relative w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-[#080a12] border p-4 sm:p-6 shadow-[0_24px_65px_rgba(0,0,0,0.96)] text-center ${
          isVictory ? 'border-[#eab64d]' : 'border-[#d4a243]/80'
        }`}
        style={{
          backgroundImage: isVictory
            ? 'radial-gradient(ellipse at 50% 0%, rgba(234,182,77,0.18) 0%, rgba(14,17,28,0.96) 52%, rgba(7,9,15,0.99) 100%)'
            : 'radial-gradient(ellipse at 50% 0%, rgba(185,28,28,0.16) 0%, rgba(12,13,22,0.96) 52%, rgba(7,8,14,0.99) 100%)',
        }}
      >
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute top-0 left-0 w-7 h-7 opacity-80 select-none" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute top-0 right-0 w-7 h-7 opacity-80 select-none -scale-x-100" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 opacity-70 select-none -scale-y-100" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 opacity-70 select-none -scale-x-100 -scale-y-100" />

        <img
          src={emblemSrc}
          alt=""
          draggable={false}
          className={`mx-auto object-contain select-none mb-1.5 ${
            isVictory
              ? 'w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_0_18px_rgba(234,182,77,0.5)]'
              : 'w-40 sm:w-48 h-7 opacity-90'
          }`}
        />

        <div
          className={`text-[11px] sm:text-xs font-bold mb-1 ${
            isVictory ? 'text-[#fde047]' : 'text-[#d4a243]'
          } ${isFa ? 'font-persian-ui' : 'tracking-[0.2em] uppercase'}`}
        >
          {isVictory
            ? isFa ? 'پیروزی بر هفت‌خوان مازندران' : 'Seven Trials Conquered'
            : isFa
            ? `درگذشت در ${currentLevel.persianNumberLabel}`
            : currentLevel.khanNumber === 0
            ? 'Fallen in Prologue'
            : `Fallen in Khan ${currentLevel.khanNumber}`}
        </div>

        <h2
          id="outcome-modal-title"
          className={`text-lg sm:text-2xl font-bold mb-1.5 sm:mb-2.5 ${
            isVictory ? 'text-[#fbf1da]' : 'text-[#f87171]'
          } ${isFa ? 'font-shahnameh' : 'font-display'}`}
        >
          {isVictory
            ? isFa ? 'دیوِ سپید به خاک افتاد و دیدهٔ کاووس روشن گشت' : 'Div-e Sepid Slain · Kay Kawus Restored'
            : isFa ? 'تهمتن به خاک افتاد' : 'Rostam Has Fallen'}
        </h2>

        <p
          className={
            isFa
              ? 'font-shahnameh text-xs sm:text-base text-[#e6dcc6] mb-2 sm:mb-3'
              : 'italic text-xs sm:text-sm text-[#e6dcc6] mb-2 sm:mb-3'
          }
        >
          {isFa
            ? `${currentLevel.persianVictoryMesra1} ❖ ${currentLevel.persianVictoryMesra2}`
            : currentLevel.couplet}
        </p>

        {isVictory && activeDialogue && (
          <p className="text-xs text-[#d4a243]/95 bg-[#05060b]/75 border-y border-[#d4a243]/35 px-3 py-1.5 mb-3 sm:mb-4">
            {isFa ? activeDialogue.persianText : `“${activeDialogue.text}”`}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2 mb-4 sm:mb-5 bg-[#05060c]/85 border border-[#d4a243]/35 p-2.5 sm:p-3">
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
          <div className="border-x border-[#d4a243]/20">
            <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
              {isFa ? 'دشمن / یادگار' : 'Slain / Relics'}
            </div>
            <div className="text-sm sm:text-base font-mono-num font-bold text-[#d4a243]">
              {kills} / {relicCount}
            </div>
          </div>
          <div>
            <div className={`text-[10px] text-[#94a3b8] flex items-center justify-center gap-1 ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
              <span>{isFa ? 'امتیاز / رکورد' : 'Score / Best'}</span>
            </div>
            <div className="text-sm sm:text-base font-mono-num font-bold text-[#67e8f9]">
              {score} / {bestScore}
            </div>
            {isNewBest && (
              <span className="inline-block mt-0.5 px-1.5 py-[1px] text-[8px] font-bold bg-[#d4a243]/25 border border-[#fde047]/70 text-[#fef08a] rounded-[2px]">
                {isFa ? 'رکورد تازه!' : 'NEW BEST'}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onStartRun}
            className={`w-full py-2.5 sm:py-3 px-4 bg-gradient-to-b from-[#e0b252] to-[#c4902c] hover:from-[#ecc165] hover:to-[#d4a243] text-[#07080d] font-bold text-sm transition-all active:scale-[0.98] cursor-pointer shadow-[0_4px_16px_rgba(212,162,67,0.3)] ${
              isFa ? 'font-shahnameh text-base' : 'font-display tracking-wider uppercase'
            }`}
          >
            {isFa ? 'آغازِ سفرِ تازه' : 'New Pilgrimage'}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 sm:py-2.5 px-4 bg-transparent hover:bg-[#111522] text-[#94a3b8] hover:text-[#e2e8f0] font-semibold text-sm transition-colors cursor-pointer"
          >
            {isFa ? 'صفحه نخست' : 'Title Screen'}
          </button>
        </div>
      </div>
    </div>
  );
});
