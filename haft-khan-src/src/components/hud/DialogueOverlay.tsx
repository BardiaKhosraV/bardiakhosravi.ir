import React from 'react';
import { DialogueEntry } from '../../game/types';
import { UiLang } from './types';

interface DialogueOverlayProps {
  dialogue: DialogueEntry;
  lang: UiLang;
  onDismiss: () => void;
}

export const DialogueOverlay: React.FC<DialogueOverlayProps> = React.memo(({
  dialogue,
  lang,
  onDismiss,
}) => {
  const isFa = lang === 'fa';
  return (
    <div className="w-full flex justify-center mt-0.5 pointer-events-none">
      <div
        onClick={onDismiss}
        className="pointer-events-auto cursor-pointer w-full max-w-md sm:max-w-lg bg-[#07080e]/80 border-y border-[#d4a243]/50 px-3 py-1 sm:px-4 sm:py-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[9px] sm:text-[10px] font-bold tracking-wider uppercase ${
              dialogue.isRostam ? 'text-[#d4a243]' : 'text-[#f87171]'
            }`}
          >
            {isFa ? dialogue.persianSpeaker : dialogue.speaker}
          </span>
          <span className="text-[9px] text-[#94a3b8]/80">×</span>
        </div>
        <p
          dir={isFa ? 'rtl' : 'ltr'}
          className={`text-[11px] sm:text-xs md:text-sm text-[#f8ecd1] leading-snug ${
            isFa ? 'font-shahnameh text-right' : 'italic text-left'
          }`}
        >
          {isFa ? dialogue.persianText : `“${dialogue.text}”`}
        </p>
      </div>
    </div>
  );
});
