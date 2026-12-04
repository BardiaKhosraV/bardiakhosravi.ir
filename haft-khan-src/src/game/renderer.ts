import {
  GameEngine,
  KHAN2_FOUNTAIN_XS,
  KHAN2_OASIS_RAKHSH_X,
  KHAN2_OASIS_START_X,
  SLEEPING_ROSTAM_X,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './engine';
import { GROUND_Y } from './levels';
import { PlayerEntity } from './types';
import { RostamThirstPose } from './spriteAtlases';
import {
  drawBrushpile,
  drawDesertRostam,
  drawDetailedBoss,
  drawDetailedEnemy,
  drawDetailedProjectile,
  drawDetailedRakhsh,
  drawDetailedRamGuardian,
  drawDetailedRostam,
  drawOasisProp,
  drawPersianOnager,
  drawPlayableRakhsh,
  drawSleepingRostam,
  drawZabolNpc,
} from './sprites';
import { getWorldAssets } from './assets';

function getFloorBiomeY(khanNumber: number): number {
  if (khanNumber === 1) return 0; // Mossy marsh stone
  if (khanNumber === 5 || khanNumber === 7) return 384; // Ash / Abyssal slate stone
  return 192; // Scorched amber / desert stone
}

function drawTiledHorizontal(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  let offset = 0;
  while (offset < dw) {
    const sliceW = Math.min(sw, dw - offset);
    ctx.drawImage(img, sx, sy, sliceW, sh, dx + offset, dy, sliceW, dh);
    offset += sliceW;
  }
}

/**
 * Single shared fire-sprite renderer used across Title Screen, Khan I campfires,
 * Atashkadeh fire shrines, boss-gate braziers, and lava/hex flame beds so every
 * fire instance matches Level 1's 40-frame pixel animation consistently.
 */
function drawUnifiedFireSprite(
  ctx: CanvasRenderingContext2D,
  world: ReturnType<typeof getWorldAssets>,
  cx: number,
  baseY: number,
  t: number,
  phaseOffset: number = 0,
  includeBaseLogs: boolean = true,
  fallbackOuterColor: string = '#b91c1c'
): void {
  if (world.campfireSheet) {
    const rawFrame = Math.floor(t * 14 + phaseOffset);
    const frame = ((rawFrame % 40) + 40) % 40;
    const col = frame % 5;
    const row = Math.floor(frame / 5);
    const srcH = includeBaseLogs ? 32 : 27;
    const drawY = includeBaseLogs ? Math.round(baseY - 30) : Math.round(baseY - 26);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      world.campfireSheet,
      col * 32,
      row * 32,
      32,
      srcH,
      Math.round(cx - 16),
      drawY,
      32,
      srcH
    );
    return;
  }

  const flicker = Math.floor(Math.sin(t * 14 + phaseOffset) * 3);
  const bx = Math.round(cx);
  const by = Math.round(baseY);
  if (includeBaseLogs) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(bx - 8, by - 3, 16, 3);
  }
  ctx.fillStyle = fallbackOuterColor;
  ctx.fillRect(bx - 6, by - 12 - flicker, 12, 9 + flicker);
  ctx.fillStyle = '#f97316';
  ctx.fillRect(bx - 4, by - 10 - flicker, 8, 7 + flicker);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(bx - 2, by - 8 - flicker, 4, 5 + flicker);
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  lang: 'fa' | 'en' = 'fa'
): void {
  ctx.imageSmoothingEnabled = false;
  const pal = engine.level.palette;
  const t = engine.worldTime;

  // Camera shake offset from decaying trauma^2
  const shakeMag = engine.cameraTrauma * engine.cameraTrauma * 6;
  const shakeX = shakeMag > 0.1 ? Math.round((Math.random() - 0.5) * 2 * shakeMag) : 0;
  const shakeY = shakeMag > 0.1 ? Math.round((Math.random() - 0.5) * 2 * shakeMag) : 0;
  const maxCamX = Math.max(0, engine.level.levelWidth - VIRTUAL_WIDTH);
  const rawCamX = Math.round(engine.cameraX - engine.cameraKickX) - shakeX;
  const camX = engine.state === 'title' ? 0 : Math.max(0, Math.min(maxCamX, rawCamX));

  ctx.save();
  ctx.translate(0, shakeY);

  // 1. GOTHIC-PERSIAN SKY & ECLIPSE / BLOOD-MOON BACKDROP
  const khan1DawnProg =
    engine.state !== 'title' && engine.level.playableHero === 'rakhsh' && engine.dawnCutscenePhase !== 'none'
      ? Math.min(1, 1 - engine.dawnCutsceneTimer / 4.6)
      : 0;
  drawPersianSky(
    ctx,
    pal,
    t,
    engine.level.khanNumber,
    engine.state === 'title',
    camX,
    khan1DawnProg,
    engine.level.mechanicId === 'oasis_spring' ? engine.khan2Phase : undefined,
    engine.player.desertHeat
  );

  // 2. DISTANT SAKHREH-PARDAZI DARK CRAGS & CRUMBLING PERSIAN IWAN RUINS (PARALLAX)
  drawSakhrehRocksAndRuins(ctx, pal, camX, engine.level.khanNumber);

  // 3. KHAN-SPECIFIC ATMOSPHERIC BOTANICAL LAYER
  drawKhanBotanicalLayer(ctx, engine.level.khanNumber, pal, camX, t);

  // 4. STAGE PROPS (ATASHKADEH SHRINE, CENSER BRAZIERS, CYPRESSES, ARCHWAYS, RAKHSH)
  drawStageProps(ctx, engine, camX, t);

  // 5. WEATHERED PERSIAN GIRIH FLAGSTONE PLATFORMS
  drawPlatforms(ctx, engine, camX, t);

  // 6. HAZARDS (THORNS, QUICKSAND, LAVA VENTS, HEX BRAZIERS, DARK SPIKES)
  drawHazards(ctx, engine, camX, t);

  // 7. TITLE SCREEN GOTHIC MINIATURE DIORAMA OR ACTIVE GAMEPLAY ACTORS
  if (engine.state === 'title') {
    drawTitleMiniatureScene(ctx, t);
  } else {
    for (const e of engine.enemies) {
      if (e.x + e.w < camX - 28 || e.x > camX + VIRTUAL_WIDTH + 28) continue;
      drawDetailedEnemy(ctx, e, camX, t, pal.accent);
    }

    if (engine.level.playableHero === 'rakhsh') {
      const sleepPose =
        engine.dawnCutscenePhase !== 'none'
          ? engine.dawnCutscenePhase
          : engine.slumberFlashTimer > 0 || engine.boss.x < 250
          ? 'stir'
          : 'sleep';
      const rostamWorldX =
        engine.dawnCutscenePhase === 'reproach'
          ? 168
          : engine.dawnCutscenePhase === 'groom'
          ? 190
          : SLEEPING_ROSTAM_X;
      if (engine.dawnCutscenePhase === 'none') {
        const rx = Math.round(SLEEPING_ROSTAM_X - camX);
        const endangered = engine.slumberFlashTimer > 0 || engine.boss.x < 250;
        const glow = ctx.createRadialGradient(rx, GROUND_Y - 12, 4, rx, GROUND_Y - 12, 46);
        glow.addColorStop(0, endangered ? 'rgba(239, 68, 68, 0.28)' : 'rgba(212, 162, 67, 0.20)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(rx - 46, GROUND_Y - 58, 92, 58);
      }
      drawSleepingRostam(ctx, rostamWorldX, GROUND_Y, camX, sleepPose, 1);
    }

    if (!engine.level.noBoss && (engine.bossArenaLocked || engine.boss.x - camX < VIRTUAL_WIDTH + 56)) {
      if (engine.boss.stalkPhase) {
        // Gleaming Lion amber eyes stalking inside the tall nocturnal reeds
        const sx = Math.round(575 - camX);
        if (sx > -40 && sx < VIRTUAL_WIDTH + 40) {
          for (let i = -2; i <= 2; i++) {
            const sway = Math.round(Math.sin(t * 9 + i) * 3);
            ctx.fillStyle = '#0f2920';
            ctx.fillRect(sx + i * 7 + sway, GROUND_Y - 46, 3, 46);
          }
          if (Math.sin(t * 7) > -0.6) {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx - 5, GROUND_Y - 26, 3, 2);
            ctx.fillRect(sx + 2, GROUND_Y - 26, 3, 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(sx - 4, GROUND_Y - 26, 1, 1);
            ctx.fillRect(sx + 3, GROUND_Y - 26, 1, 1);
          }
        }
      } else {
        const isBossSpeaking = Boolean(engine.activeDialogue && !engine.activeDialogue.isRostam);
        if (engine.boss.cloneX !== null) {
          ctx.save();
          ctx.globalAlpha = 0.5;
          drawDetailedBoss(ctx, { ...engine.boss, x: engine.boss.cloneX }, camX, t, pal.accent, isBossSpeaking);
          ctx.restore();
        }
        drawBossPhaseAura(ctx, engine, camX, t);
        drawDetailedBoss(ctx, engine.boss, camX, t, pal.accent, isBossSpeaking);
        drawBossTelegraph(ctx, engine, camX, t);

        // Tactical prompts on Shir-e Jiyan for Fore-Hooves Counter [J] and Dodge Back-Bite [K]
        if (engine.level.playableHero === 'rakhsh' && engine.boss.state !== 'ko') {
          const bx = Math.round(engine.boss.x + engine.boss.w / 2 - camX);
          const by = Math.round(engine.boss.y - 14 + Math.sin(t * 7) * 2);
          if ((engine.boss.backExposedTimer ?? 0) > 0) {
            ctx.save();
            ctx.fillStyle = 'rgba(127, 29, 29, 0.9)';
            ctx.fillRect(bx - 16, by - 9, 32, 11);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx - 16, by - 9, 32, 11);
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[K]!', bx, by - 1);
            ctx.restore();
          } else if (engine.boss.state === 'windup') {
            ctx.save();
            ctx.fillStyle = 'rgba(7, 8, 13, 0.88)';
            ctx.fillRect(bx - 13, by - 9, 26, 11);
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx - 13, by - 9, 26, 11);
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[J]', bx, by - 1);
            ctx.restore();
          }
        }
      }
    }

    if (engine.ram.active) {
      const solidMirages = engine.platforms.filter(
        (pl) => pl.kind === 'mirage' && engine.isPlatformSolid(pl)
      );
      drawDetailedRamGuardian(ctx, engine.ram, camX, t, {
        player: engine.player,
        inSanctuary: engine.isPlayerInRamSanctuary(),
        solidMirages,
        promptCharge: engine.bossArenaLocked && engine.boss.veiled,
      });
    }
    if (engine.level.mechanicId === 'zabol_hunt') {
      for (const npc of engine.prologueNpcs) {
        drawZabolNpc(ctx, npc, camX, t);
        if (!npc.talked) {
          const ncx = Math.round(npc.x + npc.w / 2 - camX);
          const ncy = Math.round(npc.y - 12 + Math.sin(t * 5 + npc.x) * 2);
          ctx.fillStyle = '#d4a243';
          ctx.fillRect(ncx - 2, ncy - 6, 4, 4);
        }
      }
      if (engine.prologuePhase === 'hunt') {
        const roperScreen = {
          x: Math.round(engine.player.x + engine.player.w / 2 - camX + engine.player.facing * 10),
          y: Math.round(engine.player.y + engine.player.h * 0.44),
        };
        for (const onager of engine.onagers) {
          drawPersianOnager(ctx, onager, camX, t, roperScreen);
        }
      }
    }
    if (engine.level.mechanicId === 'oasis_spring') {
      // Glowing Turquoise Celestial Ram Hoof-Tracks along rocks & mirages
      for (const tr of engine.ramTracks) {
        const tx = Math.round(tr.x - camX);
        if (tx < -12 || tx > VIRTUAL_WIDTH + 12) continue;
        const pulse = Math.min(1, tr.life * 0.45) * (0.65 + Math.sin(t * 6 + tr.x * 0.1) * 0.35);
        ctx.fillStyle = `rgba(6, 182, 212, ${(pulse * 0.45).toFixed(2)})`;
        ctx.fillRect(tx - 6, tr.y - 4, 12, 4);
        ctx.fillStyle = `rgba(165, 243, 252, ${pulse.toFixed(2)})`;
        ctx.fillRect(tx - 4, tr.y - 3, 3, 2);
        ctx.fillRect(tx + 1, tr.y - 3, 3, 2);
      }

      if (engine.khan2Phase === 'oasis_hunt' || engine.khan2Phase === 'oasis_oath') {
        for (const onager of engine.onagers) {
          drawPersianOnager(ctx, onager, camX, t);
        }
      }
    }

    drawGroundContactShadows(ctx, engine, camX);
    drawAfterimages(ctx, engine, camX);

    if (engine.level.playableHero === 'rakhsh') {
      drawPlayableRakhsh(ctx, engine.player, camX, t);
    } else if (engine.level.mechanicId === 'oasis_spring') {
      const p = engine.player;
      const isMovingOrAir = Math.abs(p.vx) > 10 || !p.grounded;
      let exclusivePose: RostamThirstPose | null = null;

      if (engine.khan2Phase === 'collapse') {
        exclusivePose = engine.khan2Timer > 1.7 ? 'prayer' : 'collapsed';
      } else if (engine.khan2Phase === 'oasis_hunt' && engine.khan2Timer > 0.1) {
        // Animated 2-frame oasis splash right after pressing J/K beside Rakhsh
        exclusivePose = Math.floor(t * 6.5) % 2 === 0 ? 'wash_a' : 'wash_b';
      } else if (engine.khan2Phase === 'oasis_hunt') {
        if (p.mythicCastTimer > 0) {
          // 3-beat shot animation: Draw -> Release -> Follow-Through
          if (p.mythicCastTimer > 0.34) {
            exclusivePose = 'bow_draw';
          } else if (p.mythicCastTimer > 0.16) {
            exclusivePose = 'bow_release';
          } else {
            exclusivePose = 'bow_follow';
          }
        } else if (!isMovingOrAir) {
          // Poised kneeling aim with subtle living draw/cape cadence when stationary
          exclusivePose = Math.sin(t * 2.8) > -0.15 ? 'bow_draw' : 'bow_nock';
        }
      }

      if (exclusivePose) {
        drawDesertRostam(ctx, p, camX, t, exclusivePose);
      } else {
        // Use Rostam's full 6-frame walk/run, 4-frame idle, jump & dodge atlas from the other Khans!
        const desertWeariness =
          engine.khan2Phase === 'march'
            ? Math.max(0.35, Math.min(1, p.desertHeat / 85))
            : engine.khan2Phase === 'track_ram' && p.desertHeat >= 50
            ? Math.min(0.8, (p.desertHeat - 45) / 55)
            : 0;
        drawDetailedRostam(ctx, p, camX, t, engine.level.mechanicId, desertWeariness);
      }
    } else {
      drawDetailedRostam(ctx, engine.player, camX, t, engine.level.mechanicId);
    }
    drawProjectiles(ctx, engine, camX, t);
    drawFloatingBarks(ctx, engine, camX, lang);
    drawFloatingNumbers(ctx, engine, camX);

    // Khan II Blinding Pixel Heat Shimmer Veil when parched in the desert
    if (
      engine.level.mechanicId === 'oasis_spring' &&
      !engine.khan2Phase.startsWith('oasis') &&
      engine.player.desertHeat >= 40
    ) {
      const heatAlpha = Math.min(0.24, ((engine.player.desertHeat - 40) / 60) * 0.24);
      ctx.fillStyle = `rgba(254, 240, 138, ${heatAlpha.toFixed(2)})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      for (let hy = 120; hy < GROUND_Y - 12; hy += 18) {
        const waveX = Math.round(Math.sin(t * 7.5 + hy * 0.3) * 14);
        ctx.fillStyle = `rgba(255, 247, 224, ${(heatAlpha * 0.55).toFixed(2)})`;
        ctx.fillRect((hy * 5 + waveX + VIRTUAL_WIDTH) % VIRTUAL_WIDTH, hy, 42, 2);
      }
    }

    if (engine.level.mechanicId === 'zabol_hunt' && engine.prologuePhase === 'sleep_fade') {
      const fadeAlpha = Math.min(0.88, Math.max(0, 1 - engine.prologueTimer / 2.2) * 0.88);
      if (fadeAlpha > 0.02) {
        ctx.fillStyle = `rgba(6, 9, 20, ${fadeAlpha.toFixed(2)})`;
        ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
      }
    }
  }

  // 8. POOLED EMBER / BLOOD / ASH PARTICLES
  for (const pt of engine.particles) {
    if (!pt.active) continue;
    const sx = Math.round(pt.x - (engine.state === 'title' ? 0 : camX));
    const sy = Math.round(pt.y);
    ctx.fillStyle = pt.color;
    ctx.fillRect(sx, sy, pt.size, pt.size);
  }

  // 8B. PER-KHAN ATMOSPHERIC LIGHTING & ENVIRONMENTAL MOTES
  if (engine.state !== 'title') {
    drawPerKhanAtmosphere(ctx, engine, camX, t);
    drawForegroundParallax(ctx, engine, camX, t);
    drawBossCinematicEffects(ctx, engine, camX, t);
  }

  // 9. BLASPHEMOUS-STYLE DARK CHIAROSCURO VIGNETTE, KHAN VII LANTERN & LOW-HP PULSE
  drawAtmosphericVignette(ctx, engine, camX);

  ctx.restore();

  // 10. ILLUMINATED MANUSCRIPT JADVAL & LACHAK CORNER SPANDRELS
  drawManuscriptBorder(ctx, pal);
}

function drawPrologueSky(ctx: CanvasRenderingContext2D, t: number, prog: number): void {
  // Two days compressed into one ride (دوروز در یک روز): Dawn -> Midday -> Crimson Dusk -> Night
  const lerpHex = (c1: string, c2: string, a: number): string => {
    const k = Math.max(0, Math.min(1, a));
    const n1 = parseInt(c1.slice(1), 16);
    const n2 = parseInt(c2.slice(1), 16);
    const r = Math.round(((n1 >> 16) & 255) * (1 - k) + ((n2 >> 16) & 255) * k);
    const g = Math.round(((n1 >> 8) & 255) * (1 - k) + ((n2 >> 8) & 255) * k);
    const b = Math.round((n1 & 255) * (1 - k) + (n2 & 255) * k);
    return `rgb(${r},${g},${b})`;
  };

  let topCol = '#243c5a';
  let botCol = '#e7a960';
  if (prog < 0.35) {
    const k = prog / 0.35;
    topCol = lerpHex('#243c5a', '#1d4ed8', k);
    botCol = lerpHex('#e7a960', '#93c5fd', k);
  } else if (prog < 0.72) {
    const k = (prog - 0.35) / 0.37;
    topCol = lerpHex('#1d4ed8', '#3b1c42', k);
    botCol = lerpHex('#93c5fd', '#ea580c', k);
  } else {
    const k = (prog - 0.72) / 0.28;
    topCol = lerpHex('#3b1c42', '#060a14', k);
    botCol = lerpHex('#ea580c', '#131d2e', k);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // Twinkling evening stars fading in toward reedbed twilight
  if (prog > 0.58) {
    const starAlpha = Math.min(0.9, (prog - 0.58) / 0.35);
    ctx.fillStyle = `rgba(254, 240, 138, ${starAlpha.toFixed(2)})`;
    for (let i = 0; i < 24; i++) {
      const sx = (i * 59 + 19) % VIRTUAL_WIDTH;
      const sy = 10 + ((i * 37) % 105);
      if (Math.sin(t * 2.2 + i) > -0.3) {
        ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
      }
    }
  }

  // Sun arc descending westwards across the two-day gallop
  if (prog < 0.85) {
    const sunX = 110 + prog * 280;
    const sunY = 48 + Math.pow(prog - 0.32, 2) * 260;
    ctx.fillStyle = prog > 0.55 ? 'rgba(234, 88, 12, 0.32)' : 'rgba(253, 224, 71, 0.28)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = prog > 0.55 ? '#fb923c' : '#fef08a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Slender silver crescent moon rises over the evening reedbeds
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(388, 48, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.arc(392, 46, 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPersianSky(
  ctx: CanvasRenderingContext2D,
  pal: GameEngine['level']['palette'],
  t: number,
  khanNumber: number,
  isTitle: boolean,
  camX: number = 0,
  dawnProg: number = 0,
  khan2Phase?: string,
  desertHeat: number = 0
): void {
  if (!isTitle && khanNumber === 0) {
    drawPrologueSky(ctx, t, Math.max(0, Math.min(1, camX / 1720)));
    return;
  }
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  if (!isTitle && khanNumber === 2) {
    const oasisProg =
      khan2Phase && khan2Phase.startsWith('oasis')
        ? 1
        : Math.max(0, Math.min(1, (camX - 1160) / 480));
    if (oasisProg < 0.98) {
      // Blinding white-ochre sun glare over scorching desert
      const glare = Math.min(0.42, desertHeat / 180) * (1 - oasisProg);
      ctx.fillStyle = `rgba(255, 248, 210, ${(0.22 + glare).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(340, 56, 36 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(340, 56, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    if (oasisProg > 0.02) {
      // Sudden bloom of turquoise & emerald oasis life
      const oGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      oGrad.addColorStop(0, `rgba(12, 74, 110, ${(oasisProg * 0.85).toFixed(2)})`);
      oGrad.addColorStop(0.65, `rgba(13, 148, 136, ${(oasisProg * 0.72).toFixed(2)})`);
      oGrad.addColorStop(1, `rgba(167, 243, 208, ${(oasisProg * 0.48).toFixed(2)})`);
      ctx.fillStyle = oGrad;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, GROUND_Y);
    }
  }

  if (dawnProg > 0.01) {
    // Dawn breaks across Khan I reeds after Shir-e Jiyan is slain
    const dGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    dGrad.addColorStop(0, `rgba(49, 46, 129, ${(dawnProg * 0.72).toFixed(2)})`);
    dGrad.addColorStop(1, `rgba(245, 158, 11, ${(dawnProg * 0.68).toFixed(2)})`);
    ctx.fillStyle = dGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, GROUND_Y);

    ctx.fillStyle = `rgba(253, 224, 71, ${(dawnProg * 0.48).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(360, GROUND_Y - 12 - dawnProg * 72, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle gothic horizon mist band
  const mistGrad = ctx.createLinearGradient(0, GROUND_Y - 78, 0, GROUND_Y);
  mistGrad.addColorStop(0, 'rgba(7, 8, 13, 0)');
  mistGrad.addColorStop(1, 'rgba(7, 8, 13, 0.55)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, GROUND_Y - 78, VIRTUAL_WIDTH, 78);

  // Faint gold-leaf stars
  ctx.fillStyle = pal.cloudGold;
  for (let i = 0; i < 28; i++) {
    const sx = (i * 73 + 19) % VIRTUAL_WIDTH;
    const sy = (i * 29 + 11) % 104;
    const twinkle = Math.sin(t * 2.2 + i) > 0.35;
    ctx.fillRect(sx, sy, 1, 1);
    if (twinkle && i % 4 === 0) {
      ctx.fillRect(sx - 1, sy, 3, 1);
      ctx.fillRect(sx, sy - 1, 1, 3);
    }
  }

  // Monumental Eclipse / Blood-Crescent celestial body (Blasphemous gothic mood)
  const cx = 382;
  const cy = 58;
  // Outer faint halo ring
  ctx.strokeStyle = 'rgba(212, 162, 67, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.stroke();

  if (khanNumber === 2 || khanNumber === 6) {
    // Solar Eclipse (خورشیدگرفتگی)
    ctx.fillStyle = pal.cloudGold;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tarnished Gold Crescent Moon
    ctx.fillStyle = pal.cloudGold;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 3, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Abr-e Badi (Dark-fantasy gilded spiral ribbon clouds)
  for (let i = 0; i < 4; i++) {
    const cloudX = ((i * 135 - Math.floor(t * 5)) % (VIRTUAL_WIDTH + 90)) - 45;
    if (isTitle && cloudX < 210) continue;
    const cloudY = isTitle ? 32 + (i % 2) * 24 : 38 + (i % 2) * 28;
    drawPersianCloud(ctx, cloudX, cloudY, pal.cloudGold);
  }
}

function drawPersianCloud(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = '#0a0d14';
  ctx.fillRect(x - 1, y + 1, 40, 4);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 38, 3);
  ctx.fillRect(x + 6, y - 3, 26, 3);
  ctx.fillRect(x + 12, y - 6, 14, 3);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(x + 10, y - 3, 16, 1);
  // Spiral tails
  ctx.fillStyle = color;
  ctx.fillRect(x - 8, y + 2, 10, 2);
  ctx.fillRect(x - 10, y - 1, 2, 3);
  ctx.fillRect(x + 36, y + 2, 10, 2);
  ctx.fillRect(x + 44, y - 2, 3, 4);
}

function drawSakhrehRocksAndRuins(
  ctx: CanvasRenderingContext2D,
  pal: GameEngine['level']['palette'],
  camX: number,
  khanNumber: number
): void {
  // Layer A (0.2x Parallax): Continuous Shahnameh Sakhreh mountain ridges / dunes (no blocky wall seams)
  const farOffset = Math.floor(camX * 0.2);
  const ridgeSpan = 96;
  const ridgeSteps = 8;

  if (khanNumber === 1) {
    // Khan I: Soft misty midnight reed-marsh horizon behind pines (zero rocky blocks)
    ctx.fillStyle = 'rgba(13, 25, 42, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let sx = 0; sx <= VIRTUAL_WIDTH + 16; sx += 16) {
      const worldX = sx + farOffset;
      const h = 16 + Math.round(8 * Math.sin(worldX * 0.025) + 6 * Math.cos(worldX * 0.06));
      ctx.lineTo(sx, GROUND_Y - h);
    }
    ctx.lineTo(VIRTUAL_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  } else if (khanNumber === 0 || khanNumber === 2) {
    // Stage 0 Zabolestan rolling hills & Khan II sweeping wind-carved sand dunes
    const isOasisArea = khanNumber === 2 ? Math.max(0.22, 1 - Math.max(0, (camX - (KHAN2_OASIS_START_X - 480)) / 520)) : 0.78;
    ctx.save();
    ctx.globalAlpha = isOasisArea;
    ctx.fillStyle = pal.rockPrimary;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let sx = 0; sx <= VIRTUAL_WIDTH + 12; sx += 12) {
      const wx = sx + farOffset;
      const h =
        khanNumber === 0
          ? 24 + Math.round(10 * Math.sin(wx * 0.018) + 6 * Math.sin(wx * 0.047))
          : 28 + Math.round(14 * Math.sin(wx * 0.021) + 7 * Math.cos(wx * 0.052));
      ctx.lineTo(sx, GROUND_Y - h);
    }
    ctx.lineTo(VIRTUAL_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Rim ridge highlight without harsh vertical dividing outlines
    ctx.strokeStyle = pal.rockHighlight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let sx = 0; sx <= VIRTUAL_WIDTH + 12; sx += 12) {
      const wx = sx + farOffset;
      const h =
        khanNumber === 0
          ? 24 + Math.round(10 * Math.sin(wx * 0.018) + 6 * Math.sin(wx * 0.047))
          : 28 + Math.round(14 * Math.sin(wx * 0.021) + 7 * Math.cos(wx * 0.052));
      if (sx === 0) ctx.moveTo(sx, GROUND_Y - h);
      else ctx.lineTo(sx, GROUND_Y - h);
    }
    ctx.stroke();
    ctx.restore();
  } else {
    // Khans III..VII: Jagged Persian Sakhreh-pardazi mountain crags
    for (let i = -1; i < ridgeSteps; i++) {
      const rx = i * ridgeSpan - (farOffset % ridgeSpan);
      const peakH = 54 + ((i * 29) % 34);
      const ry = GROUND_Y - peakH;
      const peakX = rx + 42 + ((i * 11) % 16);

      ctx.fillStyle = pal.rockPrimary;
      ctx.beginPath();
      ctx.moveTo(rx - 14, GROUND_Y);
      ctx.lineTo(rx + 18, ry + 26);
      ctx.lineTo(peakX, ry);
      ctx.lineTo(rx + ridgeSpan - 12, ry + 30);
      ctx.lineTo(rx + ridgeSpan + 16, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.rockSecondary;
      ctx.beginPath();
      ctx.moveTo(peakX, ry);
      ctx.lineTo(rx + ridgeSpan - 12, ry + 30);
      ctx.lineTo(rx + ridgeSpan + 6, GROUND_Y);
      ctx.lineTo(peakX - 4, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pal.rockHighlight;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx + 18, ry + 26);
      ctx.lineTo(peakX, ry);
      ctx.stroke();
    }
  }

  // Layer A2 (0.3x Parallax): Nocturnal woodland silhouette in Khan I & Khan V
  const world = getWorldAssets();
  if ((khanNumber === 1 || khanNumber === 5) && world.forestSilhouette) {
    const fImg = world.forestSilhouette;
    const fOffset = Math.floor(camX * 0.3) % fImg.width;
    ctx.save();
    ctx.globalAlpha = khanNumber === 1 ? 0.55 : 0.42;
    ctx.drawImage(fImg, -fOffset, GROUND_Y - fImg.height);
    ctx.drawImage(fImg, fImg.width - fOffset, GROUND_Y - fImg.height);
    ctx.restore();
  }

  // Layer B (0.42x Parallax): Biome-specific mid-distance silhouettes
  const midOffset = Math.floor(camX * 0.42);
  if (khanNumber === 1) {
    // Khan I: Nocturnal Reedbed marsh plumes & misty willow banks under cold moonlight
    for (let i = -1; i < 8; i++) {
      const rx = i * 96 - (midOffset % 96);
      const bankH = 26 + ((i * 19) % 18);
      ctx.fillStyle = 'rgba(10, 22, 34, 0.72)';
      ctx.fillRect(rx, GROUND_Y - bankH, 92, bankH);
      for (let stem = 6; stem < 88; stem += 14) {
        const sh = bankH + 14 + (((i + stem) * 13) % 16);
        ctx.fillStyle = 'rgba(12, 28, 42, 0.8)';
        ctx.fillRect(rx + stem, GROUND_Y - sh, 2, sh);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.fillRect(rx + stem - 1, GROUND_Y - sh - 4, 4, 5);
      }
    }
  } else if (khanNumber === 2) {
    // Khan II: Low wind-sculpted desert sand ridges (fade softly near Oasis meadow)
    const oasisFade = Math.max(0.14, 1 - Math.max(0, (camX - 1150) / 520));
    ctx.save();
    ctx.globalAlpha = oasisFade;
    ctx.fillStyle = '#6c3416';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let sx = 0; sx <= VIRTUAL_WIDTH + 16; sx += 16) {
      const wx = sx + midOffset;
      const h = 14 + Math.round(9 * Math.cos(wx * 0.028) + 4 * Math.sin(wx * 0.068));
      ctx.lineTo(sx, GROUND_Y - h);
    }
    ctx.lineTo(VIRTUAL_WIDTH, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (khanNumber >= 3) {
    // Khans III..VII: Blasphemous-inspired Ruined Persian Aqueducts & Pointed Iwans
    for (let i = -1; i < 7; i++) {
      const ax = i * 112 - (midOffset % 112);
      const ay = GROUND_Y - 58;
      // Ruined stone pillars & crumbling pointed Persian arch silhouette
      ctx.fillStyle = 'rgba(8, 10, 16, 0.72)';
      ctx.fillRect(ax, ay, 14, 58);
      ctx.fillRect(ax + 54, ay + 6, 14, 52);
      ctx.fillRect(ax, ay, 68, 10);
      // Pointed arch spandrels
      ctx.fillRect(ax + 14, ay + 10, 8, 8);
      ctx.fillRect(ax + 46, ay + 10, 8, 8);
      // Faint gold cornice fragment
      ctx.fillStyle = 'rgba(212, 162, 67, 0.25)';
      ctx.fillRect(ax, ay, 68, 2);
    }
  }
}

function drawKhanBotanicalLayer(
  ctx: CanvasRenderingContext2D,
  khanNumber: number,
  pal: GameEngine['level']['palette'],
  camX: number,
  t: number
): void {
  const offset = Math.floor(camX * 0.6);
  const world = getWorldAssets();

  if (khanNumber === 0) {
    // Zone 1 Zabolestan Palace Courtyard colonnade (left side) & Evening Reedbed silhouette (right side)
    if (camX < 680) {
      for (let i = 0; i < 4; i++) {
        const px = Math.round(60 + i * 140 - camX * 0.65);
        ctx.fillStyle = 'rgba(72, 45, 28, 0.55)';
        ctx.fillRect(px, GROUND_Y - 76, 16, 76);
        ctx.fillRect(px - 6, GROUND_Y - 82, 28, 8);
        ctx.fillStyle = 'rgba(212, 162, 67, 0.45)';
        ctx.fillRect(px - 6, GROUND_Y - 82, 28, 2);
      }
    }
    if (camX > 1360) {
      for (let i = 0; i < 28; i++) {
        const worldX = 1860 + i * 20;
        const rx = Math.round(worldX - camX);
        if (rx < -10 || rx > VIRTUAL_WIDTH + 10) continue;
        const sway = Math.round(Math.sin(t * 2.2 + i * 0.7) * 2);
        const h = 18 + ((i * 11) % 14);
        ctx.fillStyle = '#0f2920';
        ctx.fillRect(rx, GROUND_Y - h, 2, h);
        ctx.fillStyle = '#a87d2e';
        ctx.fillRect(rx + sway, GROUND_Y - h - 4, 3, 5);
      }
    }
  } else if (khanNumber === 1) {
    // Dark swaying reedbeds of Mazandaran (pixel reeds + animated blades)
    if (world.decorProps) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      for (let i = -1; i < 11; i++) {
        const rx = i * 56 - (offset % 56);
        const tall = i % 2 === 0;
        const sx = tall ? 320 : 288;
        const sy = tall ? 144 : 152;
        const sh = tall ? 48 : 40;
        ctx.drawImage(world.decorProps, sx, sy, 32, sh, rx, GROUND_Y - sh + 2, 32, sh);
      }
      ctx.restore();
    }
    for (let i = -1; i < 26; i++) {
      const rx = i * 22 - (offset % 22);
      const sway = Math.round(Math.sin(t * 2.5 + i * 0.7) * 2);
      const h = 16 + ((i * 13) % 12);
      ctx.fillStyle = '#0f2920';
      ctx.fillRect(rx, GROUND_Y - h, 2, h);
      ctx.fillStyle = '#a87d2e';
      ctx.fillRect(rx + sway, GROUND_Y - h - 4, 3, 5);
    }
  } else if (khanNumber === 2) {
    // Explosion of vibrant emerald grass along Oasis Spring ground (x >= 1620)
    if (camX > KHAN2_OASIS_START_X - VIRTUAL_WIDTH - 40) {
      ctx.fillStyle = 'rgba(22, 163, 74, 0.35)';
      const oasisStart = Math.max(0, Math.round(KHAN2_OASIS_START_X - camX));
      ctx.fillRect(oasisStart, GROUND_Y - 3, VIRTUAL_WIDTH - oasisStart, 4);
      for (let i = 0; i < 34; i++) {
        const wx = KHAN2_OASIS_START_X + 6 + i * 20;
        const rx = Math.round(wx - camX);
        if (rx < -8 || rx > VIRTUAL_WIDTH + 8) continue;
        const sway = Math.round(Math.sin(t * 3.0 + i * 0.6) * 2);
        const h = 7 + ((i * 7) % 8);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(rx, GROUND_Y - h, 2, h);
        ctx.fillStyle = i % 3 === 0 ? '#22d3ee' : '#4ade80';
        ctx.fillRect(rx + sway, GROUND_Y - h - 2, 2, 3);
      }
    }
  } else if (khanNumber === 7) {
    for (let i = -1; i < 18; i++) {
      const sx = i * 32 - (offset % 32);
      const sh = 14 + ((i * 19) % 18);
      ctx.fillStyle = pal.rockPrimary;
      ctx.fillRect(sx, 4, 8, sh);
      ctx.fillRect(sx + 2, 4 + sh, 4, 6);
      ctx.fillStyle = pal.rockHighlight;
      ctx.fillRect(sx + 3, 4, 2, sh + 4);
    }
  }
}

function drawStageProps(ctx: CanvasRenderingContext2D, engine: GameEngine, camX: number, t: number): void {
  const pal = engine.level.palette;

  // Rakhsh companion in Prologue, or tired/cleansed Rakhsh in Khan II Desert & Oasis
  if (engine.state !== 'title') {
    if (engine.level.khanNumber === 0) {
      if (!engine.gateMounted) {
        const gx = 556 - camX - 32;
        if (gx > -75 && gx < VIRTUAL_WIDTH) {
          drawDetailedRakhsh(ctx, gx, GROUND_Y - 30, t, false, 1);
        }
      } else if (engine.prologuePhase === 'camp' || engine.prologuePhase === 'sleep_fade') {
        const cx = 2210 - camX - 32;
        if (cx > -75 && cx < VIRTUAL_WIDTH) {
          drawDetailedRakhsh(ctx, cx, GROUND_Y - 30, t, false, -1);
        }
      }
    } else if (engine.level.khanNumber === 2) {
      if (engine.khan2Phase === 'march' || engine.khan2Phase === 'collapse') {
        const tx = Math.max(46, Math.min(545, engine.player.x - 56)) - camX - 32;
        if (tx > -75 && tx < VIRTUAL_WIDTH) {
          drawDetailedRakhsh(ctx, tx, GROUND_Y - 30, t, false, 1);
        }
      } else if (engine.khan2Phase.startsWith('oasis')) {
        const ox = KHAN2_OASIS_RAKHSH_X - camX - 32;
        if (ox > -75 && ox < VIRTUAL_WIDTH) {
          if (engine.rakhshWashed) {
            const sun = ctx.createRadialGradient(ox + 32, GROUND_Y - 18, 4, ox + 32, GROUND_Y - 18, 44);
            sun.addColorStop(0, 'rgba(253, 224, 71, 0.36)');
            sun.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sun;
            ctx.fillRect(ox - 12, GROUND_Y - 62, 88, 62);
          }
          drawDetailedRakhsh(ctx, ox, GROUND_Y - 30, t, false, -1);
          if (engine.khan2Phase === 'oasis_wash') {
            const by = Math.round(GROUND_Y - 56 + Math.sin(t * 7) * 2);
            ctx.fillStyle = 'rgba(7, 8, 13, 0.88)';
            ctx.fillRect(ox + 16, by - 9, 32, 11);
            ctx.strokeStyle = '#22d3ee';
            ctx.strokeRect(ox + 16, by - 9, 32, 11);
            ctx.fillStyle = '#a5f3fc';
            ctx.font = 'bold 8px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[J/K]', ox + 32, by - 1);
          }
        }
      }
    }
  }

  for (const prop of engine.props) {
    const px = Math.round(prop.x - camX);
    const py = Math.round(prop.y);
    if (px < -80 || px > VIRTUAL_WIDTH + 80) continue;

    if (prop.kind === 'atashkadeh_shrine') {
      // Sacred Persian Fire Altar (آتشکده — Blasphemous Prie Dieu equivalent!)
      // Warm radial torchlight pool
      const glow = ctx.createRadialGradient(px, py - 24, 4, px, py - 24, prop.used ? 24 : 46);
      glow.addColorStop(0, prop.used ? 'rgba(148, 163, 184, 0.2)' : 'rgba(234, 179, 8, 0.34)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 46, py - 70, 92, 70);

      // Stepped stone altar pedestal
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 15, py - 24, 30, 24);
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - 14, py - 8, 28, 8);
      ctx.fillRect(px - 8, py - 20, 16, 12);
      ctx.fillStyle = '#c9973e';
      ctx.fillRect(px - 12, py - 23, 24, 4);
      // Eternal Sacred Fire (shared animated pixel fire matching Khan I)
      if (!prop.used) {
        const world = getWorldAssets();
        drawUnifiedFireSprite(ctx, world, px, py - 22, t, prop.x * 0.17, false);
      }
    } else if (prop.kind === 'censer_brazier') {
      // Tall Gothic-Persian Brass Fire Brazier (shared campfire sprite animation)
      const glow = ctx.createRadialGradient(px, py - 28, 3, px, py - 28, 36);
      glow.addColorStop(0, 'rgba(220, 38, 38, 0.28)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 36, py - 64, 72, 64);

      const world = getWorldAssets();
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 5, py - 24, 10, 24);
      ctx.fillRect(px - 10, py - 28, 20, 6);
      ctx.fillStyle = '#57534e';
      ctx.fillRect(px - 3, py - 22, 6, 22);
      ctx.fillStyle = '#c9973e';
      ctx.fillRect(px - 9, py - 27, 18, 4);
      ctx.fillRect(px - 6, py - 23, 12, 2);
      drawUnifiedFireSprite(ctx, world, px, py - 26, t, prop.x * 0.13, false);
    } else if (prop.kind === 'cypress') {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 10, py - 60, 20, 48);
      ctx.fillStyle = '#29150b';
      ctx.fillRect(px - 2, py - 14, 4, 14);
      ctx.fillStyle = pal.foliage;
      ctx.fillRect(px - 9, py - 56, 18, 42);
      ctx.fillRect(px - 7, py - 68, 14, 12);
      ctx.fillRect(px - 4, py - 76, 8, 8);
      ctx.fillRect(px - 1, py - 81, 5, 5);
      ctx.fillStyle = 'rgba(4, 5, 10, 0.38)';
      ctx.fillRect(px - 9, py - 56, 9, 42);
      ctx.fillStyle = pal.cloudGold;
      ctx.fillRect(px + 3, py - 42, 2, 2);
      ctx.fillRect(px - 2, py - 62, 2, 2);
    } else if (prop.kind === 'campfire') {
      const glow = ctx.createRadialGradient(px, py - 10, 4, px, py - 10, 42);
      glow.addColorStop(0, 'rgba(234, 88, 12, 0.34)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - 42, py - 52, 84, 52);

      const world = getWorldAssets();
      drawUnifiedFireSprite(ctx, world, px, py, t, 0, true);
    } else if (prop.kind === 'oasis_spring_pool' || prop.kind === 'desert_cairn') {
      drawOasisProp(ctx, px, py, prop.kind, t);
    } else if (prop.kind === 'oasis_fountain') {
      const fountainIdx = KHAN2_FOUNTAIN_XS.findIndex((fx) => Math.abs(prop.x - fx) < 16);
      const awakened = fountainIdx >= 0 && (engine.ram.blessedFountains & (1 << fountainIdx)) !== 0;

      ctx.fillStyle = awakened ? '#155e69' : '#3a2a24';
      ctx.fillRect(px - 18, py - 8, 36, 8);
      ctx.fillRect(px - 7, py - 22, 14, 14);
      ctx.fillStyle = awakened ? '#d4a243' : '#78716c';
      ctx.fillRect(px - 18, py - 8, 36, 2);
      ctx.fillRect(px - 4, py - 28, 8, 6);
      if (awakened) {
        const glow = ctx.createRadialGradient(px, py - 20, 2, px, py - 20, 28);
        glow.addColorStop(0, 'rgba(103, 232, 249, 0.34)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(px - 28, py - 48, 56, 48);
        const jetH = 8 + Math.floor(Math.sin(t * 10) * 3);
        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(px - 3, py - 28 - jetH, 6, jetH);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px - 1, py - 30 - jetH, 2, 3);
      } else {
        ctx.fillStyle = '#57534e';
        ctx.fillRect(px - 2, py - 29, 4, 2);
      }
    } else if (prop.kind === 'grapple_lantern') {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px - 1, 0, 2, py - 12);
      ctx.fillStyle = '#d4a243';
      ctx.fillRect(px - 7, py - 10, 14, 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - 4, py - 8, 8, 6);
    } else if (prop.kind === 'pomegranate_pickup') {
      const bob = Math.round(Math.sin(t * 5 + prop.x) * 3);
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 7, py - 15 + bob, 14, 12);
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(px - 6, py - 14 + bob, 12, 10);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(px - 4, py - 13 + bob, 8, 7);
      ctx.fillStyle = '#d4a243';
      ctx.fillRect(px - 3, py - 17 + bob, 6, 3);
    } else if (prop.kind === 'millstone_chute') {
      // Carved cavern chute with a round stone mouth
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 14, py - 62, 28, 62);
      ctx.fillStyle = pal.tileFill;
      ctx.fillRect(px - 12, py - 60, 24, 60);
      ctx.fillStyle = pal.rockSecondary;
      ctx.fillRect(px - 12, py - 60, 24, 4);
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 15, py - 54, 8, 16);
      ctx.fillStyle = pal.hazard;
      ctx.fillRect(px - 13, py - 52, 4, 12);
      ctx.fillStyle = pal.rockHighlight;
      ctx.fillRect(px - 2, py - 40, 10, 2);
      ctx.fillRect(px - 2, py - 30, 10, 2);
    } else if (prop.kind === 'zabol_gate') {
      // Grand Zabolestan Sandstone Exit Portal
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 26, py - 98, 52, 98);
      ctx.fillStyle = '#5c3c28';
      ctx.fillRect(px - 24, py - 94, 12, 94);
      ctx.fillRect(px + 12, py - 94, 12, 94);
      ctx.fillRect(px - 24, py - 96, 48, 22);
      ctx.fillStyle = '#d4a243';
      ctx.fillRect(px - 24, py - 96, 48, 3);
      ctx.fillRect(px - 24, py - 76, 48, 2);
      for (let kx = -18; kx <= 14; kx += 8) {
        ctx.fillStyle = '#d4a243';
        ctx.fillRect(px + kx, py - 90, 5, 8);
      }
    } else if (prop.kind === 'brushpile') {
      const nearPlayer =
        engine.prologuePhase === 'camp' &&
        Math.abs(engine.player.x + engine.player.w / 2 - prop.x) <= 84;
      if (prop.used) {
        const glow = ctx.createRadialGradient(px, py - 10, 4, px, py - 10, 52);
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(px - 52, py - 62, 104, 62);
      }
      drawBrushpile(ctx, px, py, Boolean(prop.used), nearPlayer, t);
      if (prop.used) {
        const world = getWorldAssets();
        drawUnifiedFireSprite(ctx, world, px, py - 2, t, 0, true);
      }
    } else if (prop.kind === 'archway') {
      // Grand Gothic-Persian Pointed Iwan Portal to the Boss Arena (peaceful open arch in Zabolestan Prologue)
      const world = getWorldAssets();
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 22, py - 94, 44, 94);
      if (world.portalSheet && engine.level.khanNumber !== 0) {
        const frame = Math.floor(t * 10) % 10;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(world.portalSheet, frame * 64, 0, 64, 64, px - 22, py - 68, 44, 68);
        ctx.restore();
      } else if (engine.level.khanNumber === 0) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.fillRect(px - 11, py - 74, 22, 74);
      }
      ctx.fillStyle = pal.tileFill;
      ctx.fillRect(px - 20, py - 88, 9, 88);
      ctx.fillRect(px + 11, py - 88, 9, 88);
      ctx.fillRect(px - 20, py - 92, 40, 18);
      ctx.fillStyle = pal.tileTrim;
      ctx.fillRect(px - 20, py - 92, 40, 3);
      ctx.fillRect(px - 20, py - 76, 40, 2);
      ctx.fillStyle = pal.accent;
      for (let kx = -14; kx <= 10; kx += 6) {
        ctx.fillRect(px + kx, py - 86, 4, 6);
      }
    }
  }
}

function drawPlatforms(ctx: CanvasRenderingContext2D, engine: GameEngine, camX: number, t: number): void {
  const pal = engine.level.palette;
  const world = getWorldAssets();
  const khanNum = engine.level.khanNumber;
  const biomeY = getFloorBiomeY(khanNum);

  for (const plat of engine.platforms) {
    const px = Math.round(plat.x - camX);
    const py = Math.round(plat.y);
    if (px + plat.w < -10 || px > VIRTUAL_WIDTH + 10) continue;

    if (plat.kind === 'mirage' || plat.kind === 'glamour') {
      const solid = engine.isPlatformSolid(plat);
      const stability = plat.kind === 'mirage' ? engine.getMirageStability(plat) : 1;
      const fadingSoon = solid && plat.kind === 'mirage' && stability < 0.45;
      ctx.save();
      if (solid) {
        if (fadingSoon) {
          ctx.globalAlpha = 0.55 + Math.sin(t * 24) * 0.35;
        }
        ctx.fillStyle = '#07080d';
        ctx.fillRect(px - 1, py - 1, plat.w + 2, plat.h + 2);
        ctx.fillStyle = fadingSoon ? '#92400e' : '#155e69';
        ctx.fillRect(px, py, plat.w, plat.h);
        ctx.fillStyle = fadingSoon ? '#fbbf24' : '#25b0c4';
        ctx.fillRect(px, py + 2, plat.w, 4);
        ctx.fillStyle = '#fef08a';
        for (let x = 2; x < plat.w - 4; x += 12) {
          ctx.fillRect(px + x, py, 6, 2);
          ctx.fillRect(px + x + 2, py + 7, 2, 2);
        }
      } else {
        ctx.globalAlpha = 0.24 + Math.sin(t * 6) * 0.08;
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(px, py, plat.w, plat.h);
        ctx.setLineDash([]);
      }
      ctx.restore();
      continue;
    }

    if (plat.kind === 'reeds') {
      // Dense Mazandaran reed thicket (trampled by Rakhsh)
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 1, py - 1, plat.w + 2, plat.h + 2);
      ctx.fillStyle = '#1f3d26';
      ctx.fillRect(px, py, plat.w, plat.h);
      for (let rx = 0; rx < plat.w; rx += 5) {
        const sway = Math.round(Math.sin(t * 2.2 + rx * 0.7 + plat.x) * 1.5);
        const topY = py + ((rx * 7 + plat.x) % 11);
        ctx.fillStyle = rx % 10 === 0 ? '#4d7c3a' : '#2f5a2e';
        ctx.fillRect(px + rx + sway, topY, 3, plat.h - (topY - py));
        ctx.fillStyle = '#c9973e';
        ctx.fillRect(px + rx + sway, topY, 3, 3);
      }
      continue;
    }

    if (plat.kind === 'barricade') {
      if (khanNum === 2) {
        // Cracked Sun-Baked Sandstone Monolith — shattered by Celestial Ram [K] Charge!
        ctx.fillStyle = '#07080d';
        ctx.fillRect(px - 1, py - 1, plat.w + 2, plat.h + 2);
        ctx.fillStyle = '#5c341d';
        ctx.fillRect(px, py, plat.w, plat.h);
        ctx.fillStyle = '#854d27';
        ctx.fillRect(px + 2, py + 2, Math.max(4, plat.w - 6), plat.h - 4);
        ctx.fillStyle = '#d4a243';
        ctx.fillRect(px, py, plat.w, 3);
        // Glowing turquoise fault-line cracks signaling Ram vulnerability
        const pulse = 0.55 + Math.sin(t * 6 + plat.x) * 0.35;
        ctx.fillStyle = `rgba(103, 232, 249, ${pulse.toFixed(2)})`;
        ctx.fillRect(px + 6, py + 14, 2, 16);
        ctx.fillRect(px + 8, py + 28, 6, 2);
        ctx.fillRect(px + 12, py + 30, 2, 18);
        ctx.fillRect(px + 7, py + 48, 7, 2);
        ctx.fillRect(px + 9, py + 50, 2, 18);
        continue;
      }
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 1, py - 1, plat.w + 2, plat.h + 2);
      ctx.fillStyle = '#3b1506';
      ctx.fillRect(px, py, plat.w, plat.h);
      ctx.fillStyle = '#d4a243';
      ctx.fillRect(px, py, plat.w, 4);
      ctx.fillRect(px + 4, py + 14, plat.w - 8, 4);
      ctx.fillRect(px + 4, py + 30, plat.w - 8, 4);
      continue;
    }

    if (plat.kind === 'oneway' && (khanNum === 2 || khanNum === 4) && world.otherTiles) {
      // Weathered timber plank beam for Desert & Banquet perches
      ctx.fillStyle = '#07080d';
      ctx.fillRect(px - 1, py, plat.w + 2, 10);
      drawTiledHorizontal(ctx, world.otherTiles, 32, 192, 32, 8, px, py, plat.w, 8);
      ctx.fillStyle = pal.tileTrim;
      ctx.fillRect(px, py, plat.w, 1);
      continue;
    }

    if (plat.kind === 'oneway' && world.floorTiles) {
      // Floating dark crag-stone ledge from Floor Tiles2
      const ledgeY = biomeY + 160;
      const capW = Math.min(12, Math.floor(plat.w / 3));
      ctx.drawImage(world.floorTiles, 192, ledgeY, capW, 18, px, py, capW, 18);
      if (plat.w > capW * 2) {
        drawTiledHorizontal(ctx, world.floorTiles, 208, ledgeY, 32, 18, px + capW, py, plat.w - capW * 2, 18);
      }
      ctx.drawImage(world.floorTiles, 288 - capW, ledgeY, capW, 18, px + plat.w - capW, py, capW, 18);
      continue;
    }

    if (world.floorTiles && plat.h >= 24) {
      // Solid ground floor: textured dark rock with mossy/amber/ash top cap + subtle gold Girih accents
      const capW = Math.min(16, Math.floor(plat.w / 3));
      const topH = Math.min(32, plat.h);
      ctx.drawImage(world.floorTiles, 0, biomeY, capW, topH, px, py, capW, topH);
      if (plat.w > capW * 2) {
        drawTiledHorizontal(ctx, world.floorTiles, 32, biomeY, 32, topH, px + capW, py, plat.w - capW * 2, topH);
      }
      ctx.drawImage(world.floorTiles, 96 - capW, biomeY, capW, topH, px + plat.w - capW, py, capW, topH);
      if (plat.h > 32) {
        drawTiledHorizontal(ctx, world.floorTiles, 32, biomeY + 32, 32, Math.min(16, plat.h - 32), px, py + 32, plat.w, plat.h - 32);
      }
      // Subtle Persian gold-leaf diamond markers along deep stone foundation
      ctx.fillStyle = pal.tileTrim;
      for (let tx = 14; tx < plat.w - 14; tx += 32) {
        ctx.fillRect(px + tx, py + 24, 2, 2);
      }
      // Lush emerald grass carpet over the Miraculous Oasis meadow in Khan II (x >= 1650)
      if (khanNum === 2 && plat.y >= GROUND_Y && plat.x + plat.w >= 1650) {
        const gStartWorld = Math.max(plat.x, 1650);
        const gx = Math.round(gStartWorld - camX);
        const gw = Math.max(0, Math.round(plat.x + plat.w - gStartWorld));
        if (gw > 0) {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(gx, py, gw, 7);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(gx, py, gw, 3);
          ctx.fillStyle = '#86efac';
          for (let tx = 6; tx < gw - 6; tx += 11) {
            ctx.fillRect(gx + tx, py - 2, 2, 3);
          }
        }
      }
      continue;
    }

    // Fallback procedural Persian Girih mosaic tiles
    ctx.fillStyle = '#07080d';
    ctx.fillRect(px - 1, py - 1, plat.w + 2, plat.h + 2);
    ctx.fillStyle = pal.tileFill;
    ctx.fillRect(px, py, plat.w, plat.h);

    ctx.fillStyle = pal.tileTrim;
    ctx.fillRect(px, py, plat.w, 2);
    if (plat.h > 20) {
      ctx.fillRect(px, py + 11, plat.w, 1);
      ctx.fillStyle = pal.tilePattern;
      for (let tx = 6; tx < plat.w - 10; tx += 16) {
        ctx.fillRect(px + tx, py + 16, 8, 8);
        ctx.fillStyle = pal.tileTrim;
        ctx.fillRect(px + tx + 3, py + 19, 2, 2);
        ctx.fillStyle = pal.tilePattern;
      }
    }

    for (let tx = 4; tx < plat.w - 6; tx += 12) {
      ctx.fillStyle = pal.tilePattern;
      ctx.fillRect(px + tx, py + 4, 6, 4);
      ctx.fillStyle = pal.tileTrim;
      ctx.fillRect(px + tx + 2, py + 5, 2, 2);
    }
  }
}

function drawHazards(ctx: CanvasRenderingContext2D, engine: GameEngine, camX: number, t: number): void {
  const pal = engine.level.palette;
  const world = getWorldAssets();
  const biomeY = getFloorBiomeY(engine.level.khanNumber);

  for (const haz of engine.level.hazards) {
    const hx = Math.round(haz.x - camX);
    const hy = Math.round(haz.y);
    if (hx + haz.w < -10 || hx > VIRTUAL_WIDTH + 10) continue;

    ctx.fillStyle = pal.hazard;
    if (haz.kind === 'quicksand') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(hx, hy, haz.w, haz.h);
      ctx.fillStyle = '#d4a243';
      const shift = Math.floor(t * 16) % 12;
      for (let x = shift; x < haz.w - 4; x += 12) ctx.fillRect(hx + x, hy + 2, 6, 2);
    } else if (haz.kind === 'lava_vent' && engine.level.mechanicId === 'oasis_spring') {
      const ventState = engine.getThermalVentState(haz);
      ctx.fillStyle = '#07080d';
      ctx.fillRect(hx, hy + 4, haz.w, haz.h - 4);
      if (ventState === 'updraft') {
        // Purified Turquoise Celestial Wind Updraft Column!
        ctx.fillStyle = '#155e69';
        ctx.fillRect(hx + 2, hy + 6, Math.max(0, haz.w - 4), haz.h - 8);
        const colGrad = ctx.createLinearGradient(hx, hy - 86, hx, GROUND_Y);
        colGrad.addColorStop(0, 'rgba(103, 232, 249, 0)');
        colGrad.addColorStop(0.45, 'rgba(34, 211, 238, 0.28)');
        colGrad.addColorStop(1, 'rgba(165, 243, 252, 0.55)');
        ctx.fillStyle = colGrad;
        ctx.fillRect(hx + 1, hy - 86, haz.w - 2, 96);
        // Rising turquoise wind chevron streaks
        ctx.fillStyle = '#a5f3fc';
        for (let k = 0; k < 4; k++) {
          const rise = ((t * 95 + k * 24) % 86);
          const cy = Math.round(GROUND_Y - 8 - rise);
          const cx = hx + Math.round(haz.w / 2);
          ctx.fillRect(cx - 5, cy + 2, 3, 2);
          ctx.fillRect(cx - 2, cy, 4, 2);
          ctx.fillRect(cx + 2, cy + 2, 3, 2);
        }
      } else if (ventState === 'erupting') {
        // Scorching Solar Thermal Eruption
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(hx + 2, hy + 6, Math.max(0, haz.w - 4), haz.h - 8);
        const fGrad = ctx.createLinearGradient(hx, hy - 44, hx, GROUND_Y);
        fGrad.addColorStop(0, 'rgba(239, 68, 68, 0)');
        fGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.48)');
        fGrad.addColorStop(1, 'rgba(254, 240, 138, 0.72)');
        ctx.fillStyle = fGrad;
        ctx.fillRect(hx + 3, hy - 44, haz.w - 6, 52);
        for (let fx = 10; fx <= haz.w - 8; fx += 12) {
          drawUnifiedFireSprite(ctx, world, hx + fx, GROUND_Y + 4, t, fx * 0.27, false, pal.hazard);
        }
      } else if (ventState === 'telegraph') {
        // Pre-eruption warning rumble
        const blink = Math.sin(t * 26) > 0;
        ctx.fillStyle = blink ? '#fbbf24' : '#b45309';
        ctx.fillRect(hx + 2, hy + 6, Math.max(0, haz.w - 4), haz.h - 8);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
        ctx.fillRect(hx + 5, hy - 8, haz.w - 10, 12);
      } else {
        // Dormant desert fissure (safe to cross!)
        ctx.fillStyle = '#451a03';
        ctx.fillRect(hx + 2, hy + 6, Math.max(0, haz.w - 4), haz.h - 8);
        ctx.fillStyle = 'rgba(217, 119, 6, 0.45)';
        ctx.fillRect(hx + 6, hy + 7, Math.max(4, haz.w - 12), 2);
      }
    } else if (haz.kind === 'lava_vent' || haz.kind === 'hex_brazier') {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(hx, hy + 4, haz.w, haz.h - 4);
      ctx.fillStyle = pal.hazard;
      ctx.fillRect(hx + 2, hy + 6, Math.max(0, haz.w - 4), haz.h - 8);
      for (let fx = 12; fx <= haz.w - 10; fx += 18) {
        drawUnifiedFireSprite(ctx, world, hx + fx, GROUND_Y + 4, t, fx * 0.27, false, pal.hazard);
      }
    } else if ((haz.kind === 'dark_spikes' || haz.kind === 'thorns') && world.floorTiles) {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(hx, hy + 6, haz.w, haz.h - 6);
      ctx.save();
      ctx.translate(hx, hy + 16);
      ctx.scale(1, -1);
      drawTiledHorizontal(ctx, world.floorTiles, 224, biomeY + 112, 32, 16, 0, 0, haz.w, 16);
      ctx.restore();
      if (haz.kind === 'thorns') {
        // Subtle arterial-crimson thorn tips for Khan I marsh brambles
        ctx.fillStyle = 'rgba(153, 27, 27, 0.72)';
        for (let sx = 4; sx < haz.w - 4; sx += 9) {
          ctx.fillRect(hx + sx, hy + 2, 2, 4);
        }
      }
    } else {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(hx, hy + 6, haz.w, haz.h - 6);
      for (let x = 2; x < haz.w - 4; x += 8) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(hx + x, hy, 4, 8);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(hx + x + 1, hy, 2, 3);
      }
    }
  }
}

function drawProjectiles(ctx: CanvasRenderingContext2D, engine: GameEngine, camX: number, t: number): void {
  for (const proj of engine.projectiles) {
    if (!proj.active) continue;
    drawDetailedProjectile(ctx, proj, camX, t);
  }
}

function drawGroundContactShadows(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 12, 0.42)';
  const drawShadow = (wx: number, wy: number, w: number, h: number) => {
    const sx = Math.round(wx + w / 2 - camX);
    if (sx < -40 || sx > VIRTUAL_WIDTH + 40) return;
    const dist = Math.max(0, GROUND_Y - (wy + h));
    if (dist > 95) return;
    const scale = Math.max(0.35, 1 - dist / 110);
    const rx = Math.round(w * 0.52 * scale);
    const ry = Math.max(2, Math.round(3 * scale));
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y - 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  drawShadow(engine.player.x, engine.player.y, engine.player.w, engine.player.h);
  for (const e of engine.enemies) {
    if (e.state === 'ko') continue;
    drawShadow(e.x, e.y, e.w, e.h);
  }
  if (!engine.level.noBoss && engine.boss.state !== 'ko' && !engine.boss.stalkPhase) {
    drawShadow(engine.boss.x, engine.boss.y, engine.boss.w, engine.boss.h);
  }
  ctx.restore();
}

function drawAfterimages(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number
): void {
  ctx.save();
  for (const g of engine.afterimages) {
    if (!g.active) continue;
    const sx = Math.round(g.x - camX);
    if (sx < -40 || sx > VIRTUAL_WIDTH + 40) continue;
    const alpha = Math.max(0, (1 - g.life / g.maxLife) * 0.42);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g.color;
    // Crisp stylized hero silhouette trail
    ctx.fillRect(sx + 3, Math.round(g.y + 4), Math.max(6, g.w - 6), Math.max(8, g.h - 6));
    ctx.fillRect(sx + (g.facing === 1 ? -4 : g.w - 2), Math.round(g.y + 8), 6, Math.max(6, g.h - 14));
  }
  ctx.restore();
}

function drawFloatingNumbers(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number
): void {
  ctx.save();
  ctx.textAlign = 'center';
  for (const fn of engine.floatingNumbers) {
    if (!fn.active) continue;
    const sx = Math.round(fn.x - camX);
    if (sx < -20 || sx > VIRTUAL_WIDTH + 20) continue;
    const sy = Math.round(fn.y);
    const prog = fn.life / fn.maxLife;
    const alpha = prog < 0.7 ? 1 : Math.max(0, (1 - prog) / 0.3);
    const pop = prog < 0.14 ? 0.75 + (prog / 0.14) * 0.45 : 1;
    const fontSize = Math.round(9 * fn.scale * pop);
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = fn.stroke;
    ctx.strokeText(fn.text, sx, sy);
    ctx.fillStyle = fn.color;
    ctx.fillText(fn.text, sx, sy);
  }
  ctx.restore();
}

function drawFloatingBarks(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number,
  lang: 'fa' | 'en'
): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = lang === 'fa' ? 'bold 9px Vazirmatn, sans-serif' : 'bold 7px monospace';

  for (const bark of engine.floatingBarks) {
    const sx = Math.round(bark.x - camX);
    const sy = Math.round(bark.y);
    if (sx < 20 || sx > VIRTUAL_WIDTH - 20) continue;

    const alpha = Math.max(0, 1 - bark.life / bark.maxLife);
    ctx.globalAlpha = Math.min(1, alpha * 1.6);
    const label = lang === 'fa' ? bark.persianText : bark.text;
    const w = Math.min(170, Math.max(48, label.length * (lang === 'fa' ? 5.2 : 4.5) + 10));

    ctx.fillStyle = 'rgba(7, 8, 13, 0.85)';
    ctx.fillRect(sx - w / 2, sy - 11, w, 14);
    ctx.strokeStyle = bark.isRostam ? '#d4a243' : '#991b1b';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - w / 2, sy - 11, w, 14);

    ctx.fillStyle = bark.isRostam ? '#fef3c7' : '#fca5a5';
    ctx.fillText(label, sx, sy - 1);
  }
  ctx.restore();
}

function drawPerKhanAtmosphere(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number,
  t: number
): void {
  const khan = engine.level.khanNumber;
  ctx.save();

  if (khan === 0) {
    // Prologue (Zabolestan): Warm golden morning sun-shafts & floating pollen motes
    ctx.fillStyle = 'rgba(253, 224, 71, 0.045)';
    for (let i = 0; i < 3; i++) {
      const baseX = ((i * 190 - camX * 0.25) % (VIRTUAL_WIDTH + 140) + VIRTUAL_WIDTH + 140) % (VIRTUAL_WIDTH + 140) - 70;
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      ctx.lineTo(baseX + 44, 0);
      ctx.lineTo(baseX - 24, GROUND_Y);
      ctx.lineTo(baseX - 66, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const mx = ((i * 53 + t * (8 + (i % 3) * 3) - camX * 0.6) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
      const my = 46 + ((i * 29 + Math.sin(t * 1.6 + i) * 10) % (GROUND_Y - 62));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.42)' : 'rgba(251, 191, 36, 0.30)';
      ctx.fillRect(Math.round(mx), Math.round(my), 1, 1);
    }
  } else if (khan === 1) {
    // Khan I (Lion's Reedbed): Silvery diagonal moonlight shafts & nocturnal fireflies
    ctx.fillStyle = 'rgba(186, 230, 253, 0.045)';
    for (let i = 0; i < 3; i++) {
      const bx = ((i * 175 + 60 - camX * 0.2) % (VIRTUAL_WIDTH + 120) + VIRTUAL_WIDTH + 120) % (VIRTUAL_WIDTH + 120) - 60;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 36, 0);
      ctx.lineTo(bx - 38, GROUND_Y);
      ctx.lineTo(bx - 74, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const pulse = 0.25 + 0.65 * Math.max(0, Math.sin(t * 2.8 + i * 1.7));
      const fx = ((i * 47 + Math.sin(t * 0.9 + i) * 18 - camX * 0.75) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
      const fy = GROUND_Y - 14 - ((i * 23) % 92) + Math.cos(t * 1.4 + i) * 6;
      ctx.fillStyle = `rgba(253, 224, 71, ${(pulse * 0.7).toFixed(2)})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
      ctx.fillStyle = `rgba(254, 249, 195, ${pulse.toFixed(2)})`;
      ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1);
    }
  } else if (khan === 2) {
    // Khan II (Desert / Oasis): Blowing sand streaks or refreshing turquoise oasis mist
    const atOasis = engine.khan2Phase.startsWith('oasis');
    if (atOasis) {
      for (let i = 0; i < 14; i++) {
        const ox = ((i * 41 + Math.sin(t * 1.2 + i) * 14 - camX * 0.65) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
        const oy = GROUND_Y - 8 - ((t * 10 + i * 19) % 110);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(103, 232, 249, 0.45)' : 'rgba(167, 243, 208, 0.35)';
        ctx.fillRect(Math.round(ox), Math.round(oy), 2, 1);
      }
    } else {
      ctx.fillStyle = 'rgba(253, 224, 150, 0.16)';
      for (let i = 0; i < 12; i++) {
        const sx = VIRTUAL_WIDTH - (((t * (95 + (i % 4) * 28) + i * 71) % (VIRTUAL_WIDTH + 60)));
        const sy = 56 + ((i * 31) % (GROUND_Y - 70));
        ctx.fillRect(Math.round(sx), Math.round(sy), 14 + (i % 3) * 8, 1);
      }
    }
  } else if (khan === 3) {
    // Khan III (Fire-Dragon Gorge): Furnace underglow + rising volcanic ember sparks
    const furnace = ctx.createLinearGradient(0, GROUND_Y - 52, 0, GROUND_Y);
    furnace.addColorStop(0, 'rgba(234, 88, 12, 0)');
    furnace.addColorStop(1, 'rgba(220, 38, 38, 0.14)');
    ctx.fillStyle = furnace;
    ctx.fillRect(0, GROUND_Y - 52, VIRTUAL_WIDTH, 52);
    for (let i = 0; i < 18; i++) {
      const ex = ((i * 37 + Math.sin(t * 2.1 + i) * 12 - camX * 0.85) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
      const ey = GROUND_Y - ((t * (22 + (i % 4) * 9) + i * 29) % 145);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.72)' : 'rgba(249, 115, 22, 0.58)';
      ctx.fillRect(Math.round(ex), Math.round(ey), i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
  } else if (khan === 4) {
    // Khan IV (Sorceress Pavilion): Floating turquoise & violet arcane motes
    for (let i = 0; i < 16; i++) {
      const mx = ((i * 43 + Math.sin(t * 1.4 + i * 1.3) * 16 - camX * 0.7) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
      const my = GROUND_Y - 12 - ((t * 11 + i * 27) % 140);
      const pulse = 0.35 + 0.55 * Math.abs(Math.sin(t * 2.2 + i));
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(192, 132, 252, ${(pulse * 0.55).toFixed(2)})`
          : `rgba(45, 212, 191, ${(pulse * 0.55).toFixed(2)})`;
      ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
    }
  } else if (khan === 5 || khan === 6) {
    // Khans V & VI (Sunless March / Mount Espruz): Slanted storm wind & falling ash streaks
    ctx.fillStyle = khan === 5 ? 'rgba(148, 163, 184, 0.14)' : 'rgba(248, 113, 113, 0.13)';
    for (let i = 0; i < 14; i++) {
      const wx = VIRTUAL_WIDTH - (((t * (115 + (i % 3) * 32) + i * 59) % (VIRTUAL_WIDTH + 60)));
      const wy = ((t * 36 + i * 33) % (GROUND_Y - 10));
      ctx.fillRect(Math.round(wx), Math.round(wy), 12, 1);
      ctx.fillRect(Math.round(wx - 4), Math.round(wy + 1), 8, 1);
    }
  } else if (khan === 7) {
    // Khan VII (Abyss of Div-e Sepid): Warm golden lantern halo around Rostam & drifting cold cavern dust
    const px = Math.round(engine.player.x + engine.player.w / 2 - camX);
    const py = Math.round(engine.player.y + engine.player.h * 0.45);
    const flick = Math.sin(t * 11) * 3 + Math.cos(t * 7) * 2;
    const lantern = ctx.createRadialGradient(px, py, 6, px, py, 74 + flick);
    lantern.addColorStop(0, 'rgba(253, 224, 71, 0.17)');
    lantern.addColorStop(0.55, 'rgba(217, 119, 6, 0.06)');
    lantern.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lantern;
    ctx.fillRect(px - 80, py - 80, 160, 160);
    for (let i = 0; i < 12; i++) {
      const dx = ((i * 51 + Math.sin(t * 0.8 + i) * 14 - camX * 0.8) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
      const dy = 38 + ((t * 6 + i * 29) % (GROUND_Y - 48));
      ctx.fillStyle = 'rgba(226, 232, 240, 0.26)';
      ctx.fillRect(Math.round(dx), Math.round(dy), 1, 1);
    }
  }

  ctx.restore();
}

function drawForegroundParallax(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number,
  t: number
): void {
  // Subtle lower-edge foreground silhouette scrolling at 1.28x camera speed for 2.5D depth
  const khan = engine.level.khanNumber;
  const fgScroll = camX * 1.28;
  ctx.save();
  ctx.fillStyle = khan === 2 ? 'rgba(26, 15, 8, 0.55)' : 'rgba(5, 7, 13, 0.68)';

  const stride = 76;
  const firstIdx = Math.floor((fgScroll - 40) / stride);
  const lastIdx = firstIdx + Math.ceil((VIRTUAL_WIDTH + 90) / stride);
  for (let i = firstIdx; i <= lastIdx; i++) {
    const sx = Math.round(i * stride - fgScroll);
    const seed = Math.abs(i * 17 + khan * 31) % 5;
    if (khan === 0 || khan === 1 || khan === 4) {
      // Swaying foreground reed / grass silhouettes along very bottom margin
      const sway = Math.round(Math.sin(t * 2.2 + i * 0.9) * 2);
      const h = 10 + seed * 3;
      ctx.fillRect(sx + sway, VIRTUAL_HEIGHT - h, 2, h);
      ctx.fillRect(sx + 5 + sway, VIRTUAL_HEIGHT - Math.max(7, h - 3), 2, Math.max(7, h - 3));
      ctx.fillRect(sx + 10, VIRTUAL_HEIGHT - 6, 3, 6);
    } else {
      // Low carved stone / jagged rock silhouettes along bottom margin
      const rw = 16 + seed * 5;
      const rh = 7 + (seed % 3) * 3;
      ctx.fillRect(sx, VIRTUAL_HEIGHT - rh, rw, rh);
      ctx.fillRect(sx + 3, VIRTUAL_HEIGHT - rh - 2, Math.max(6, rw - 7), 2);
    }
  }
  ctx.restore();
}

function drawAtmosphericVignette(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number
): void {
  if (engine.state !== 'title' && engine.level.khanNumber === 7 && engine.player.mythicActiveTimer <= 0) {
    const px = Math.round(engine.player.x + engine.player.w / 2 - camX);
    const py = Math.round(engine.player.y + engine.player.h / 2);
    const grad = ctx.createRadialGradient(px, py, 38, px, py, 168);
    grad.addColorStop(0, 'rgba(7, 8, 13, 0)');
    grad.addColorStop(0.65, 'rgba(7, 8, 13, 0.38)');
    grad.addColorStop(1, 'rgba(5, 6, 11, 0.80)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else {
    // Scorching Desert Exposure Haze when Rostam leaves the Ram's Sanctuary Dome in Khan II
    if (
      engine.state !== 'title' &&
      engine.level.mechanicId === 'oasis_spring' &&
      !engine.isPlayerInRamSanctuary() &&
      engine.player.desertHeat > 20
    ) {
      const heatAlpha = Math.min(0.45, (engine.player.desertHeat / 100) * 0.42);
      const heatVig = ctx.createRadialGradient(
        VIRTUAL_WIDTH * 0.5,
        VIRTUAL_HEIGHT * 0.5,
        110,
        VIRTUAL_WIDTH * 0.5,
        VIRTUAL_HEIGHT * 0.5,
        280
      );
      heatVig.addColorStop(0, 'rgba(234, 88, 12, 0)');
      heatVig.addColorStop(1, `rgba(220, 58, 18, ${heatAlpha.toFixed(2)})`);
      ctx.fillStyle = heatVig;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // Subtle dark gothic perimeter chiaroscuro vignette across all scenes
    const vig = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.55,
      VIRTUAL_HEIGHT * 0.55,
      130,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      310
    );
    vig.addColorStop(0, 'rgba(7, 8, 13, 0)');
    vig.addColorStop(1, 'rgba(4, 5, 10, 0.50)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  // Low-HP crimson heartbeat perimeter pulse when Rostam / Rakhsh is critically wounded
  if (engine.state === 'playing' && engine.player.hp > 0 && engine.player.hp <= Math.max(1, Math.floor(engine.player.maxHp * 0.25))) {
    const beat = 0.5 + 0.5 * Math.sin(engine.worldTime * 6.5);
    const pulseAlpha = 0.14 + beat * 0.18;
    const lowHpGrad = ctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      115,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      270
    );
    lowHpGrad.addColorStop(0, 'rgba(185, 28, 28, 0)');
    lowHpGrad.addColorStop(1, `rgba(185, 28, 28, ${pulseAlpha.toFixed(2)})`);
    ctx.fillStyle = lowHpGrad;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
}

function drawTitleMiniatureScene(ctx: CanvasRenderingContext2D, t: number): void {
  // Dramatic dark-fantasy campfire vigil on the right half (leaving clean negative space on the left!)
  const glow = ctx.createRadialGradient(342, GROUND_Y - 16, 8, 342, GROUND_Y - 16, 76);
  glow.addColorStop(0, 'rgba(217, 119, 6, 0.38)');
  glow.addColorStop(1, 'rgba(7, 8, 13, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(266, GROUND_Y - 92, 152, 92);

  // Lore-Accurate Dark Epic Rakhsh standing vigil on the right
  drawDetailedRakhsh(ctx, 374, GROUND_Y - 30, t, false, -1);

  // Flickering fire beside Rostam & Rakhsh (shared campfire sprite animation)
  const world = getWorldAssets();
  drawUnifiedFireSprite(ctx, world, 342, GROUND_Y, t, 0, true, '#991b1b');

  // Rostam standing solemn in his tattered crimson war-cloak
  const dummyPlayer: PlayerEntity = {
    x: 296,
    y: GROUND_Y - 36,
    vx: 0,
    vy: 0,
    w: 22,
    h: 36,
    facing: 1,
    grounded: true,
    airJumpsLeft: 0,
    maxAirJumps: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    attackBufferTimer: 0,
    hp: 5,
    maxHp: 5,
    flasks: 2,
    maxFlasks: 2,
    spirit: 100,
    maxSpirit: 100,
    desertHeat: 0,
    invulnTimer: 0,
    hitFlashTimer: 0,
    scaleX: 1,
    scaleY: 1 + Math.sin(t * 2.5) * 0.015,
    walkDist: 0,
    attackPhase: 'none',
    attackTimer: 0,
    attackCombo: 0,
    mythicActiveTimer: 0,
    mythicCastTimer: 0,
    mythicCooldown: 0,
    furyTimer: 0,
    lassoTarget: null,
  };
  drawDetailedRostam(ctx, dummyPlayer, 0, t, 'rakhsh_charge');
}

function drawManuscriptBorder(
  ctx: CanvasRenderingContext2D,
  pal: GameEngine['level']['palette']
): void {
  ctx.strokeStyle = pal.tileTrim;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(3, 3, VIRTUAL_WIDTH - 6, VIRTUAL_HEIGHT - 6);

  ctx.fillStyle = pal.tileTrim;
  const corners = [
    [4, 4],
    [VIRTUAL_WIDTH - 10, 4],
    [4, VIRTUAL_HEIGHT - 10],
    [VIRTUAL_WIDTH - 10, VIRTUAL_HEIGHT - 10],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx, cy, 6, 2);
    ctx.fillRect(cx, cy, 2, 6);
  }
}

function drawBossPhaseAura(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number,
  t: number
): void {
  const b = engine.boss;
  if (b.state === 'ko' || b.stalkPhase || b.phase !== 2) return;
  const cx = Math.round(b.x + b.w / 2 - camX);
  const cy = Math.round(b.y + b.h * 0.54);
  if (cx < -90 || cx > VIRTUAL_WIDTH + 90) return;

  const pulse = 0.72 + Math.sin(t * 7.5) * 0.28;
  const shiftBoost = Math.min(1, (b.phaseShiftTimer ?? 0) * 1.4);
  const radius = Math.max(b.w, b.h) * (0.72 + shiftBoost * 0.35);

  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
  grad.addColorStop(0, `rgba(239, 68, 68, ${(0.24 * pulse + shiftBoost * 0.24).toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(212, 162, 67, ${(0.12 * pulse + shiftBoost * 0.14).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();

  // Rising crimson-gold ember wisps around an enraged Phase-2 boss
  for (let i = 0; i < 4; i++) {
    const phase = (t * 1.8 + i * 0.25) % 1;
    const wx = cx + Math.round(Math.sin(t * 5 + i * 2.1) * (b.w * 0.42));
    const wy = Math.round(b.y + b.h - phase * (b.h * 1.08));
    ctx.fillStyle = i % 2 === 0
      ? `rgba(248, 113, 113, ${((1 - phase) * 0.65).toFixed(2)})`
      : `rgba(250, 204, 21, ${((1 - phase) * 0.55).toFixed(2)})`;
    ctx.fillRect(wx, wy, 2, 3);
  }
  ctx.restore();
}

function drawBossTelegraph(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number,
  t: number
): void {
  const b = engine.boss;
  if (b.state !== 'windup' || b.stalkPhase) return;

  const maxT = Math.max(0.2, b.windupMaxTimer ?? 0.48);
  const progress = Math.max(0, Math.min(1, 1 - b.stateTimer / maxT));
  const imminent = progress > 0.74;
  const cx = Math.round(b.x + b.w / 2 - camX);
  const pat = b.attackPattern;

  ctx.save();

  // 1. Ground danger-zone indicator (reads cleanly on mobile screens so players can time dodges)
  if (pat === 2) {
    // Targeted slam / veil strike / arcane impact zone centered on b.targetX
    const tx = Math.round(b.targetX - camX);
    if (tx > -80 && tx < VIRTUAL_WIDTH + 80) {
      const halfW = 42;
      const fillW = Math.round(halfW * 2 * progress);
      ctx.fillStyle = imminent ? 'rgba(244, 63, 94, 0.34)' : 'rgba(220, 38, 38, 0.18)';
      ctx.fillRect(tx - halfW, GROUND_Y - 5, halfW * 2, 5);
      ctx.fillStyle = imminent ? 'rgba(254, 240, 138, 0.78)' : 'rgba(244, 63, 94, 0.52)';
      ctx.fillRect(tx - Math.round(fillW / 2), GROUND_Y - 3, fillW, 3);
      ctx.strokeStyle = imminent ? '#fef08a' : '#f43f5e';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - halfW + 0.5, GROUND_Y - 5.5, halfW * 2 - 1, 5);
    }
  } else {
    // Directional lunge / cleave lane extending in boss facing direction
    const laneLen = pat === 0 ? 132 : 104;
    const rawStartX = b.facing > 0 ? Math.round(b.x + b.w - 6 - camX) : Math.round(b.x + 6 - camX - laneLen);
    const clampedLeft = Math.max(4, rawStartX);
    const clampedRight = Math.min(VIRTUAL_WIDTH - 4, rawStartX + laneLen);
    const clampedLen = Math.max(0, clampedRight - clampedLeft);
    const startX = rawStartX;
    const fillLen = Math.round(clampedLen * progress);
    const fillX = b.facing > 0 ? clampedLeft : clampedRight - fillLen;

    if (clampedLen > 4) {
      ctx.fillStyle = imminent ? 'rgba(244, 63, 94, 0.28)' : 'rgba(220, 38, 38, 0.15)';
      ctx.fillRect(clampedLeft, GROUND_Y - 5, clampedLen, 5);
      ctx.fillStyle = imminent ? 'rgba(253, 224, 71, 0.72)' : 'rgba(244, 63, 94, 0.48)';
      ctx.fillRect(fillX, GROUND_Y - 3, fillLen, 3);
    }

    // Subtle directional chevrons along the danger lane
    ctx.fillStyle = imminent ? '#fef08a' : 'rgba(253, 164, 175, 0.85)';
    for (let step = 18; step < laneLen - 12; step += 28) {
      const chX = b.facing > 0 ? startX + step : startX + laneLen - step;
      if (chX < 6 || chX > VIRTUAL_WIDTH - 8) continue;
      ctx.fillRect(chX, GROUND_Y - 4, 2, 1);
      ctx.fillRect(chX + b.facing * 2, GROUND_Y - 3, 2, 1);
      ctx.fillRect(chX, GROUND_Y - 2, 2, 1);
    }
  }

  // 2. Crisp Pre-Attack Danger Glint ('!') above boss head/shoulder
  const offsetAbove = engine.level.playableHero === 'rakhsh' ? 28 : 15;
  const gx = cx;
  const gy = Math.round(b.y - offsetAbove - progress * 3);
  if (gx > -24 && gx < VIRTUAL_WIDTH + 24) {
    const ray = Math.round(6 + progress * 9 + (imminent ? Math.sin(t * 40) * 2 : 0));
    const glintColor = imminent ? '#fef08a' : '#f43f5e';

    // 4-pointed star flare behind badge
    ctx.fillStyle = imminent ? 'rgba(254, 240, 138, 0.92)' : 'rgba(244, 63, 94, 0.78)';
    ctx.fillRect(gx - ray, gy, ray * 2 + 1, 1);
    ctx.fillRect(gx, gy - Math.round(ray * 0.75), 1, Math.round(ray * 1.5) + 1);

    // Obsidian diamond frame with crimson/gold rim & crisp '!'
    ctx.translate(gx, gy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(12, 8, 12, 0.9)';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.strokeStyle = glintColor;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-5, -5, 10, 10);
    ctx.rotate(-Math.PI / 4);

    ctx.fillStyle = imminent ? '#fef08a' : '#fda4af';
    ctx.fillRect(-1, -4, 2, 5);
    ctx.fillRect(-1, 2, 2, 2);
  }

  ctx.restore();
}

function drawBossCinematicEffects(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  camX: number,
  t: number
): void {
  // 1. Phase-2 Awakening Shockwave Ring + Fury Pillar
  if (engine.bossPhaseWaveTimer > 0) {
    const p = 1 - Math.max(0, Math.min(1, engine.bossPhaseWaveTimer / 0.75));
    const sx = Math.round(engine.bossPhaseWaveX - camX);
    const sy = Math.round(engine.bossPhaseWaveY);
    const alpha = (1 - p) * 0.85;

    ctx.save();
    // Brief vertical crimson-gold fury pillar
    const pillarW = Math.round((1 - p) * 44);
    if (pillarW > 2) {
      const colGrad = ctx.createLinearGradient(sx, 0, sx, GROUND_Y);
      colGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      colGrad.addColorStop(0.5, `rgba(239, 68, 68, ${(alpha * 0.38).toFixed(3)})`);
      colGrad.addColorStop(1, `rgba(250, 204, 21, ${(alpha * 0.45).toFixed(3)})`);
      ctx.fillStyle = colGrad;
      ctx.fillRect(sx - Math.round(pillarW / 2), 0, pillarW, GROUND_Y);
    }

    // Expanding crimson outer shockwave + gold inner shockwave
    const outerR = 14 + p * 128;
    const innerR = 8 + p * 92;
    ctx.strokeStyle = `rgba(244, 63, 94, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1, (1 - p) * 3.5);
    ctx.beginPath();
    ctx.arc(sx, sy, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(250, 204, 21, ${(alpha * 0.85).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, (1 - p) * 2);
    ctx.beginPath();
    ctx.arc(sx, sy, innerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Dramatic Boss KO Golden Climax Flash & Sunburst
  if (engine.bossKoFlashTimer > 0) {
    const p = 1 - Math.max(0, Math.min(1, engine.bossKoFlashTimer / 0.78));
    const fade = Math.pow(1 - p, 1.35);
    const kx = Math.round(engine.bossKoX - camX);
    const ky = Math.round(engine.bossKoY);

    ctx.save();

    // Brief warm golden-ivory impact flash wash (first ~35% of KO burst)
    if (p < 0.45) {
      const wash = (1 - p / 0.45) * 0.34;
      ctx.fillStyle = `rgba(254, 243, 199, ${wash.toFixed(3)})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }

    // Rotating golden sun-burst rays radiating from the fallen boss
    ctx.save();
    ctx.translate(kx, ky);
    const rayCount = 8;
    const rayLen = 42 + p * 145;
    for (let i = 0; i < rayCount; i++) {
      const angle = (i / rayCount) * Math.PI * 2 + t * 0.55;
      ctx.save();
      ctx.rotate(angle);
      const rGrad = ctx.createLinearGradient(0, 0, rayLen, 0);
      rGrad.addColorStop(0, `rgba(254, 240, 138, ${(fade * 0.65).toFixed(3)})`);
      rGrad.addColorStop(0.55, `rgba(212, 162, 67, ${(fade * 0.32).toFixed(3)})`);
      rGrad.addColorStop(1, 'rgba(212, 162, 67, 0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(0, -1.5);
      ctx.lineTo(rayLen, -7);
      ctx.lineTo(rayLen, 7);
      ctx.lineTo(0, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Expanding Persian-gold victory shockwave halo
    ctx.strokeStyle = `rgba(253, 224, 71, ${(fade * 0.9).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, fade * 4);
    ctx.beginPath();
    ctx.arc(kx, ky, 16 + p * 165, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

