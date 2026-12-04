import React, { useEffect, useRef, useState } from 'react';
import { LevelDef } from '../../game/types';
import { UiLang } from './types';
import { resolveUiAsset } from './portraits';

interface KhanBannerProps {
  currentLevel: LevelDef;
  khanIndex: number;
  mechanicBanner: string | null;
  mechanicBannerTimer: number;
  lang: UiLang;
  isShort: boolean;
}

const ROMAN_KHANS = ['PROLOGUE', 'KHAN I', 'KHAN II', 'KHAN III', 'KHAN IV', 'KHAN V', 'KHAN VI', 'KHAN VII'];

/** Persian translations for in-level engine showBanner() cues */
const BANNER_FA_MAP: Record<string, string> = {
  'ROSTAM GROOMS RAKHSH AT DAWN': 'رستم در سپیده‌دم رخش را تیمار می‌کند',
  'MEET ZAL, RUDABEH & MOUNT RAKHSH AT GATE →': 'با زال و رودابه وداع کن و کنار دروازه بر رخش سوار شو ←',
  'LEAN ON ZUPIN & MARCH EAST THROUGH HEAT →': 'به زوپین تکیه بزن و در گرمای کویر به شرق بتاز ←',
  'CAMPFIRE KINDLED — ENTERING KHAN I': 'آتشِ اردوگاه افروخته شد — آغازِ خوانِ یکم',
  'ZAL BLESSES ROSTAM’S QUEST': 'آفرین و بدرقهٔ زالِ زر بر پهلوان',
  'FAREWELL TO RUDABEH': 'وداعِ تهمتن با رودابه',
  'MOUNTED RAKHSH — CAST KAMAND [J / K] ON AN ONAGER!': 'سوار بر رخش — کمند را بر گورِ دشت بینداز!',
  'SNARE AN ONAGER WITH KAMAND [J / K] FIRST!': 'نخست گورِ دشت را به کمند درآور!',
  'EVENING CAMP — SPARK DRY BRUSH [J / K]': 'شب‌گاهِ اردو — خار و خاشاک را بیفروز',
  'MOVE BESIDE RAKHSH & OASIS SPRING [J / K]!': 'کنار رخش و چشمهٔ واحه بایست و او را بشوی!',
  'RAKHSH RADIANT! HUNT ONAGER WITH BOW [J / K] →': 'رخش جان گرفت! گورِ دشت را با تیر و کمان شکار کن ←',
  'EXHAUSTED — ROSTAM PRAYS TO YAZDAN': 'از تشنگی بی‌تاب — نیایشِ رستم به درگاهِ یزدان',
  'FOLLOW THE RAM & TURQUOISE TRACKS [K] →': 'ردِّ فیروزه‌ای میشِ یزدانی را پی بگیر ←',
  'COMMAND RAM: [K] CHARGE BARRIERS & MIRAGES · [J] CALL / ANCHOR': 'فرمان به میش: فنّ یزدانی برای تاخت و سراب · ضربه برای فراخوان یا ثابت‌کردن میش',
  'CELESTIAL RAM CHARGE — MIRAGES ILLUMINATED!': 'تاختِ میشِ یزدانی — پل‌های سراب و بادِ فیروزه‌ای روشن شدند!',
  'CELESTIAL RAM SHATTERED THE SANDSTONE MONOLITH!': 'میشِ یزدانی صخرهٔ شنی را درهم شکست!',
  'SUN-FOUNTAIN AWAKENED — HEAT COOLED!': 'چشمهٔ آفتاب جان گرفت — عطشِ تهمتن فرونشست!',
  'RAM ANCHORED — MIRAGE & UPDRAFT AURA LOCKED!': 'میش در جای خود ایستاد — هالهٔ سراب و بادِ فیروزه‌ای پایدار شد!',
  'RAM RELEASED — FOLLOWING ROSTAM': 'میش رها شد و همراه تهمتن می‌تازد',
  'CELESTIAL RAM LEAPS TO YOUR SIDE!': 'میشِ یزدانی به سوی رستم پرید!',
  'SANDSTONE MONOLITH BLOCKS RAM! PRESS [K] TO SHATTER IT': 'صخره راهِ میش را بسته! با فنّ یزدانی درهمش بشکن!',
  'LOST THE RAM TRAIL! PRESS [K] OR FOLLOW TURQUOISE TRACKS': 'ردِّ میش گم شد! با فنِ یزدانی نشانه‌ها را روشن کن',
  'MIRACULOUS OASIS! WASH RAKHSH BY SPRING [J / K]': 'چشمهٔ معجزه‌آسا! رخش را در آبِ زلال بشوی',
  'CELESTIAL RAM SHATTERED THE MIRAGE VEIL!': 'میشِ یزدانی پردهٔ سراب را درید!',
  'BRONZE SHIELD SHATTERED!': 'سپرِ رویین درهم شکست!',
  'BRONZE SHIELD! STRIKE TWICE MORE, BAIT SWING, OR FLANK': 'سپرِ رویین! دو ضربهٔ پیاپی بزن یا از پشت یورش ببر',
  'FORE-HOOVES SHATTERED LION’S LUNGE!': 'سُمِ رخش یورشِ شیر را درهم کوبید!',
  'ARZHANG’S IRON GUARD! PRESS [K] ZOR-E YAZDANI OR FLANK': 'گاردِ آهنینِ ارژنگ! با زورِ یزدانی بشکن یا از پشت بزن',
  'KEEN-TEETH BACK-BITE — LION RENT UPON THE DUST!': 'دندانِ رخش بر پشتِ شیر — دد بر خاک افتاد!',
  'APPROACH DRY BRUSHPILE TO KINDLE FIRE →': 'به تودهٔ هیزم نزدیک شو تا آتش بیفروزی ←',
  'RAKHSH STAMPEDE!': 'تاختِ توفانیِ رخش!',
  'CELESTIAL RAM ILLUMINATES MIRAGE TRACKS!': 'میشِ یزدانی ردِّ واحه را روشن کرد!',
  'YAZDAN’S BREATH COOLS THE SCORCHING SUN!': 'نسیمِ یزدانی گرمای سوزان را فرونشاند!',
  'LIGHT OF YAZDAN — DRAGON REVEALED & RAKHSH STRIKES!': 'فروغِ یزدان — اژدها آشکار شد و رخش یورش برد!',
  'CHORD OF YAZDAN — ILLUSIONS DISPELLED!': 'نوای نامِ یزدان — افسونِ جادوگر باطل شد!',
  'KAMAND GRAPPLE!': 'کششِ کمندِ رستم!',
  'KAMAND-E SHAST-KHAM CAST!': 'کمندِ شصت‌خم پرتاب شد!',
  'ZOR-E YAZDANI EARTH-SLAM!': 'کوبشِ زمین با زورِ یزدانی!',
  'SOLAR CRESCENT OF BABR-E BAYAN!': 'هلالِ خورشیدیِ بَبرِ بیان!',
  'ATASHKADEH SHRINE — FLASK & VITALITY RESTORED': 'آتشکدهٔ پاک — انار و جانِ تهمتن تازه شد',
  'MILLSTONE! JUMP IT — OR [K] TO REFLECT IT': 'سنگِ آسیا! از رویش بپر یا با فن بازگردان',
  'SACRED POMEGRANATE — VITALITY RESTORED': 'انارِ سرخ — توانِ رستم بازگشت',
  'SHIR-E JIYAN STALKS OUT OF THE REEDS!': 'شیرِ ژیان از دلِ نیزار بیرون خزید!',
  'PROTECT SLEEPING ROSTAM! INTERCEPT WITH [J] FORE-HOOVES!': 'از رستمِ خفته پاسداری کن! راهِ شیر را ببند!',
  'DIV-E SEPID IS MAIMED — DESPERATE GRAPPLE FURY!': 'دیوِ سپید زخمی شد — خشمِ مرگبارِ نبردِ تن‌به‌تن!',
  'BOSS ENRAGED — PHASE II': 'خشمِ اهریمنی — فازِ دومِ نبرد!',
  'SHIR-E JIYAN ROARS — BLOODLUST PHASE II!': 'غرشِ خونینِ شیرِ ژیان — فازِ دومِ نبرد!',
  'ONAGER HUNTED! THE OATH TO RAKHSH': 'گور شکار شد! پیمانِ رستم با رخش',
  'ONAGER SNARED! RIDE TO REEDBED CAMP →': 'گور به کمند افتاد! سوی اردوگاهِ نیزار بتاز ←',
  'OLAD BOUND IN THE 60-COIL KAMAND!': 'اولاد در کمندِ شصت‌خم اسیر شد!',
  'DAWN BREAKS — ROSTAM AWAKENS': 'سپیده دمید — رستم از خواب برخاست',
  'BLESSING OF RUDABEH — SPARED FROM DEATH!': 'دعای خیرِ رودابه — تهمتن از مرگ رست!',
};

function translateBanner(text: string, isFa: boolean, level: LevelDef): string {
  if (!isFa) return text;
  if (BANNER_FA_MAP[text]) return BANNER_FA_MAP[text];
  if (text.startsWith('VEILED SHADOW ARMOR!')) {
    return `زرهِ سایه! با فنِ «${level.persianMechanicName}» پرده‌اش را بدر!`;
  }
  // Boss entrance banner: "NAME — TITLE"
  if (text.includes(' — ') && level.boss) {
    const upperBoss = level.boss.name.toUpperCase();
    if (text.startsWith(upperBoss)) {
      return `${level.boss.persianName} — ${level.boss.persianTitle}`;
    }
  }
  return text;
}

type RibbonTone = 'gold' | 'crimson' | 'turquoise';

function getRibbonTone(text: string): RibbonTone {
  const upper = text.toUpperCase();
  if (
    upper.includes('SHIR-E JIYAN') ||
    upper.includes('DIV-E SEPID') ||
    upper.includes('ENRAGED') ||
    upper.includes('MAIMED') ||
    upper.includes('VEILED') ||
    upper.includes('SHIELD') ||
    upper.includes('IRON GUARD') ||
    upper.includes('MILLSTONE') ||
    upper.includes('EXHAUSTED')
  ) {
    return 'crimson';
  }
  if (
    upper.includes('ATASHKADEH') ||
    upper.includes('OASIS') ||
    upper.includes('YAZDAN') ||
    upper.includes('CELESTIAL') ||
    upper.includes('FOUNTAIN') ||
    upper.includes('ANCHORED') ||
    upper.includes('POMEGRANATE') ||
    upper.includes('BLESSING') ||
    upper.includes('CHORD')
  ) {
    return 'turquoise';
  }
  return 'gold';
}

export const KhanBanner: React.FC<KhanBannerProps> = React.memo(({
  currentLevel,
  khanIndex,
  mechanicBanner,
  mechanicBannerTimer,
  lang,
  isShort,
}) => {
  const isFa = lang === 'fa';
  const crestSrc = resolveUiAsset('khan-crest.webp');

  // Cinematic Khan Intro Card whenever khanIndex changes
  const [introVisible, setIntroVisible] = useState(false);
  const [introExiting, setIntroExiting] = useState(false);
  const lastShownKhanRef = useRef<number>(-1);

  useEffect(() => {
    if (lastShownKhanRef.current === khanIndex) return;
    lastShownKhanRef.current = khanIndex;

    setIntroVisible(true);
    setIntroExiting(false);

    const tExit = window.setTimeout(() => setIntroExiting(true), 2550);
    const tHide = window.setTimeout(() => {
      setIntroVisible(false);
      setIntroExiting(false);
    }, 3150);

    return () => {
      window.clearTimeout(tExit);
      window.clearTimeout(tHide);
    };
  }, [khanIndex]);

  // Smooth exit for mechanicBanner ribbon
  const [ribbonText, setRibbonText] = useState<string | null>(null);
  const [ribbonExiting, setRibbonExiting] = useState(false);
  const ribbonExitRef = useRef<number | null>(null);

  // Suppress redundant stage-start mechanicBanner while Khan Intro Card is showcasing the stage
  const effectiveBanner = introVisible && mechanicBannerTimer > 2.0 ? null : mechanicBanner;

  useEffect(() => {
    if (ribbonExitRef.current !== null) {
      window.clearTimeout(ribbonExitRef.current);
      ribbonExitRef.current = null;
    }

    if (effectiveBanner) {
      setRibbonText(effectiveBanner);
      setRibbonExiting(false);
    } else if (ribbonText) {
      setRibbonExiting(true);
      ribbonExitRef.current = window.setTimeout(() => {
        setRibbonText(null);
        setRibbonExiting(false);
        ribbonExitRef.current = null;
      }, 240);
    }
    return undefined;
  }, [effectiveBanner]);

  useEffect(() => {
    return () => {
      if (ribbonExitRef.current !== null) window.clearTimeout(ribbonExitRef.current);
    };
  }, []);

  const romanLabel = ROMAN_KHANS[currentLevel.khanNumber] || `KHAN ${currentLevel.khanNumber}`;

  const ribbonTone: RibbonTone = ribbonText ? getRibbonTone(ribbonText) : 'gold';
  const ribbonColorClasses: Record<RibbonTone, string> = {
    gold: 'border-[#d4a243]/55 text-[#f8df9b] bg-[#0b0d17]/88 shadow-[0_6px_22px_rgba(0,0,0,0.75)]',
    crimson: 'border-[#ef4444]/60 text-[#fecaca] bg-[#1a080c]/90 shadow-[0_6px_22px_rgba(127,29,29,0.45)]',
    turquoise: 'border-[#2dd4bf]/55 text-[#ccfbf1] bg-[#07191c]/88 shadow-[0_6px_22px_rgba(15,118,110,0.4)]',
  };

  return (
    <div className="fixed inset-x-0 top-0 pointer-events-none z-[15] flex flex-col items-center">
      {/* Cinematic Khan Title Card */}
      {introVisible && (
        <div
          className={`flex flex-col items-center text-center px-4 ${
            isShort ? 'mt-11' : 'mt-16 sm:mt-20'
          } ${introExiting ? 'khan-intro-exit' : 'khan-intro-enter'}`}
        >
          <div className="relative px-6 py-2 sm:px-10 sm:py-3 rounded-lg bg-[radial-gradient(ellipse_at_center,rgba(8,10,18,0.86)_0%,rgba(8,10,18,0.52)_64%,transparent_100%)]">
            <img
              src={crestSrc}
              alt=""
              draggable={false}
              className={`mx-auto object-contain select-none opacity-95 drop-shadow-[0_2px_10px_rgba(212,162,67,0.45)] ${
                isShort ? 'w-36 h-6 mb-0.5' : 'w-48 sm:w-60 h-8 sm:h-9 mb-1'
              }`}
            />

            <div
              className={`text-[10px] sm:text-xs font-bold tracking-[0.26em] text-[#d4a243] uppercase ${
                isFa ? 'font-persian-ui tracking-[0.06em]' : 'font-display'
              }`}
            >
              {isFa ? currentLevel.persianNumberLabel : romanLabel}
            </div>

            <h2
              dir={isFa ? 'rtl' : 'ltr'}
              className={`font-bold text-[#fbf1da] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
                isFa
                  ? `font-shahnameh ${isShort ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'}`
                  : `font-display tracking-wider ${isShort ? 'text-sm sm:text-base' : 'text-lg sm:text-2xl'}`
              }`}
            >
              {isFa ? currentLevel.persianTitle : currentLevel.title}
            </h2>

            {!isShort && (
              <p
                dir={isFa ? 'rtl' : 'ltr'}
                className={`mt-1 text-[11px] sm:text-xs text-[#e5cfa0]/85 max-w-md mx-auto ${
                  isFa ? 'font-shahnameh' : 'italic tracking-wide'
                }`}
              >
                {isFa && currentLevel.persianMesra1
                  ? `${currentLevel.persianMesra1}${currentLevel.persianMesra2 ? ` ❖ ${currentLevel.persianMesra2}` : ''}`
                  : currentLevel.persianSubtitle}
              </p>
            )}

            <div className="mt-1.5 mx-auto w-32 sm:w-44 h-[1px] bg-gradient-to-r from-transparent via-[#d4a243]/75 to-transparent" />
          </div>
        </div>
      )}

      {/* Compact In-Level Story / Combat Cue Ribbon */}
      {!introVisible && ribbonText && (
        <div
          className={`${isShort ? 'mt-11' : 'mt-14 sm:mt-16'} px-3 max-w-[92vw] ${
            ribbonExiting ? 'mechanic-ribbon-exit' : 'mechanic-ribbon-enter'
          }`}
        >
          <div
            dir={isFa ? 'rtl' : 'ltr'}
            className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full border ${ribbonColorClasses[ribbonTone]}`}
          >
            <span className="text-[10px] opacity-80">❖</span>
            <span
              className={`text-[10.5px] sm:text-xs font-semibold tracking-wide ${
                isFa ? 'font-persian-ui' : 'uppercase tracking-[0.11em]'
              }`}
            >
              {translateBanner(ribbonText, isFa, currentLevel)}
            </span>
            <span className="text-[10px] opacity-80">❖</span>
          </div>
        </div>
      )}
    </div>
  );
});
