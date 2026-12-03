import React from 'react';
import { LEVELS } from '../../game/levels';
import { UiLang } from './types';

interface TitleScreenProps {
  lang: UiLang;
  muted: boolean;
  isTouch: boolean;
  isShort: boolean;
  isFullscreen: boolean;
  highestKhan: number;
  lastKhan: number;
  onStartRun: () => void;
  onStartFromKhan: (khanIdx: number) => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onRequestLandscapeFullscreen: () => void;
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷'];

export const TitleScreen: React.FC<TitleScreenProps> = React.memo(({
  lang,
  muted,
  isTouch,
  isShort,
  isFullscreen,
  highestKhan,
  lastKhan,
  onStartRun,
  onStartFromKhan,
  onToggleLang,
  onToggleMute,
  onToggleFullscreen,
  onRequestLandscapeFullscreen,
}) => {
  const isFa = lang === 'fa';
  const resumeIdx = lastKhan > 0 ? lastKhan : highestKhan;

  return (
    <main className="flex flex-col justify-between h-full w-full max-w-6xl mx-auto">
      <div
        className={`flex flex-col items-center text-center w-full max-w-[390px] pointer-events-auto ${
          isShort
            ? 'mt-1 ml-1 sm:ml-4 max-w-[300px]'
            : 'mt-6 sm:mt-10 md:mt-16 ml-1 md:ml-8'
        }`}
      >
        <svg
          viewBox="0 0 420 148"
          className={`w-full h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] ${
            isShort ? 'max-w-[235px] mb-1.5' : 'max-w-[320px] sm:max-w-[370px] mb-3'
          }`}
          role="img"
          aria-label={isFa ? 'هفت‌خوانِ رستم' : 'Haft Khan: The Seven Trials of Rostam'}
        >
          <path d="M175 18 L202 18 M218 18 L245 18" stroke="#d4a243" strokeWidth="1.2" strokeOpacity="0.7" />
          <circle cx="210" cy="18" r="6" fill="none" stroke="#d4a243" strokeWidth="1.8" />
          <path d="M204 14 L200 7 M216 14 L220 7" stroke="#d4a243" strokeWidth="2" strokeLinecap="round" />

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

          <line x1="36" y1="88" x2="196" y2="88" stroke="#d4a243" strokeWidth="1" strokeOpacity="0.65" />
          <polygon points="210,83 215,88 210,93 205,88" fill="#d4a243" />
          <line x1="224" y1="88" x2="384" y2="88" stroke="#d4a243" strokeWidth="1" strokeOpacity="0.65" />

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

        <p
          dir={isFa ? 'rtl' : 'ltr'}
          className={`text-[#f3e8d2] hud-stroke ${
            isShort ? 'mb-3 text-xs' : 'mb-6 sm:mb-9 text-sm md:text-base'
          } ${isFa ? 'font-shahnameh text-center' : 'italic tracking-wide text-center'}`}
        >
          {isFa
            ? 'به نامِ خداوندِ جان و خرد ❖ کزین برتر اندیشه برنگذرد'
            : 'Seven trials of fire and shadow await the champion of Iran.'}
        </p>

        <div className={`flex flex-col items-center ${isShort ? 'gap-2' : 'gap-4'}`}>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {highestKhan > 0 && (
              <button
                type="button"
                data-continue="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (isTouch) onRequestLandscapeFullscreen();
                  onStartFromKhan(resumeIdx);
                }}
                className={`group relative bg-[#d4a243] hover:bg-[#eab64d] text-[#07080d] border border-[#f5d07a] shadow-[0_8px_28px_rgba(0,0,0,0.88)] transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  isShort ? 'px-4 py-1.5' : 'px-6 py-2.5'
                }`}
              >
                <span className="w-1.5 h-1.5 rotate-45 bg-[#07080d]" />
                <span
                  className={
                    isFa
                      ? `font-shahnameh font-bold tracking-wide ${isShort ? 'text-sm' : 'text-lg'}`
                      : `font-display font-bold tracking-[0.12em] uppercase ${isShort ? 'text-xs' : 'text-sm'}`
                  }
                >
                  {isFa
                    ? `ادامه از خوان ${PERSIAN_DIGITS[resumeIdx] ?? resumeIdx}`
                    : `Continue Khan ${resumeIdx}`}
                </span>
              </button>
            )}

            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                if (isTouch) onRequestLandscapeFullscreen();
                onStartRun();
              }}
              className={`group relative bg-[#0e1018]/92 hover:bg-[#1b1924] text-[#f8ecd1] border border-[#d4a243] shadow-[0_8px_28px_rgba(0,0,0,0.88)] transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2.5 ${
                isShort
                  ? highestKhan > 0 ? 'px-4 py-1.5' : 'px-6 py-2'
                  : highestKhan > 0 ? 'px-5 py-2.5' : 'px-9 py-3'
              }`}
            >
              <span className="w-1.5 h-1.5 rotate-45 bg-[#d4a243] group-hover:scale-125 transition-transform" />
              <span
                className={
                  isFa
                    ? `font-shahnameh font-bold tracking-wide ${
                        isShort
                          ? highestKhan > 0 ? 'text-sm' : 'text-base'
                          : highestKhan > 0 ? 'text-base' : 'text-xl'
                      }`
                    : `font-display font-bold tracking-[0.14em] uppercase ${
                        isShort ? 'text-xs' : highestKhan > 0 ? 'text-sm' : 'text-base'
                      }`
                }
              >
                {highestKhan > 0
                  ? isFa ? 'از ابتدا' : 'New Run'
                  : isFa ? 'آغازِ هفت‌خوان' : 'Begin Pilgrimage'}
              </span>
              <span className="w-1.5 h-1.5 rotate-45 bg-[#d4a243] group-hover:scale-125 transition-transform" />
            </button>
          </div>

          {highestKhan > 0 && (
            <div
              dir={isFa ? 'rtl' : 'ltr'}
              aria-label={isFa ? 'انتخاب خوان‌های بازشده' : 'Unlocked Trials Selector'}
              className="flex items-center justify-center gap-1"
            >
              {LEVELS.map((lvl) => {
                const unlocked = lvl.khanNumber <= highestKhan;
                const isCurrent = lvl.khanNumber === resumeIdx;
                const faNum = PERSIAN_DIGITS[lvl.khanNumber] ?? String(lvl.khanNumber);
                return (
                  <button
                    key={lvl.khanNumber}
                    type="button"
                    disabled={!unlocked}
                    title={
                      unlocked
                        ? isFa ? lvl.persianTitle : lvl.title
                        : isFa ? 'قفل‌شده' : 'Locked'
                    }
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (isTouch) onRequestLandscapeFullscreen();
                      onStartFromKhan(lvl.khanNumber);
                    }}
                    className={`w-6 h-6 text-[10px] font-bold border transition-colors flex items-center justify-center ${
                      unlocked
                        ? isCurrent
                          ? 'bg-[#d4a243]/25 border-[#fde68a] text-[#fde68a] cursor-pointer'
                          : 'bg-[#090b12]/88 border-[#d4a243]/60 text-[#f8ecd1] hover:border-[#fde68a] cursor-pointer'
                        : 'bg-[#090b12]/45 border-[#475569]/35 text-[#64748b] opacity-35 pointer-events-none'
                    }`}
                  >
                    {isFa ? faNum : lvl.khanNumber === 0 ? 'P' : lvl.khanNumber}
                  </button>
                );
              })}
            </div>
          )}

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
                    onToggleFullscreen();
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
  );
});
