import React, { useEffect, useState, useCallback } from 'react';
import { HudSnapshot, RelicId } from '../game/types';
import { LEVELS } from '../game/levels';
import { UiLang, TouchAction, ViewportInfo } from './hud/types';
import { TitleScreen } from './hud/TitleScreen';
import { TopHudBar } from './hud/TopHudBar';
import { DialogueOverlay } from './hud/DialogueOverlay';
import { KhanBanner } from './hud/KhanBanner';
import { BossBar } from './hud/BossBar';
import { TouchLeftDpad, TouchRightActionPad } from './hud/TouchControls';
import { RelicAltarModal } from './hud/RelicAltarModal';
import { PauseModal } from './hud/PauseModal';
import { GameOverModal } from './hud/GameOverModal';
import { RotateOverlay } from './hud/RotateOverlay';

export type { UiLang, TouchAction };

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  lang: UiLang;
  hapticsEnabled: boolean;
  hapticsSupported: boolean;
  onStartRun: () => void;
  onSelectRelic: (id: RelicId) => void;
  onDismissDialogue: () => void;
  onResume: () => void;
  onPauseToggle: () => void;
  onAutoPause?: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onToggleMute: () => void;
  onSetMusicVolume: (v: number) => void;
  onSetSfxVolume: (v: number) => void;
  onToggleHaptics: () => void;
  onToggleLang: () => void;
  onTouchControl?: (action: TouchAction, pressed: boolean) => void;
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || coarse;
}

function getViewportInfo(): ViewportInfo {
  if (typeof window === 'undefined') {
    return { isTouch: false, isPortrait: false, isShort: false, isNarrow: false };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    isTouch: detectTouchDevice(),
    isPortrait: h > w,
    isShort: h <= 500,
    isNarrow: w < 768,
  };
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  musicVolume,
  sfxVolume,
  lang,
  hapticsEnabled,
  hapticsSupported,
  onStartRun,
  onSelectRelic,
  onDismissDialogue,
  onResume,
  onPauseToggle,
  onAutoPause,
  onRestart,
  onReturnTitle,
  onToggleMute,
  onSetMusicVolume,
  onSetSfxVolume,
  onToggleHaptics,
  onToggleLang,
  onTouchControl,
}) => {
  const [viewport, setViewport] = useState<ViewportInfo>(getViewportInfo);
  const [portraitDismissed, setPortraitDismissed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const syncViewport = () => {
      const next = getViewportInfo();
      setViewport((prev) =>
        prev.isTouch === next.isTouch &&
        prev.isPortrait === next.isPortrait &&
        prev.isShort === next.isShort &&
        prev.isNarrow === next.isNarrow
          ? prev
          : next
      );
      if (!next.isPortrait) {
        setPortraitDismissed(false);
      }
    };
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    syncViewport();
    syncFullscreen();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  const showRotatePrompt =
    viewport.isPortrait && (viewport.isTouch || viewport.isNarrow) && !portraitDismissed;

  useEffect(() => {
    if (showRotatePrompt && hud.state === 'playing' && onAutoPause) {
      onAutoPause();
    }
  }, [showRotatePrompt, hud.state, onAutoPause]);

  const handleRequestLandscapeFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    const docEl = document.documentElement;
    const lockLandscape = () => {
      try {
        const orient = screen.orientation as unknown as {
          lock?: (mode: string) => Promise<void>;
        };
        if (orient && typeof orient.lock === 'function') {
          orient.lock('landscape').catch(() => {});
        }
      } catch {
        // Ignore browsers that block orientation lock
      }
    };

    if (!document.fullscreenElement && typeof docEl.requestFullscreen === 'function') {
      docEl.requestFullscreen().then(lockLandscape).catch(lockLandscape);
    } else {
      lockLandscape();
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      handleRequestLandscapeFullscreen();
    }
  }, [handleRequestLandscapeFullscreen]);

  const handleDismissPortrait = useCallback(() => {
    setPortraitDismissed(true);
  }, []);

  const currentLevel = LEVELS[hud.khanIndex] || LEVELS[0];
  const showTouchPads =
    viewport.isTouch &&
    Boolean(onTouchControl) &&
    hud.state === 'playing' &&
    hud.pendingRelicChoices.length === 0 &&
    !hud.activeDialogue;

  return (
    <div dir="ltr" className="fixed inset-0 pointer-events-none z-10 flex flex-col justify-between hud-safe-inset">
      {hud.state === 'title' && (
        <TitleScreen
          lang={lang}
          muted={muted}
          isTouch={viewport.isTouch}
          isShort={viewport.isShort}
          isFullscreen={isFullscreen}
          onStartRun={onStartRun}
          onToggleLang={onToggleLang}
          onToggleMute={onToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
          onRequestLandscapeFullscreen={handleRequestLandscapeFullscreen}
        />
      )}

      {hud.state !== 'title' && (
        <>
          <div className="flex flex-col gap-1.5 sm:gap-2.5 w-full">
            <TopHudBar
              hud={hud}
              currentLevel={currentLevel}
              lang={lang}
              muted={muted}
              isTouch={viewport.isTouch}
              isShort={viewport.isShort}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              onToggleLang={onToggleLang}
              onToggleMute={onToggleMute}
              onRestart={onRestart}
              onPauseToggle={onPauseToggle}
            />


          </div>

          <div dir="ltr" className="relative z-10 w-full flex items-end justify-between gap-2 pointer-events-none select-none">
            {showTouchPads && onTouchControl ? (
              <div className="relative z-[25]">
                <TouchLeftDpad lang={lang} onTouchControl={onTouchControl} />
              </div>
            ) : (
              <div className="w-1" />
            )}

            <div className="relative z-10 flex-1 flex justify-center px-1">
              {hud.state === 'playing' &&
                hud.pendingRelicChoices.length === 0 &&
                !hud.activeDialogue &&
                hud.bossActive &&
                hud.bossHp > 0 && (
                <BossBar
                  lang={lang}
                  bossId={hud.bossId}
                  persianName={currentLevel.boss.persianName}
                  bossName={hud.bossName}
                  mechanicId={currentLevel.mechanicId}
                  bossHp={hud.bossHp}
                  bossGhostHp={hud.bossGhostHp}
                  bossMaxHp={hud.bossMaxHp}
                  bossVeiled={hud.bossVeiled}
                  bossPhase={hud.bossPhase}
                  bossTelegraphing={hud.bossTelegraphing}
                />
              )}
            </div>

            {showTouchPads && onTouchControl ? (
              <div className="relative z-[25]">
                <TouchRightActionPad
                  lang={lang}
                  flasks={hud.flasks}
                  spiritReady={hud.khan2Phase === 'track_ram' ? hud.spirit >= 15 : hud.spirit >= 50}
                  dodgeReady={hud.dodgeReady}
                  dodgeCooldownRatio={hud.dodgeCooldownRatio}
                  onTouchControl={onTouchControl}
                />
              </div>
            ) : (
              <div className="w-1" />
            )}
          </div>

          {hud.state === 'playing' && hud.pendingRelicChoices.length === 0 && (
            <KhanBanner
              currentLevel={currentLevel}
              khanIndex={hud.khanIndex}
              mechanicBanner={hud.mechanicBanner}
              mechanicBannerTimer={hud.mechanicBannerTimer}
              lang={lang}
              isShort={viewport.isShort}
            />
          )}

          {hud.state === 'playing' && hud.pendingRelicChoices.length === 0 && (
            <DialogueOverlay
              dialogue={hud.activeDialogue}
              dialogueDuration={hud.dialogueDuration}
              dialogueRemaining={hud.dialogueRemaining}
              lang={lang}
              isTouch={viewport.isTouch}
              isShort={viewport.isShort}
              bossActive={hud.bossActive}
              playableHero={hud.playableHero}
              onDismiss={onDismissDialogue}
            />
          )}
        </>
      )}

      {hud.state === 'playing' && hud.pendingRelicChoices.length > 0 && (
        <RelicAltarModal
          lang={lang}
          currentLevel={currentLevel}
          choices={hud.pendingRelicChoices}
          activeDialogue={hud.activeDialogue}
          onSelectRelic={onSelectRelic}
        />
      )}

      {hud.state === 'paused' && (
        <PauseModal
          lang={lang}
          currentLevel={currentLevel}
          score={hud.score}
          runSeed={hud.runSeed}
          muted={muted}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          hapticsEnabled={hapticsEnabled}
          hapticsSupported={hapticsSupported}
          onSetMusicVolume={onSetMusicVolume}
          onSetSfxVolume={onSetSfxVolume}
          onResume={onResume}
          onToggleHaptics={onToggleHaptics}
          onRestart={onRestart}
          onReturnTitle={onReturnTitle}
        />
      )}

      {hud.state === 'gameover' && (
        <GameOverModal
          lang={lang}
          currentLevel={currentLevel}
          outcome={hud.outcome}
          kills={hud.kills}
          relicCount={hud.relics.length}
          score={hud.score}
          bestScore={hud.bestScore}
          activeDialogue={hud.activeDialogue}
          onStartRun={onStartRun}
          onReturnTitle={onReturnTitle}
        />
      )}

      {showRotatePrompt && (
        <RotateOverlay
          lang={lang}
          onRequestLandscapeFullscreen={handleRequestLandscapeFullscreen}
          onDismissPortrait={handleDismissPortrait}
        />
      )}
    </div>
  );
};
