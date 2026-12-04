import React from 'react';
import { LevelDef } from '../../game/types';
import { UiLang } from './types';
import { resolveUiAsset } from './portraits';

interface PauseModalProps {
  lang: UiLang;
  currentLevel: LevelDef;
  score: number;
  runSeed: number;
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  hapticsEnabled: boolean;
  hapticsSupported: boolean;
  onSetMusicVolume: (v: number) => void;
  onSetSfxVolume: (v: number) => void;
  onResume: () => void;
  onToggleHaptics: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

const VOL_STEPS = [0, 0.25, 0.5, 0.75, 1];

interface VolumeRowProps {
  label: string;
  value: number;
  muted: boolean;
  accentClass: string;
  onChange: (v: number) => void;
}

const VolumeRow: React.FC<VolumeRowProps> = ({ label, value, muted, accentClass, onChange }) => {
  const pct = muted ? 0 : Math.round(value * 100);
  const dec = () => onChange(Math.max(0, Math.round((value - 0.25) * 4) / 4));
  const inc = () => onChange(Math.min(1, Math.round((value + 0.25) * 4) / 4));

  return (
    <div className="bg-[#0b0e18] border border-[#d4a243]/30 px-2.5 py-1.5 flex items-center justify-between gap-2">
      <span className="text-[11px] font-semibold text-[#e6dcc6] whitespace-nowrap">{label}</span>
      <div dir="ltr" className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={dec}
          aria-label={`Decrease ${label}`}
          className="w-6 h-6 bg-[#131829] hover:bg-[#1f263d] border border-[#d4a243]/35 text-[#f8ecd1] text-xs font-bold leading-none flex items-center justify-center cursor-pointer"
        >
          −
        </button>
        <div className="flex items-center gap-1">
          {VOL_STEPS.slice(1).map((step) => {
            const filled = !muted && value >= step - 0.05;
            return (
              <button
                key={step}
                type="button"
                onClick={() => onChange(step)}
                aria-label={`${label} ${Math.round(step * 100)}%`}
                className={`w-4 h-2.5 border transition-colors cursor-pointer ${
                  filled
                    ? accentClass
                    : 'bg-[#070910] border-[#475569]/50 hover:border-[#d4a243]/50'
                }`}
              />
            );
          })}
        </div>
        <button
          type="button"
          onClick={inc}
          aria-label={`Increase ${label}`}
          className="w-6 h-6 bg-[#131829] hover:bg-[#1f263d] border border-[#d4a243]/35 text-[#f8ecd1] text-xs font-bold leading-none flex items-center justify-center cursor-pointer"
        >
          +
        </button>
        <span className="w-8 text-right font-mono-num text-[10px] text-[#cbd5e1]">{pct}%</span>
      </div>
    </div>
  );
};

export const PauseModal: React.FC<PauseModalProps> = React.memo(({
  lang,
  currentLevel,
  score,
  runSeed,
  muted,
  musicVolume,
  sfxVolume,
  hapticsEnabled,
  hapticsSupported,
  onSetMusicVolume,
  onSetSfxVolume,
  onResume,
  onToggleHaptics,
  onRestart,
  onReturnTitle,
}) => {
  const isFa = lang === 'fa';
  const cornerSrc = resolveUiAsset('dialogue-corner.webp');
  const crestSrc = resolveUiAsset('khan-crest.webp');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="modal-backdrop-enter fixed inset-0 flex items-center justify-center bg-[#04050a]/86 pointer-events-auto z-[40] p-3"
    >
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="modal-panel-enter relative w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto bg-[#080a12] border border-[#d4a243]/80 p-4 sm:p-5 shadow-[0_22px_58px_rgba(0,0,0,0.95)] text-center"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 0%, rgba(212,162,67,0.12) 0%, rgba(12,15,24,0.96) 55%, rgba(7,9,15,0.99) 100%)',
        }}
      >
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute top-0 left-0 w-6 h-6 sm:w-7 sm:h-7 opacity-80 select-none" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute top-0 right-0 w-6 h-6 sm:w-7 sm:h-7 opacity-80 select-none -scale-x-100" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute bottom-0 left-0 w-6 h-6 sm:w-7 sm:h-7 opacity-65 select-none -scale-y-100" />
        <img src={cornerSrc} alt="" draggable={false} className="pointer-events-none absolute bottom-0 right-0 w-6 h-6 sm:w-7 sm:h-7 opacity-65 select-none -scale-x-100 -scale-y-100" />

        <div
          className={`text-[11px] font-semibold text-[#d4a243] mb-0.5 ${
            isFa ? 'font-persian-ui' : 'tracking-[0.2em] uppercase'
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
          className={`text-lg sm:text-2xl font-bold text-[#fbf1da] mb-1 ${
            isFa ? 'font-shahnameh' : 'font-display'
          }`}
        >
          {isFa ? currentLevel.persianTitle : currentLevel.title}
        </h2>

        <img
          src={crestSrc}
          alt=""
          draggable={false}
          className="mx-auto w-36 sm:w-44 h-5 sm:h-6 object-contain mb-3 opacity-90 select-none"
        />

        <div className="grid grid-cols-2 gap-2.5 mb-3 bg-[#05060c]/85 border border-[#d4a243]/35 p-2">
          <div>
            <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
              {isFa ? 'امتیاز' : 'Score'}
            </div>
            <div className="text-base font-mono-num font-bold text-[#f8ecd1]">{score}</div>
          </div>
          <div className="border-s border-[#d4a243]/20">
            <div className={`text-[10px] text-[#94a3b8] ${isFa ? 'font-persian-ui' : 'uppercase tracking-wider'}`}>
              {isFa ? 'شماره سفر' : 'Run Seed'}
            </div>
            <div className="text-base font-mono-num font-bold text-[#d4a243]">#{runSeed}</div>
          </div>
        </div>

        {/* Audio Mix Balance (BGM / SFX) */}
        <div className="flex flex-col gap-1.5 mb-3">
          <VolumeRow
            label={isFa ? 'موسیقی متن' : 'Music (OST)'}
            value={musicVolume}
            muted={muted}
            accentClass="bg-[#d4a243] border-[#fde68a]"
            onChange={onSetMusicVolume}
          />
          <VolumeRow
            label={isFa ? 'صدای نبرد' : 'Combat SFX'}
            value={sfxVolume}
            muted={muted}
            accentClass="bg-[#2dd4bf] border-[#99f6e4]"
            onChange={onSetSfxVolume}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onResume}
            className={`w-full py-2 sm:py-2.5 px-4 bg-gradient-to-b from-[#e0b252] to-[#c4902c] hover:from-[#ecc165] hover:to-[#d4a243] text-[#07080d] font-bold text-sm transition-all active:scale-[0.98] cursor-pointer shadow-[0_4px_14px_rgba(212,162,67,0.3)] ${
              isFa ? 'font-shahnameh text-base' : 'font-display tracking-wider uppercase'
            }`}
          >
            {isFa ? 'ادامه نبرد' : 'Resume'}
          </button>
          {hapticsSupported && (
            <button
              type="button"
              onClick={onToggleHaptics}
              className="w-full py-1.5 sm:py-2 px-4 bg-[#111522] hover:bg-[#1a2033] text-[#e6dcc6] border border-[#d4a243]/35 font-semibold text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-between"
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
            className="w-full py-1.5 sm:py-2 px-4 bg-[#111522] hover:bg-[#1a2033] text-[#f8ecd1] border border-[#d4a243]/50 font-semibold text-sm transition-colors cursor-pointer"
          >
            {isFa ? 'آغازِ سفرِ تازه' : 'New Pilgrimage'}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-1.5 px-4 bg-transparent hover:bg-[#111522] text-[#94a3b8] hover:text-[#e2e8f0] font-semibold text-sm transition-colors cursor-pointer"
          >
            {isFa ? 'صفحه نخست' : 'Title Screen'}
          </button>
        </div>
      </div>
    </div>
  );
});
