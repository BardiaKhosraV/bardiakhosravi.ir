import React from 'react';
import { LevelDef } from '../../game/types';
import { UiLang } from './types';

interface PauseModalProps {
  lang: UiLang;
  currentLevel: LevelDef;
  score: number;
  runSeed: number;
  hapticsEnabled: boolean;
  hapticsSupported: boolean;
  onResume: () => void;
  onToggleHaptics: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = React.memo(({
  lang,
  currentLevel,
  score,
  runSeed,
  hapticsEnabled,
  hapticsSupported,
  onResume,
  onToggleHaptics,
  onRestart,
  onReturnTitle,
}) => {
  const isFa = lang === 'fa';
  return (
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
            <div className="text-base sm:text-lg font-mono-num font-bold text-[#f8ecd1]">{score}</div>
          </div>
          <div>
            <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
              {isFa ? 'شماره سفر' : 'Run Seed'}
            </div>
            <div className="text-base sm:text-lg font-mono-num font-bold text-[#d4a243]">#{runSeed}</div>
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
          {hapticsSupported && (
            <button
              type="button"
              onClick={onToggleHaptics}
              className="w-full py-2 px-4 bg-[#121622] hover:bg-[#1c2233] text-[#e6dcc6] border border-[#d4a243]/35 font-semibold text-xs sm:text-sm cursor-pointer flex items-center justify-between"
            >
              <span>{isFa ? 'لرزش لمسی (ویبره)' : 'Haptic Vibration'}</span>
              <span className={hapticsEnabled ? 'text-[#67e8f9] font-bold' : 'text-[#94a3b8]'}>
                {hapticsEnabled ? (isFa ? 'روشن' : 'ON') : (isFa ? 'خاموش' : 'OFF')}
              </span>
            </button>
          )}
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
  );
});
