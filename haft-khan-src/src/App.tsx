import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './game/engine';
import { renderGame } from './game/renderer';
import { InputState, HudSnapshot, RelicId } from './game/types';
import { soundEngine, MusicTrackId } from './game/audio';
import { hapticsEngine } from './game/haptics';
import { saveKhanProgress } from './game/storage';
import { preloadAllGameAtlases } from './game/spriteAtlases';
import { preloadGameAssets } from './game/assets';
import { getAssetLoadProgress, subscribeAssetProgress, AssetLoadProgress } from './game/assetProgress';
import { GameHud, UiLang } from './components/GameHud';

function pickMusicTrack(snap: HudSnapshot): MusicTrackId {
  if (snap.state === 'title' || snap.state === 'gameover') {
    return 'menu';
  }
  switch (snap.khanNumber) {
    case 0:
      return 'interlude-dashti';
    case 1:
      return 'khan-1';
    case 2:
      return snap.khan2Phase && snap.khan2Phase !== 'march'
        ? 'interlude-dashti'
        : 'khan-2';
    case 3:
      return 'khan-3';
    case 4:
      return 'khan-4';
    case 5:
      return 'khan-5';
    case 6:
      return 'khan-6';
    case 7:
      return snap.bossActive ? 'khan-7-boss' : 'khan-7-preboss';
    default:
      return 'menu';
  }
}

function hasHudChanged(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.state !== b.state ||
    a.khanIndex !== b.khanIndex ||
    a.khanNumber !== b.khanNumber ||
    a.outcome !== b.outcome ||
    a.hp !== b.hp ||
    a.maxHp !== b.maxHp ||
    Math.round(a.ghostHp * 10) !== Math.round(b.ghostHp * 10) ||
    a.flasks !== b.flasks ||
    a.maxFlasks !== b.maxFlasks ||
    Math.round(a.spirit) !== Math.round(b.spirit) ||
    a.desertHeat !== b.desertHeat ||
    a.score !== b.score ||
    a.bestScore !== b.bestScore ||
    a.kills !== b.kills ||
    a.highestReachedStage !== b.highestReachedStage ||
    a.bossActive !== b.bossActive ||
    a.bossHp !== b.bossHp ||
    Math.round(a.bossGhostHp * 10) !== Math.round(b.bossGhostHp * 10) ||
    a.bossVeiled !== b.bossVeiled ||
    a.activeDialogue !== b.activeDialogue ||
    a.dialogueDuration !== b.dialogueDuration ||
    (a.activeDialogue !== null &&
      Math.round(a.dialogueRemaining * 10) !== Math.round(b.dialogueRemaining * 10)) ||
    a.pendingRelicChoices.length !== b.pendingRelicChoices.length ||
    a.relics.length !== b.relics.length ||
    a.khan2Phase !== b.khan2Phase ||
    a.prologuePhase !== b.prologuePhase ||
    a.onagerHunted !== b.onagerHunted ||
    a.backExposed !== b.backExposed ||
    a.slumberHp !== b.slumberHp ||
    a.ramActive !== b.ramActive ||
    a.ramInSanctuary !== b.ramInSanctuary ||
    a.ramAnchored !== b.ramAnchored ||
    a.playableHero !== b.playableHero ||
    a.dodgeReady !== b.dodgeReady ||
    Math.round(a.dodgeCooldownRatio * 12) !== Math.round(b.dodgeCooldownRatio * 12) ||
    a.comboCount !== b.comboCount ||
    a.bossPhase !== b.bossPhase ||
    a.bossTelegraphing !== b.bossTelegraphing ||
    a.mechanicBanner !== b.mechanicBanner ||
    (a.mechanicBanner !== null && (a.mechanicBannerTimer > 2.0) !== (b.mechanicBannerTimer > 2.0))
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine>(new GameEngine());

  const [lang, setLang] = useState<UiLang>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('lang') === 'en') return 'en';
    }
    return 'fa';
  });

  const [muted, setMuted] = useState<boolean>(() => soundEngine.muted);
  const [musicVolume, setMusicVolume] = useState<number>(() => soundEngine.getMusicVolume());
  const [sfxVolume, setSfxVolume] = useState<number>(() => soundEngine.getSfxVolume());
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => hapticsEngine.isEnabled());
  const hapticsSupported = hapticsEngine.isSupported();
  const [assetProgress, setAssetProgress] = useState<AssetLoadProgress>(() => getAssetLoadProgress());
  const [gateReleased, setGateReleased] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current.getHudSnapshot());

  // Unified Input Hub
  const keysHeldRef = useRef<Set<string>>(new Set());
  const jumpJustPressedRef = useRef<boolean>(false);
  const jumpJustReleasedRef = useRef<boolean>(false);
  const attackJustPressedRef = useRef<boolean>(false);
  const mythicJustPressedRef = useRef<boolean>(false);
  const dodgeJustPressedRef = useRef<boolean>(false);
  const flaskJustPressedRef = useRef<boolean>(false);
  const pauseJustPressedRef = useRef<boolean>(false);
  const touchJumpDownAtRef = useRef<number>(0);

  const syncDomState = useCallback((snap: HudSnapshot) => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = snap.state;
      document.body.dataset.khan = String(snap.khanNumber);
    }
    setHud(snap);
  }, []);

  const handleStartFromKhan = useCallback(
    (startStageIdx: number) => {
      const engine = engineRef.current;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      keysHeldRef.current.clear();
      soundEngine.startAmbient();
      engine.startNewRun(startStageIdx);
      const snap = engine.getHudSnapshot();
      saveKhanProgress(snap.khanNumber, snap.highestReachedStage, snap.bestScore);
      syncDomState(snap);
      canvasRef.current?.focus();
    },
    [syncDomState]
  );

  const handleStartRun = useCallback(() => {
    handleStartFromKhan(0);
  }, [handleStartFromKhan]);

  const handleSelectRelic = useCallback(
    (relicId: RelicId) => {
      const engine = engineRef.current;
      keysHeldRef.current.clear();
      engine.selectRelic(relicId);
      syncDomState(engine.getHudSnapshot());
      canvasRef.current?.focus();
    },
    [syncDomState]
  );

  const clearAllInputRefs = useCallback(() => {
    keysHeldRef.current.clear();
    jumpJustPressedRef.current = false;
    jumpJustReleasedRef.current = false;
    attackJustPressedRef.current = false;
    mythicJustPressedRef.current = false;
    dodgeJustPressedRef.current = false;
    flaskJustPressedRef.current = false;
  }, []);

  const handleDismissDialogue = useCallback(() => {
    const engine = engineRef.current;
    clearAllInputRefs();
    engine.dismissDialogue();
    syncDomState(engine.getHudSnapshot());
  }, [clearAllInputRefs, syncDomState]);

  const handleResume = useCallback(() => {
    const engine = engineRef.current;
    if (engine.state === 'paused') {
      engine.state = 'playing';
      keysHeldRef.current.clear();
      syncDomState(engine.getHudSnapshot());
      canvasRef.current?.focus();
    }
  }, [syncDomState]);

  const handlePauseToggle = useCallback(() => {
    const engine = engineRef.current;
    if (engine.pendingRelicChoices.length > 0) return;
    if (engine.state === 'playing') {
      engine.state = 'paused';
      keysHeldRef.current.clear();
      syncDomState(engine.getHudSnapshot());
    } else if (engine.state === 'paused') {
      engine.state = 'playing';
      keysHeldRef.current.clear();
      syncDomState(engine.getHudSnapshot());
      canvasRef.current?.focus();
    }
  }, [syncDomState]);

  const handleRestart = useCallback(() => {
    const engine = engineRef.current;
    keysHeldRef.current.clear();
    engine.startNewRun(0);
    syncDomState(engine.getHudSnapshot());
    canvasRef.current?.focus();
  }, [syncDomState]);

  const handleReturnTitle = useCallback(() => {
    const engine = engineRef.current;
    keysHeldRef.current.clear();
    engine.state = 'title';
    engine.loadStage(0, false, false);
    syncDomState(engine.getHudSnapshot());
  }, [syncDomState]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleSetMusicVolume = useCallback((vol: number) => {
    if (soundEngine.muted && vol > 0) {
      setMuted(soundEngine.toggleMute());
    }
    setMusicVolume(soundEngine.setMusicVolume(vol));
  }, []);

  const handleSetSfxVolume = useCallback((vol: number) => {
    if (soundEngine.muted && vol > 0) {
      setMuted(soundEngine.toggleMute());
    }
    setSfxVolume(soundEngine.setSfxVolume(vol));
  }, []);

  const handleToggleHaptics = useCallback(() => {
    const nextEnabled = hapticsEngine.toggle();
    setHapticsEnabled(nextEnabled);
  }, []);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'fa' ? 'en' : 'fa'));
  }, []);

  const handleAutoPause = useCallback(() => {
    const engine = engineRef.current;
    keysHeldRef.current.clear();
    if (engine.state === 'playing' && engine.pendingRelicChoices.length === 0) {
      engine.state = 'paused';
      syncDomState(engine.getHudSnapshot());
    }
  }, [syncDomState]);

  const handleTouchControl = useCallback((action: 'left' | 'right' | 'jump' | 'attack' | 'mythic' | 'dodge' | 'flask', pressed: boolean) => {
    if (pressed) soundEngine.unlockAudio();
    if (action === 'left') {
      if (pressed) keysHeldRef.current.add('ArrowLeft');
      else keysHeldRef.current.delete('ArrowLeft');
    } else if (action === 'right') {
      if (pressed) keysHeldRef.current.add('ArrowRight');
      else keysHeldRef.current.delete('ArrowRight');
    } else if (action === 'jump') {
      if (pressed) {
        if (!keysHeldRef.current.has('Space')) {
          jumpJustPressedRef.current = true;
          touchJumpDownAtRef.current = performance.now();
        }
        keysHeldRef.current.add('Space');
      } else {
        const heldMs = performance.now() - touchJumpDownAtRef.current;
        keysHeldRef.current.delete('Space');
        if (heldMs >= 115) {
          jumpJustReleasedRef.current = true;
        }
      }
    } else if (action === 'attack' && pressed) {
      attackJustPressedRef.current = true;
    } else if (action === 'mythic' && pressed) {
      mythicJustPressedRef.current = true;
    } else if (action === 'dodge' && pressed) {
      dodgeJustPressedRef.current = true;
    } else if (action === 'flask' && pressed) {
      flaskJustPressedRef.current = true;
    }
  }, []);

  const handlersRef = useRef({
    handleStartRun,
    handleSelectRelic,
    handleDismissDialogue,
    handleRestart,
    handleToggleMute,
    handleToggleLang,
    lang,
  });
  useEffect(() => {
    handlersRef.current = {
      handleStartRun,
      handleSelectRelic,
      handleDismissDialogue,
      handleRestart,
      handleToggleMute,
      handleToggleLang,
      lang,
    };
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.title = lang === 'fa' ? 'هفت‌خوانِ رستم' : 'Haft Khan: The Seven Trials of Rostam';
    }
  }, [handleStartRun, handleSelectRelic, handleDismissDialogue, handleRestart, handleToggleMute, handleToggleLang, lang]);

  useEffect(() => {
    const unsub = subscribeAssetProgress((prog) => {
      setAssetProgress(prog);
      if (prog.ready) setGateReleased(true);
    });
    const safetyTimer = window.setTimeout(() => setGateReleased(true), 3500);
    return () => {
      unsub();
      window.clearTimeout(safetyTimer);
    };
  }, []);

  useEffect(() => {
    const unlock = () => soundEngine.unlockAudio();
    const onVisibility = () => soundEngine.setTabHidden(document.hidden);
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', onVisibility);
      soundEngine.stopAmbient();
    };
  }, []);

  const isDialogueOpen = hud.activeDialogue !== null;

  useEffect(() => {
    soundEngine.setMusicTrack(pickMusicTrack(hud));
    soundEngine.setMusicDucked(hud.state === 'paused');
    if (hud.state !== 'playing' || hud.pendingRelicChoices.length > 0 || isDialogueOpen) {
      clearAllInputRefs();
    }
  }, [hud.state, hud.khanNumber, hud.khan2Phase, hud.bossActive, hud.pendingRelicChoices.length, isDialogueOpen, clearAllInputRefs]);

  // Also clear held directional inputs on the exact transition out of dialogue so no phantom auto-run can occur
  useEffect(() => {
    clearAllInputRefs();
  }, [isDialogueOpen, clearAllInputRefs]);

  useEffect(() => {
    if (hud.state === 'playing' || hud.state === 'gameover') {
      saveKhanProgress(hud.khanNumber, hud.highestReachedStage, hud.bestScore);
    }
  }, [hud.state, hud.khanNumber, hud.highestReachedStage, hud.bestScore]);

  useEffect(() => {
    preloadAllGameAtlases();
    preloadGameAssets();
    const engine = engineRef.current;
    const params = new URLSearchParams(window.location.search);
    const stgParam = parseInt(params.get('stage') || '0', 10);
    const initialStage = !isNaN(stgParam) && stgParam >= 0 && stgParam <= 7 ? stgParam : 0;

    if (params.get('autostart') === '1') {
      engine.startNewRun(initialStage);
      if (params.get('boss') === '1') {
        engine.player.x = engine.level.bossArenaX + 44;
      }
      if (params.get('relics') === '1') {
        engine.bossArenaLocked = true;
        engine.damageBoss(999);
        engine.hitstopTimer = 0;
        engine.outcomeDelayTimer = 0;
      }
      syncDomState(engine.getHudSnapshot());
    } else {
      engine.loadStage(initialStage, false, false);
      syncDomState(engine.getHudSnapshot());
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      if (code === 'KeyM') {
        handlersRef.current.handleToggleMute();
        return;
      }
      if (code === 'KeyL') {
        handlersRef.current.handleToggleLang();
        return;
      }
      if (code === 'KeyR' && engine.state === 'playing' && engine.pendingRelicChoices.length === 0) {
        handlersRef.current.handleRestart();
        return;
      }

      // Keyboard selection (1, 2, 3) on Simorgh Relic Altar
      if (engine.state === 'playing' && engine.pendingRelicChoices.length > 0) {
        if (code === 'Digit1' && engine.pendingRelicChoices[0]) {
          handlersRef.current.handleSelectRelic(engine.pendingRelicChoices[0].id);
          return;
        }
        if (code === 'Digit2' && engine.pendingRelicChoices[1]) {
          handlersRef.current.handleSelectRelic(engine.pendingRelicChoices[1].id);
          return;
        }
        if (code === 'Digit3' && engine.pendingRelicChoices[2]) {
          handlersRef.current.handleSelectRelic(engine.pendingRelicChoices[2].id);
          return;
        }
        return;
      }

      if (engine.state === 'title' || engine.state === 'gameover') {
        if (code === 'Enter' || code === 'Space') {
          e.preventDefault();
          handlersRef.current.handleStartRun();
          return;
        }
      }

      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      const wasHeld = keysHeldRef.current.has(code);
      keysHeldRef.current.add(code);

      if (!wasHeld) {
        const dialogueBlocking = engine.state === 'playing' && engine.activeDialogue !== null;
        if (dialogueBlocking && (code === 'Space' || code === 'Enter')) {
          e.preventDefault();
          handlersRef.current.handleDismissDialogue();
          return;
        }
        if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
          jumpJustPressedRef.current = true;
        }
        if (code === 'KeyJ' || code === 'KeyZ' || code === 'Enter') {
          attackJustPressedRef.current = true;
        }
        if (code === 'KeyK' || code === 'KeyX') {
          mythicJustPressedRef.current = true;
        }
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyC') {
          dodgeJustPressedRef.current = true;
        }
        if (code === 'KeyQ' || code === 'KeyE') {
          flaskJustPressedRef.current = true;
        }
        if (code === 'Escape' || code === 'KeyP') {
          pauseJustPressedRef.current = true;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      keysHeldRef.current.delete(code);
      if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
        jumpJustReleasedRef.current = true;
      }
    };

    const clearHeldInputs = () => {
      keysHeldRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeldInputs);
    document.addEventListener('visibilitychange', clearHeldInputs);

    let animId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;
    let lastSnap = engine.getHudSnapshot();
    let prevDialogueOpen = engine.activeDialogue !== null;

    const tick = (now: number) => {
      const dialogueOpenBefore = engine.activeDialogue !== null;
      if (dialogueOpenBefore !== prevDialogueOpen) {
        keysHeldRef.current.clear();
        jumpJustPressedRef.current = false;
        jumpJustReleasedRef.current = false;
        attackJustPressedRef.current = false;
        mythicJustPressedRef.current = false;
        dodgeJustPressedRef.current = false;
        flaskJustPressedRef.current = false;
        prevDialogueOpen = dialogueOpenBefore;
      }
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const held = keysHeldRef.current;
      const input: InputState = {
        left: held.has('ArrowLeft') || held.has('KeyA'),
        right: held.has('ArrowRight') || held.has('KeyD'),
        up: held.has('ArrowUp') || held.has('KeyW'),
        down: held.has('ArrowDown') || held.has('KeyS'),
        jumpHeld: held.has('Space') || held.has('KeyW') || held.has('ArrowUp'),
        jumpJustPressed: jumpJustPressedRef.current,
        jumpJustReleased: jumpJustReleasedRef.current,
        attackJustPressed: attackJustPressedRef.current,
        mythicJustPressed: mythicJustPressedRef.current,
        dodgeJustPressed: dodgeJustPressedRef.current,
        flaskJustPressed: flaskJustPressedRef.current,
        pauseJustPressed: pauseJustPressedRef.current,
      };

      jumpJustPressedRef.current = false;
      jumpJustReleasedRef.current = false;
      attackJustPressedRef.current = false;
      mythicJustPressedRef.current = false;
      dodgeJustPressedRef.current = false;
      flaskJustPressedRef.current = false;
      pauseJustPressedRef.current = false;

      engine.step(rawDt, input);

      const dialogueOpenAfter = engine.activeDialogue !== null;
      if (dialogueOpenAfter !== prevDialogueOpen) {
        keysHeldRef.current.clear();
        jumpJustPressedRef.current = false;
        jumpJustReleasedRef.current = false;
        attackJustPressedRef.current = false;
        mythicJustPressedRef.current = false;
        dodgeJustPressedRef.current = false;
        flaskJustPressedRef.current = false;
        prevDialogueOpen = dialogueOpenAfter;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGame(ctx, engine, handlersRef.current.lang);
        }
      }

      const urgentChange =
        engine.state !== lastSnap.state ||
        engine.player.hp !== lastSnap.hp ||
        engine.player.flasks !== lastSnap.flasks ||
        engine.boss.hp !== lastSnap.bossHp ||
        engine.activeDialogue !== lastSnap.activeDialogue ||
        engine.pendingRelicChoices.length !== lastSnap.pendingRelicChoices.length;

      if (urgentChange || now - lastHudSync >= 80) {
        const nextSnap = engine.getHudSnapshot();
        if (hasHudChanged(lastSnap, nextSnap)) {
          lastSnap = nextSnap;
          lastHudSync = now;
          syncDomState(nextSnap);
        } else {
          lastHudSync = now;
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeldInputs);
      document.removeEventListener('visibilitychange', clearHeldInputs);
    };
  }, [syncDomState]);

  return (
    <div className="relative w-full h-[100dvh] bg-[#06070a] flex items-center justify-center overflow-hidden select-none touch-none">
      <canvas
        ref={canvasRef}
        width={VIRTUAL_WIDTH}
        height={VIRTUAL_HEIGHT}
        tabIndex={0}
        data-testid="game-canvas"
        aria-label={lang === 'fa' ? 'میدان نبرد هفت‌خوان رستم' : 'Haft Khan: The Seven Trials of Rostam Game Playfield'}
        onPointerDown={(e) => {
          soundEngine.unlockAudio();
          if (
            e.pointerType === 'mouse' &&
            engineRef.current.state === 'playing' &&
            engineRef.current.pendingRelicChoices.length === 0
          ) {
            attackJustPressedRef.current = true;
          }
        }}
        className="w-full h-full object-contain pixel-canvas focus:outline-none touch-none"
      />

      <GameHud
        hud={hud}
        muted={muted}
        musicVolume={musicVolume}
        sfxVolume={sfxVolume}
        lang={lang}
        hapticsEnabled={hapticsEnabled}
        hapticsSupported={hapticsSupported}
        onStartRun={handleStartRun}
        onSelectRelic={handleSelectRelic}
        onDismissDialogue={handleDismissDialogue}
        onResume={handleResume}
        onPauseToggle={handlePauseToggle}
        onAutoPause={handleAutoPause}
        onRestart={handleRestart}
        onReturnTitle={handleReturnTitle}
        onToggleMute={handleToggleMute}
        onSetMusicVolume={handleSetMusicVolume}
        onSetSfxVolume={handleSetSfxVolume}
        onToggleHaptics={handleToggleHaptics}
        onToggleLang={handleToggleLang}
        onTouchControl={handleTouchControl}
      />

      {!gateReleased && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 bg-[#06070a] flex flex-col items-center justify-center gap-4 px-6"
        >
          <div className="text-center space-y-1">
            <div className="font-shahnameh text-2xl sm:text-3xl font-bold text-[#f8ecd1]">
              {lang === 'fa' ? 'هفت‌خوانِ رستم' : 'HAFT KHAN'}
            </div>
            <div className="text-[11px] tracking-[0.2em] uppercase text-[#d4a243]/90">
              {lang === 'fa' ? 'در حال آماده‌سازی نگاره‌ها...' : 'Preparing Atlases...'}
            </div>
          </div>
          <div className="w-52 sm:w-64 h-1 bg-[#121622] border border-[#d4a243]/40 overflow-hidden">
            <div
              className="h-full bg-[#d4a243] transition-[width] duration-150"
              style={{
                width: `${
                  assetProgress.total > 0
                    ? Math.min(100, Math.round((assetProgress.loaded / assetProgress.total) * 100))
                    : 15
                }%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
