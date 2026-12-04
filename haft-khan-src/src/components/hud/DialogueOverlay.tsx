import React, { useEffect, useRef, useState, useCallback } from 'react';
import { DialogueEntry } from '../../game/types';
import { soundEngine } from '../../game/audio';
import { UiLang } from './types';
import {
  resolveUiAsset,
  resolveSpeakerPortrait,
  getSpeakerTone,
  getSpeakerFallbackGlyph,
  SpeakerTone,
} from './portraits';

interface DialogueOverlayProps {
  dialogue: DialogueEntry | null;
  dialogueDuration: number;
  dialogueRemaining: number;
  lang: UiLang;
  isTouch: boolean;
  isShort: boolean;
  bossActive: boolean;
  playableHero?: 'rostam' | 'rakhsh';
  onDismiss: () => void;
}

const EXIT_MS = 220;

const TONE_STYLES: Record<
  SpeakerTone,
  {
    border: string;
    nameColor: string;
    ringGlow: string;
    ringBorder: string;
    barBg: string;
    barGlow: string;
    cardGlow: string;
    badgeBg: string;
  }
> = {
  hero: {
    border: 'border-[#d4a243]/60',
    nameColor: 'text-[#f3cf7a]',
    ringGlow: 'shadow-[0_0_16px_rgba(212,162,67,0.42)]',
    ringBorder: 'border-[#d4a243]/80',
    barBg: 'from-[#9a6b24] via-[#d4a243] to-[#f8df9b]',
    barGlow: 'shadow-[0_0_8px_rgba(248,223,155,0.75)]',
    cardGlow: 'radial-gradient(circle at 88% 50%, rgba(212,162,67,0.16), transparent 62%)',
    badgeBg: 'bg-[#2a1e0d]/90 border-[#d4a243]/50 text-[#f3cf7a]',
  },
  narrator: {
    border: 'border-[#2dd4bf]/50',
    nameColor: 'text-[#5eead4]',
    ringGlow: 'shadow-[0_0_16px_rgba(45,212,191,0.38)]',
    ringBorder: 'border-[#2dd4bf]/75',
    barBg: 'from-[#0f766e] via-[#2dd4bf] to-[#f3cf7a]',
    barGlow: 'shadow-[0_0_8px_rgba(94,234,212,0.75)]',
    cardGlow: 'radial-gradient(circle at 88% 50%, rgba(45,212,191,0.14), transparent 62%)',
    badgeBg: 'bg-[#092324]/90 border-[#2dd4bf]/45 text-[#99f6e4]',
  },
  boss: {
    border: 'border-[#dc2626]/65',
    nameColor: 'text-[#fca5a5]',
    ringGlow: 'shadow-[0_0_18px_rgba(220,38,38,0.5)]',
    ringBorder: 'border-[#ef4444]/80',
    barBg: 'from-[#7f1d1d] via-[#dc2626] to-[#f59e0b]',
    barGlow: 'shadow-[0_0_8px_rgba(248,113,113,0.75)]',
    cardGlow: 'radial-gradient(circle at 12% 50%, rgba(220,38,38,0.18), transparent 62%)',
    badgeBg: 'bg-[#290b0f]/90 border-[#ef4444]/50 text-[#fca5a5]',
  },
};

function getCharPauseMs(ch: string, baseMs: number): number {
  if (ch === '❖' || ch === '؟' || ch === '!' || ch === '?' || ch === '.') {
    return baseMs + 145;
  }
  if (ch === '،' || ch === ',' || ch === ':' || ch === '؛' || ch === '—') {
    return baseMs + 80;
  }
  return baseMs;
}

export const DialogueOverlay: React.FC<DialogueOverlayProps> = React.memo(({
  dialogue,
  dialogueDuration,
  dialogueRemaining,
  lang,
  isTouch,
  isShort,
  bossActive: _bossActive,
  playableHero,
  onDismiss,
}) => {
  const isFa = lang === 'fa';
  const [rendered, setRendered] = useState<DialogueEntry | null>(dialogue);
  const [phase, setPhase] = useState<'entering' | 'shown' | 'exiting'>('shown');
  const [revealedCount, setRevealedCount] = useState(0);
  const [portraitFailed, setPortraitFailed] = useState<Record<string, boolean>>({});
  const [speakerPulseKey, setSpeakerPulseKey] = useState(0);

  const renderedRef = useRef<DialogueEntry | null>(dialogue);
  const phaseRef = useRef<'entering' | 'shown' | 'exiting'>('shown');
  const prevSpeakerRef = useRef<string | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const lastAdvanceAtRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastDurationRef = useRef<number>(dialogueDuration || 3.5);
  const lastRemainingRef = useRef<number>(dialogueRemaining || 0);

  if (dialogue) {
    lastDurationRef.current = Math.max(0.4, dialogueDuration || dialogue.duration || 3.5);
    lastRemainingRef.current = Math.max(0, dialogueRemaining);
  }

  // Handle mount / cross-line transition / smooth exit choreography
  useEffect(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }

    if (dialogue) {
      const wasHidden = !renderedRef.current || phaseRef.current === 'exiting';
      const speakerChanged = prevSpeakerRef.current !== dialogue.speaker;
      prevSpeakerRef.current = dialogue.speaker;
      if (speakerChanged) {
        setSpeakerPulseKey((k) => k + 1);
      }
      renderedRef.current = dialogue;
      phaseRef.current = wasHidden ? 'entering' : 'shown';
      setRendered(dialogue);
      setPhase(phaseRef.current);
      if (wasHidden) {
        const enterT = window.setTimeout(() => {
          phaseRef.current = 'shown';
          setPhase('shown');
        }, 240);
        return () => window.clearTimeout(enterT);
      }
    } else if (renderedRef.current) {
      phaseRef.current = 'exiting';
      setPhase('exiting');
      exitTimerRef.current = window.setTimeout(() => {
        renderedRef.current = null;
        setRendered(null);
        prevSpeakerRef.current = null;
        exitTimerRef.current = null;
      }, EXIT_MS);
    }
    return undefined;
  }, [dialogue]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const fullText = rendered
    ? isFa
      ? rendered.persianText
      : `“${rendered.text}”`
    : '';

  // Punctuation-aware variable-speed typewriter sized so verse finishes well before auto-dismiss
  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!rendered || !fullText) {
      setRevealedCount(0);
      return;
    }

    setRevealedCount(1);
    const totalChars = fullText.length;
    const durMs = Math.max(1400, (rendered.duration || lastDurationRef.current || 3.4) * 1000);
    // Reserve ~42% of total duration for calm reading after typewriter finishes
    const targetRevealBudget = Math.min(2100, Math.max(650, durMs * 0.56));
    const baseCharMs = Math.max(12, Math.min(26, targetRevealBudget / Math.max(1, totalChars)));

    let idx = 1;
    let nextAt = performance.now() + baseCharMs;

    const tick = (now: number) => {
      if (now >= nextAt) {
        // Advance 1 char (or 2 on very long lines)
        const step = totalChars > 110 ? 2 : 1;
        idx = Math.min(totalChars, idx + step);
        setRevealedCount(idx);
        if (idx >= totalChars) {
          rafRef.current = null;
          return;
        }
        const ch = fullText[idx - 1] || '';
        if (idx % 3 === 1 && ch.trim() !== '') {
          const isBossSpeaker = getSpeakerTone(rendered.speaker, rendered.isRostam) === 'boss';
          soundEngine.playDialogueTick(isBossSpeaker);
        }
        nextAt = now + getCharPauseMs(ch, baseCharMs);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [rendered, fullText]);

  const isComplete = revealedCount >= fullText.length;

  const handleCardInteract = useCallback(
    (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!rendered) return;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - lastAdvanceAtRef.current < 180) return;
      lastAdvanceAtRef.current = now;

      if (!isComplete) {
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        setRevealedCount(fullText.length);
        return;
      }
      soundEngine.playUiClick();
      onDismiss();
    },
    [rendered, isComplete, fullText.length, onDismiss]
  );

  const handleCardKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        handleCardInteract(e);
      }
    },
    [handleCardInteract]
  );

  if (!rendered) return null;

  const tone = getSpeakerTone(rendered.speaker, rendered.isRostam);
  const styles = TONE_STYLES[tone];
  const speakerLabel = isFa ? rendered.persianSpeaker : rendered.speaker;
  const portraitSrc = resolveSpeakerPortrait(rendered.speaker, playableHero);
  const showPortraitImg = Boolean(portraitSrc && !portraitFailed[rendered.speaker]);
  const cornerSrc = resolveUiAsset('dialogue-corner.webp');

  const progressRatio = dialogue
    ? Math.max(0, Math.min(1, lastRemainingRef.current / Math.max(0.25, lastDurationRef.current)))
    : 0;

  // Since combat & boss attacks freeze while dialogue is active, anchor cleanly in lower-center
  // with generous side margin on touch devices so left/right medallions stay untouched.
  const bottomOffsetClass = isTouch || isShort
    ? 'bottom-[16px] sm:bottom-[22px]'
    : 'bottom-[34px] md:bottom-[42px]';

  const widthClass = isTouch || isShort
    ? 'w-[min(350px,calc(100vw-256px))] min-w-[180px]'
    : 'w-[min(540px,calc(100vw-56px))]';

  const animClass =
    phase === 'exiting'
      ? 'dialogue-scroll-exit'
      : phase === 'entering'
      ? 'dialogue-scroll-enter'
      : '';

  const portraitSizeClass = isShort ? 'w-9 h-9 sm:w-11 sm:h-11' : 'w-11 h-11 sm:w-14 sm:h-14';
  const visibleText = fullText.slice(0, revealedCount);

  // Align portrait on right for RTL Persian, left for LTR English (or flipped for boss drama on desktop)
  const flexDir = isFa ? 'flex-row-reverse' : 'flex-row';

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-[bottom] duration-300 ease-out ${bottomOffsetClass} ${widthClass}`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={isFa ? 'ادامه گفتگو' : 'Advance dialogue'}
        onClick={handleCardInteract}
        onKeyDown={handleCardKeyDown}
        className={`relative pointer-events-auto cursor-pointer select-none rounded-lg border ${styles.border} bg-[#070912]/92 shadow-[0_12px_34px_rgba(0,0,0,0.85)] overflow-visible ${animClass}`}
        style={{
          backgroundImage: `${styles.cardGlow}, linear-gradient(180deg, rgba(16,19,32,0.95) 0%, rgba(7,9,16,0.97) 100%)`,
        }}
      >
        {/* Inner gilded hairline frame */}
        <div className="pointer-events-none absolute inset-[3px] rounded-[5px] border border-[#d4a243]/20" />

        {/* Four mirrored Tazhib manuscript corner ornaments */}
        <img
          src={cornerSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute -top-[3px] -left-[3px] w-6 h-6 sm:w-7 sm:h-7 opacity-85 select-none"
        />
        <img
          src={cornerSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute -top-[3px] -right-[3px] w-6 h-6 sm:w-7 sm:h-7 opacity-85 select-none -scale-x-100"
        />
        <img
          src={cornerSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute -bottom-[3px] -left-[3px] w-6 h-6 sm:w-7 sm:h-7 opacity-75 select-none -scale-y-100"
        />
        <img
          src={cornerSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute -bottom-[3px] -right-[3px] w-6 h-6 sm:w-7 sm:h-7 opacity-75 select-none -scale-x-100 -scale-y-100"
        />

        {/* Scroll content row */}
        <div className={`relative z-10 flex items-center gap-2.5 sm:gap-3.5 px-3 py-2 sm:px-4 sm:py-2.5 ${flexDir}`}>
          {/* Speaker Portrait Medallion */}
          <div
            key={speakerPulseKey}
            className={`relative shrink-0 ${portraitSizeClass} -my-1 rounded-full dialogue-portrait-pop ${styles.ringGlow}`}
          >
            {showPortraitImg && portraitSrc ? (
              <img
                src={portraitSrc}
                alt={speakerLabel}
                draggable={false}
                onError={() =>
                  setPortraitFailed((prev) => ({ ...prev, [rendered.speaker]: true }))
                }
                className="w-full h-full object-contain rounded-full select-none"
              />
            ) : (
              <div
                className={`w-full h-full rounded-full border-2 ${styles.ringBorder} bg-[#0e111d] flex items-center justify-center`}
              >
                <span className={`font-shahnameh text-base sm:text-lg font-bold ${styles.nameColor}`}>
                  {getSpeakerFallbackGlyph(rendered.speaker, rendered.persianSpeaker, isFa)}
                </span>
              </div>
            )}
          </div>

          {/* Speaker Name & Typewriter Verse */}
          <div className="min-w-0 flex-1">
            <div className={`flex items-center justify-between gap-2 mb-0.5 ${isFa ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`flex items-center gap-1.5 ${isFa ? 'flex-row-reverse' : 'flex-row'}`}>
                <span className={`text-[9px] sm:text-[10px] opacity-80 ${styles.nameColor}`}>❖</span>
                <span
                  className={`text-[10px] sm:text-[11px] font-bold tracking-wide ${styles.nameColor} ${
                    isFa ? 'font-persian-ui' : 'uppercase tracking-[0.14em]'
                  }`}
                >
                  {speakerLabel}
                </span>
              </div>

              {/* Subtle tap cue glyph */}
              <span
                className={`text-[9px] sm:text-[10px] px-1.5 py-[1px] rounded border transition-opacity duration-200 ${styles.badgeBg} ${
                  isComplete ? 'opacity-90' : 'opacity-45'
                }`}
              >
                {isComplete ? (isFa ? 'ادامه ◄' : 'NEXT ▸') : '···'}
              </span>
            </div>

            <p
              dir={isFa ? 'rtl' : 'ltr'}
              className={`text-[11.5px] sm:text-[13px] md:text-[14px] text-[#fbf1da] leading-[1.55] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                isFa ? 'font-shahnameh text-right' : 'italic text-left'
              }`}
            >
              {visibleText}
              {!isComplete && (
                <span className={`inline-block mx-0.5 align-middle text-[10px] dialogue-quill-blink ${styles.nameColor}`}>
                  ❖
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Engine-Synced Golden Ink Timer Bar */}
        <div className="relative h-[3px] w-full bg-[#04050a]/90 overflow-hidden rounded-b-lg">
          <div
            className={`h-full bg-gradient-to-r ${styles.barBg} ${styles.barGlow} transition-[width] duration-100 ease-linear ${
              isFa ? 'ml-auto' : 'mr-auto'
            }`}
            style={{ width: `${(progressRatio * 100).toFixed(1)}%` }}
          />
        </div>
      </div>
    </div>
  );
});
