import React, { useState } from 'react';
import { UiLang } from './types';
import { resolveUiAsset } from './portraits';

interface TitleScreenProps {
  lang: UiLang;
  muted: boolean;
  isTouch: boolean;
  isShort: boolean;
  isFullscreen: boolean;
  onStartRun: () => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onRequestLandscapeFullscreen: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = React.memo(({
  lang,
  muted,
  isTouch,
  isShort,
  isFullscreen,
  onStartRun,
  onToggleLang,
  onToggleMute,
  onToggleFullscreen,
  onRequestLandscapeFullscreen,
}) => {
  const [crestErr, setCrestErr] = useState(false);
  const isFa = lang === 'fa';
  const titleCrestSrc = resolveUiAsset('title-crest.webp');

  return (
    <main className="flex flex-col justify-between h-full w-full max-w-6xl mx-auto">
      <div
        className={`title-stagger-enter flex flex-col items-center text-center w-full pointer-events-auto ${
          isShort
            ? 'mt-0.5 ml-1 sm:ml-4 max-w-[300px]'
            : 'mt-4 sm:mt-8 md:mt-12 ml-1 md:ml-8 max-w-[395px]'
        }`}
      >
        {/* Bespoke Shahnameh Crown & Bull-Headed Mace Crest */}
        {!crestErr && (
          <img
            src={titleCrestSrc}
            alt=""
            draggable={false}
            onError={() => setCrestErr(true)}
            className={`object-contain select-none drop-shadow-[0_6px_18px_rgba(0,0,0,0.92)] ${
              isShort ? 'w-32 h-14 -mb-1' : 'w-48 sm:w-56 h-20 sm:h-24 -mb-1'
            }`}
          />
        )}

        {/* Monumental Unilingual Calligraphic Wordmark */}
        <svg
          viewBox="0 0 420 118"
          className={`w-full h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] ${
            isShort ? 'max-w-[235px] mb-1' : 'max-w-[320px] sm:max-w-[375px] mb-2.5'
          }`}
          role="img"
          aria-label={isFa ? 'هفت‌خوانِ رستم' : 'Haft Khan: The Seven Trials of Rostam'}
        >
          <text
            x="210"
            y="46"
            textAnchor="middle"
            fill="#fbf1da"
            fontFamily={isFa ? 'Amiri, Vazirmatn, Almarai, serif' : 'Cinzel, Georgia, serif'}
            fontWeight="700"
            fontSize={isFa ? '44' : '30'}
            letterSpacing={isFa ? undefined : '4'}
          >
            {isFa ? 'هفت‌خوانِ رستم' : 'THE SEVEN TRIALS'}
          </text>

          <line x1="36" y1="68" x2="196" y2="68" stroke="#d4a243" strokeWidth="1" strokeOpacity="0.7" />
          <polygon points="210,63 215,68 210,73 205,68" fill="#d4a243" />
          <line x1="224" y1="68" x2="384" y2="68" stroke="#d4a243" strokeWidth="1" strokeOpacity="0.7" />

          <text
            x="210"
            y="102"
            textAnchor="middle"
            fill="#d4a243"
            fontFamily={isFa ? 'Vazirmatn, Almarai, Amiri, serif' : 'Cinzel, Georgia, serif'}
            fontWeight="700"
            fontSize={isFa ? '19' : '21'}
            letterSpacing={isFa ? undefined : '5'}
          >
            {isFa ? 'حماسهٔ پهلوانی شاهنامه' : 'HAFT KHAN OF ROSTAM'}
          </text>
        </svg>

        <p
          dir={isFa ? 'rtl' : 'ltr'}
          className={`text-[#f3e8d2] hud-stroke ${
            isShort ? 'mb-2.5 text-xs' : 'mb-5 sm:mb-7 text-sm md:text-base'
          } ${isFa ? 'font-shahnameh text-center' : 'italic tracking-wide text-center'}`}
        >
          {isFa
            ? 'به نامِ خداوندِ جان و خرد ❖ کزین برتر اندیشه برنگذرد'
            : 'Seven trials of fire and shadow await the champion of Iran.'}
        </p>

        <div className={`flex flex-col items-center ${isShort ? 'gap-2' : 'gap-4'}`}>
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              if (isTouch) onRequestLandscapeFullscreen();
              onStartRun();
            }}
            className={`relic-card-sheen group relative overflow-hidden bg-gradient-to-b from-[#161826]/95 to-[#0b0d15]/95 hover:from-[#221f2f] hover:to-[#12131f] text-[#fbf1da] border border-[#d4a243] hover:border-[#fde047] shadow-[0_8px_28px_rgba(0,0,0,0.9),0_0_16px_rgba(212,162,67,0.18)] transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-3 ${
              isShort ? 'px-6 py-1.5' : 'px-9 py-3'
            }`}
          >
            <span className="w-1.5 h-1.5 rotate-45 bg-[#d4a243] group-hover:scale-125 group-hover:bg-[#fde047] transition-all" />
            <span
              className={
                isFa
                  ? `font-shahnameh font-bold tracking-wide ${isShort ? 'text-base' : 'text-xl'}`
                  : `font-display font-bold tracking-[0.18em] uppercase ${isShort ? 'text-sm' : 'text-base'}`
              }
            >
              {isFa ? 'آغازِ هفت‌خوان' : 'Begin Pilgrimage'}
            </span>
            <span className="w-1.5 h-1.5 rotate-45 bg-[#d4a243] group-hover:scale-125 group-hover:bg-[#fde047] transition-all" />
          </button>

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
            ? 'حالت افقی موبایل · جوی‌استیک لمسی و کنترل‌های نبرد فعال هستند'
            : 'Mobile landscape · Floating joystick & combat medallions active'
          : isFa
          ? 'حرکت: A/D · پرش: Space · ضربه: J · فنّ اساطیری: K · گریز: Shift/C · جام انار: Q · توقف: Esc'
          : 'A/D Move · Space Jump · J Attack · K Mythic Skill · Shift/C Dodge · Q Flask · Esc Pause'}
      </div>
    </main>
  );
});
