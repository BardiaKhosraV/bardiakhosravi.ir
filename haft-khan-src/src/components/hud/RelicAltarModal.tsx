import React from 'react';
import { DialogueEntry, LevelDef, RelicDef, RelicId } from '../../game/types';
import { UiLang } from './types';

interface RelicAltarModalProps {
  lang: UiLang;
  currentLevel: LevelDef;
  choices: RelicDef[];
  activeDialogue: DialogueEntry | null;
  onSelectRelic: (id: RelicId) => void;
}

export const RelicAltarModal: React.FC<RelicAltarModalProps> = React.memo(({
  lang,
  currentLevel,
  choices,
  activeDialogue,
  onSelectRelic,
}) => {
  const isFa = lang === 'fa';
  return (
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
        {activeDialogue && (
          <p
            dir={isFa ? 'rtl' : 'ltr'}
            className="text-[11px] sm:text-xs text-[#e6dcc6]/90 bg-[#05060b]/75 border-y border-[#d4a243]/35 px-3 py-1 sm:py-1.5 mb-3 sm:mb-5 max-w-xl mx-auto"
          >
            <span className="text-[#d4a243] font-semibold">
              {isFa ? activeDialogue.persianSpeaker : activeDialogue.speaker}:{' '}
            </span>
            {isFa ? activeDialogue.persianText : `“${activeDialogue.text}”`}
          </p>
        )}

        <div className={`grid grid-cols-1 min-[560px]:grid-cols-3 gap-2.5 sm:gap-4 ${isFa ? 'text-right' : 'text-left'}`}>
          {choices.map((relic, idx) => (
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
  );
});
