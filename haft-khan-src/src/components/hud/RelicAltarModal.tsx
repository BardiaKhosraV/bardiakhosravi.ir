import React from 'react';
import { DialogueEntry, LevelDef, RelicDef, RelicId } from '../../game/types';
import { UiLang } from './types';
import { resolveUiAsset } from './portraits';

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
  const simorghSrc = resolveUiAsset('simorgh-emblem.webp');
  const cornerSrc = resolveUiAsset('dialogue-corner.webp');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="relic-altar-title"
      className="modal-backdrop-enter fixed inset-0 flex items-center justify-center bg-[#04050a]/90 pointer-events-auto z-[40] p-2 sm:p-4"
    >
      <div
        className="modal-panel-enter relative w-full max-w-3xl max-h-[calc(100dvh-1rem)] overflow-y-auto bg-[#080a12] border border-[#d4a243]/80 p-3.5 sm:p-6 md:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.96)] text-center"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 0%, rgba(212,162,67,0.16) 0%, rgba(16,19,32,0.94) 48%, rgba(7,9,16,0.98) 100%)',
        }}
      >
        {/* Mirrored Tazhib Manuscript Corners */}
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute top-0 left-0 w-7 h-7 sm:w-9 sm:h-9 opacity-80 select-none" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute top-0 right-0 w-7 h-7 sm:w-9 sm:h-9 opacity-80 select-none -scale-x-100" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 sm:w-9 sm:h-9 opacity-70 select-none -scale-y-100" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 sm:w-9 sm:h-9 opacity-70 select-none -scale-x-100 -scale-y-100" />

        {/* Simorgh Sacred Phoenix Emblem */}
        <img
          src={simorghSrc}
          alt=""
          draggable={false}
          className="mx-auto w-14 h-14 sm:w-20 sm:h-20 object-contain mb-1 sm:mb-1.5 drop-shadow-[0_0_16px_rgba(212,162,67,0.45)] select-none"
        />

        <div
          className={`text-[10px] sm:text-xs font-bold text-[#d4a243] mb-0.5 ${
            isFa ? 'font-persian-ui' : 'tracking-[0.22em] uppercase'
          }`}
        >
          {isFa
            ? `${currentLevel.persianNumberLabel} به پیروزی رسید · محراب سیمرغ`
            : `Khan ${currentLevel.khanNumber} Cleared · Altar of Simorgh`}
        </div>

        <h2
          id="relic-altar-title"
          className={`text-base sm:text-2xl md:text-3xl font-bold text-[#fbf1da] mb-1 sm:mb-1.5 ${
            isFa ? 'font-shahnameh' : 'font-display'
          }`}
        >
          {isFa ? 'یادگاری برای خوانِ پیش‌رو برگزین' : 'Claim a Shahnameh Relic'}
        </h2>

        <p
          dir={isFa ? 'rtl' : 'ltr'}
          className={
            isFa
              ? 'font-shahnameh text-xs sm:text-base text-[#e5cfa0]/90 mb-2 sm:mb-3'
              : 'italic text-xs sm:text-sm text-[#e5cfa0]/90 mb-2 sm:mb-3'
          }
        >
          {isFa
            ? `${currentLevel.persianVictoryMesra1} ❖ ${currentLevel.persianVictoryMesra2}`
            : currentLevel.couplet}
        </p>

        {activeDialogue && (
          <p
            dir={isFa ? 'rtl' : 'ltr'}
            className="text-[10.5px] sm:text-xs text-[#e6dcc6]/90 bg-[#05060b]/75 border-y border-[#d4a243]/35 px-3 py-1 sm:py-1.5 mb-2.5 sm:mb-4 max-w-xl mx-auto"
          >
            <span className="text-[#d4a243] font-semibold">
              {isFa ? activeDialogue.persianSpeaker : activeDialogue.speaker}:{' '}
            </span>
            {isFa ? activeDialogue.persianText : `“${activeDialogue.text}”`}
          </p>
        )}

        <div className={`grid grid-cols-1 min-[540px]:grid-cols-3 gap-2.5 sm:gap-4 ${isFa ? 'text-right' : 'text-left'}`}>
          {choices.map((relic, idx) => (
            <button
              key={relic.id}
              type="button"
              onClick={() => onSelectRelic(relic.id)}
              dir={isFa ? 'rtl' : 'ltr'}
              style={{ animationDelay: `${70 + idx * 75}ms` }}
              className={`relic-card-enter relic-card-sheen group relative overflow-hidden bg-gradient-to-b from-[#121624]/95 to-[#090c14]/98 hover:from-[#1a1f33] hover:to-[#0f1320] border border-[#d4a243]/50 hover:border-[#fde047] p-3 sm:p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(212,162,67,0.22)] active:scale-[0.98] cursor-pointer flex flex-col justify-between ${
                isFa ? 'text-right' : 'text-left'
              }`}
            >
              {/* Top accent hairline */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-[2px] opacity-85"
                style={{ background: `linear-gradient(90deg, transparent, ${relic.accent}, transparent)` }}
              />

              <div>
                <div className="flex items-center justify-between gap-2 mb-2 sm:mb-2.5">
                  <span
                    className="w-5 h-5 sm:w-6 sm:h-6 rotate-45 border border-[#d4a243]/90 flex items-center justify-center text-[10px] font-mono-num font-bold shrink-0 shadow-[0_0_10px_rgba(212,162,67,0.25)]"
                    style={{ backgroundColor: `${relic.accent}28`, color: relic.accent }}
                  >
                    <span className="-rotate-45">{idx + 1}</span>
                  </span>
                  <h3
                    className={
                      isFa
                        ? 'font-shahnameh text-sm sm:text-base font-bold text-[#fde68a] group-hover:text-[#fef9c3] transition-colors'
                        : 'font-display text-xs sm:text-sm font-bold text-[#fde68a] group-hover:text-[#fef9c3] transition-colors'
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
                className={`mt-2.5 sm:mt-4 pt-1.5 sm:pt-2 border-t border-[#d4a243]/25 flex items-center justify-between text-[10px] sm:text-[11px] font-bold text-[#d4a243] group-hover:text-[#fef08a] ${
                  isFa ? 'font-persian-ui' : 'tracking-wider uppercase'
                }`}
              >
                <span>{isFa ? `برگزیدن [${idx + 1}]` : `Forge Relic [${idx + 1}]`}</span>
                <span aria-hidden="true" className="opacity-70 group-hover:opacity-100">❖</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
});
