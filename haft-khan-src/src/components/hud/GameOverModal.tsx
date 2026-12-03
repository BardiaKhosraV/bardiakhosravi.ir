import React from 'react';
import { DialogueEntry, HudSnapshot, LevelDef } from '../../game/types';
import { UiLang } from './types';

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

  return (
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
          className={`text-xl sm:text-2xl font-bold mb-2 sm:mb-3 ${
            isVictory ? 'text-[#f8ecd1]' : 'text-[#ef4444]'
          } ${isFa ? 'font-shahnameh' : 'font-display'}`}
        >
          {isVictory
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
        {isVictory && activeDialogue && (
          <p className="text-xs text-[#d4a243]/95 bg-[#05060b]/75 border-y border-[#d4a243]/35 px-3 py-1.5 mb-3 sm:mb-5">
            {isFa ? activeDialogue.persianText : `“${activeDialogue.text}”`}
          </p>
        )}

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
              {kills} / {relicCount}
            </div>
          </div>
          <div>
            <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
              {isFa ? 'امتیاز / رکورد' : 'Score / Best'}
            </div>
            <div className="text-sm sm:text-base font-mono-num font-bold text-[#67e8f9]">
              {score} / {bestScore}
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
  );
});
