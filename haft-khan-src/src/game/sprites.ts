import {
  BossEntity,
  EnemyEntity,
  OnagerEntity,
  PlatformDef,
  PlayerEntity,
  ProjectileEntity,
  PrologueNpcEntity,
  RamGuardianEntity,
} from './types';
import { GROUND_Y } from './levels';
import {
  getShirEJiyanAtlas,
  LION_ANCHOR_X,
  LION_CELL_H,
  LION_CELL_W,
  LION_GROUND_Y,
  selectLionAnimFrame,
} from './lionAtlas';
import {
  getSpriteAtlas,
  OASIS_PROP_ANCHOR_X,
  OASIS_PROP_CELL_H,
  OASIS_PROP_CELL_W,
  OASIS_PROP_GROUND_Y,
  ONAGER_ANCHOR_X,
  ONAGER_CELL_H,
  ONAGER_CELL_W,
  ONAGER_GROUND_Y,
  PROJ_CELL_SIZE,
  RAKHSH_ANCHOR_X,
  RAKHSH_CELL_H,
  RAKHSH_CELL_W,
  RAKHSH_GROUND_Y,
  RAM_ANCHOR_X,
  RAM_CELL_H,
  RAM_CELL_W,
  RAM_GROUND_Y,
  ROSTAM_ANCHOR_X,
  ROSTAM_CELL_H,
  ROSTAM_CELL_W,
  ROSTAM_GROUND_Y,
  ROSTAM_MOUNTED_ANCHOR_X,
  ROSTAM_MOUNTED_CELL_H,
  ROSTAM_MOUNTED_CELL_W,
  ROSTAM_MOUNTED_GROUND_Y,
  ROSTAM_SLEEP_ANCHOR_X,
  ROSTAM_SLEEP_CELL_H,
  ROSTAM_SLEEP_CELL_W,
  ROSTAM_SLEEP_GROUND_Y,
  ROSTAM_THIRST_ANCHOR_X,
  ROSTAM_THIRST_CELL_H,
  ROSTAM_THIRST_CELL_W,
  ROSTAM_THIRST_GROUND_Y,
  RostamSleepPose,
  RostamThirstPose,
  selectMountedRostamAnimFrame,
  selectOnagerCol,
  selectProjectileAtlasCell,
  selectRakhshAnimFrame,
  selectRamAnimFrame,
  selectRostamAnimFrame,
  selectRostamSleepCol,
  selectRostamThirstFrame,
  selectZabolNpcCol,
  ZABOL_NPC_ANCHOR_X,
  ZABOL_NPC_CELL_H,
  ZABOL_NPC_CELL_W,
  ZABOL_NPC_GROUND_Y,
} from './spriteAtlases';
import {
  BLOOD_MONSTER_ANCHOR_X,
  BLOOD_MONSTER_CELL_H,
  BLOOD_MONSTER_CELL_W,
  BLOOD_MONSTER_GROUND_Y,
  getBloodMonsterAssets,
  selectBloodMonsterFrame,
} from './assets';

/**
 * Crisp 1px pixel-grid drawer with Blasphemous-style dark ink outline support
 */
export function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  colorMap: Record<string, string>,
  offsetX: number,
  offsetY: number,
  flashWhite: boolean = false
): void {
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row];
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '.' || ch === ' ') continue;
      const color = flashWhite ? '#fff7ed' : colorMap[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(offsetX + col, offsetY + row, 1, 1);
    }
  }
}

/**
 * BLASPHEMOUS × SHAHNAMEH DARK EPIC RAKHSH (رخشِ درفش):
 * Larger, heavily outlined warhorse with rose-bay & saffron-gold dappled coat (ابرَش),
 * dark gothic chiaroscuro shading, dagger-pointed ears, iron & turquoise Bargostovan armor,
 * tattered gold-fringed caparison, glowing amber eye, and steel hooves.
 */
const RAKHSH_BODY_GRID = [
  '............................O.O........',
  '...........................ODGDO.......',
  '..........................OGGGDRRO.....',
  '.........................OGGGDRRREO....',
  '........................OGGGRDRRRVBO...',
  '.......................OGGGRRRRRRRO....',
  '......................OGGGRRSPPRRG.....',
  '.....................OGGGRDRRRRRRO.....',
  '...OOOO.............OGGGRRSPPRRRRO.....',
  '..OGGGGO...OOOOTTTTTTTTTTRRRRRRRRO.....',
  '.OGGOGGGO.OTTTTGCCCCCCCCCTRRRSPPRRO....',
  'OGGO..OGG.OTTTTGCCCCCCCCCCTRRRRRRRO....',
  'O.O....OO.OTTTTGGGGGGGGGGGTDRRSPPRRO...',
  '.........OOTTTTTTTTTTTTTTTTRRRRRRRRO...',
  '........ORRRDRRRSPRRRRRRRRDRRSPRRRRO...',
  '.......ORRRRRRSPRRRRRRRRRRRRSPRRRRRO...',
  '.......ORDRRSPRRRRRRRRRRRDDRRRRRRROG...',
  '........ORRRRRRRRRRRRRRRRRRRRRRRRO.M...',
  '.........ORRRROOOOOOOOOOOORRRRRRO..M...',
];

const RAKHSH_COLORS: Record<string, string> = {
  O: '#07080d', // Deep Blasphemous ink outline
  R: '#a83823', // Deep rose-bay chestnut base
  D: '#6e2115', // Chiaroscuro muscle shadow
  S: '#d98a2b', // Tarnished saffron-gold dapple (خال زعفرانی)
  P: '#b91c1c', // Arterial rose-petal dapple (برگ گل سرخ)
  G: '#e5b54c', // Braided tarnished-gold mane, trim & tail
  E: '#fef08a', // Fierce glowing golden warhorse eye
  V: '#f5d0a9', // Muzzle highlight
  B: '#d4a243', // Iron-and-gold Persian war bridle (لجام)
  T: '#155e69', // Dark turquoise-verdigris Bargostovan barding
  C: '#6b121c', // Dried-blood crimson saddle seat
  M: '#facc15', // Swinging golden war-tassel (منگوله زرین)
};

export function drawDetailedRakhsh(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  galloping: boolean = false,
  facing: 1 | -1 = 1
): void {
  const rx = Math.round(x);
  const atlas = getSpriteAtlas('/assets/sprites/rakhsh_atlas.webp', true);
  if (atlas.ready && atlas.image) {
    const cx = Math.round(x + 32);
    const bottomY = Math.round(y + 30);
    ctx.fillStyle = 'rgba(4, 5, 10, 0.55)';
    ctx.fillRect(cx - 26, bottomY - 1, 52, 3);

    const { row, col } = selectRakhshAnimFrame(t, galloping);
    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.scale(facing, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      atlas.image,
      col * RAKHSH_CELL_W,
      row * RAKHSH_CELL_H,
      RAKHSH_CELL_W,
      RAKHSH_CELL_H,
      -RAKHSH_ANCHOR_X,
      -RAKHSH_GROUND_Y,
      RAKHSH_CELL_W,
      RAKHSH_CELL_H
    );
    ctx.restore();
    return;
  }

  const bob = galloping ? Math.round(Math.sin(t * 18) * 2) : Math.round(Math.sin(t * 3.2) * 1);
  const ry = Math.round(y + bob);

  // Subtle ground shadow beneath hooves
  ctx.fillStyle = 'rgba(4, 5, 10, 0.55)';
  ctx.fillRect(rx + 6, y + 29, 28, 3);

  drawPixelGrid(ctx, RAKHSH_BODY_GRID, RAKHSH_COLORS, rx, ry, false);

  // Articulated legs with dark outlines & steel hooves (سم پولادین)
  const stride1 = galloping ? Math.round(Math.sin(t * 18) * 5) : 0;
  const stride2 = galloping ? Math.round(Math.cos(t * 18) * 5) : 0;

  const drawLeg = (lx: number, ly: number, shiftX: number, liftY: number, backShade: boolean) => {
    const sx = lx + Math.floor(shiftX * 0.5);
    const fx = lx + shiftX;
    ctx.fillStyle = '#07080d';
    ctx.fillRect(sx - 1, ly, 5, 7 - liftY);
    ctx.fillRect(fx - 1, ly + 5 - liftY, 4, 7);
    ctx.fillStyle = backShade ? '#6e2115' : '#a83823';
    ctx.fillRect(sx, ly, 3, 6 - liftY);
    ctx.fillRect(fx, ly + 5 - liftY, 2, 5);
    // Tarnished gold fetlock guard
    ctx.fillStyle = '#e5b54c';
    ctx.fillRect(fx - 1, ly + 8 - liftY, 3, 2);
    // Forged steel hoof
    ctx.fillStyle = '#334155';
    ctx.fillRect(fx, ly + 10 - liftY, 3, 2);
  };

  const legBaseY = ry + 18;
  drawLeg(rx + 9, legBaseY, -stride2, galloping && stride2 > 1 ? 2 : 0, true);
  drawLeg(rx + 13, legBaseY, stride1, galloping && stride1 < -1 ? 2 : 0, false);
  drawLeg(rx + 24, legBaseY, -stride1, galloping && stride1 > 1 ? 2 : 0, true);
  drawLeg(rx + 28, legBaseY, stride2, galloping && stride2 < -1 ? 2 : 0, false);
}

/**
 * BLASPHEMOUS × SHAHNAMEH DARK EPIC ROSTAM (رستمِ دستان / تهمتن):
 * Tall, imposing gothic-Persian champion with crisp #07080d ink outlines,
 * pointed Kolah-Khod war helm with crimson Simorgh plume & tiger-crest visor,
 * dark braided forked beard, layered Babr-e Bayan lamellar armor, flowing tattered
 * blood-crimson war cloak, and heavy tarnished-gold Gorz-e Gav-Peykar bull mace.
 */
const ROSTAM_SPRITE_GRID = [
  '.......OOO........',
  '......OPPPO.......',
  '.....OPPPPPO......',
  '......OOGOO.......',
  '.....OGHHHGO......',
  '....OGHHHHHGO.....',
  '....OHFFFFFHO.....',
  '....OZFFEFKZO.....',
  '....OZFBBBFFO.....',
  '....OBBBBBBBBO....',
  '...OOBBBOOBBBOO...',
  '..OZZGTTTTTGZZO...',
  '.OZZTTSTTTSTTZZO..',
  '.OZZTTTTTTTTTZZO..',
  '.OZZTSTTTTTSTZZO..',
  '..OOGGGGGGGGGGO...',
  '..OODCCCCCCCDDO...',
  '..OODCCCCCCCDDO...',
  '..OODDCCOOCDDDO...',
];

const ROSTAM_COLORS: Record<string, string> = {
  O: '#07080d', // Deep dark ink outline
  P: '#9f1239', // Deep arterial crimson plume
  G: '#d4a243', // Tarnished antique gold trim & belt
  H: '#334155', // Dark steel Kolah-Khod helm
  Z: '#64748b', // Iron chainmail coif & sleeves
  F: '#d9b18c', // Weathered bronze-parchment skin
  E: '#fef08a', // Fierce lit hero eye
  K: '#0f172a', // Shadowed eye socket
  B: '#181414', // Braided forked beard (ریش دوشاخ)
  T: '#b45309', // Babr-e Bayan dark tiger-skin armor
  S: '#1c1512', // Dark tiger stripes
  C: '#7f1d1d', // Dark penitent-crimson war skirt
  D: '#450a0a', // Deep crimson drapery shadow
};

function drawGorzCrescentSmear(ctx: CanvasRenderingContext2D, p: PlayerEntity, mounted: boolean): void {
  if (p.attackPhase !== 'active') return;
  const isFinisher = p.attackCombo === 0 || Boolean(p.plunging);
  const cx = mounted ? 22 : 16;
  const cy = mounted ? -28 : -20;
  const outerR = (mounted ? 34 : 27) + (isFinisher ? 5 : 0);
  const startA = p.attackCombo === 1 ? -1.35 : -1.15;
  const endA = p.attackCombo === 1 ? 0.85 : 1.05;

  ctx.save();
  // Outer crimson-gold aura sweep
  ctx.strokeStyle = isFinisher ? 'rgba(220, 38, 38, 0.52)' : 'rgba(212, 162, 67, 0.42)';
  ctx.lineWidth = isFinisher ? 8 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, startA, endA);
  ctx.stroke();

  // Mid glowing ancient-gold crescent
  ctx.strokeStyle = isFinisher ? 'rgba(250, 204, 21, 0.88)' : 'rgba(243, 207, 122, 0.82)';
  ctx.lineWidth = isFinisher ? 4 : 3;
  ctx.beginPath();
  ctx.arc(cx + 1, cy, outerR + 1, startA + 0.12, endA - 0.08);
  ctx.stroke();

  // Razor-sharp ivory specular edge
  ctx.strokeStyle = '#fffbeb';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx + 2, cy, outerR + 2, startA + 0.25, endA - 0.15);
  ctx.stroke();
  ctx.restore();
}

export function drawDetailedRostam(
  ctx: CanvasRenderingContext2D,
  p: PlayerEntity,
  camX: number,
  t: number,
  mechanicId: string,
  desertWeariness: number = 0
): void {
  const cx = Math.round(p.x + p.w / 2 - camX);
  const bottomY = Math.round(p.y + p.h);

  const mounted = (p.mountedTimer ?? 0) > 0;
  // Ground shadow
  if (p.grounded) {
    ctx.fillStyle = 'rgba(4, 5, 10, 0.55)';
    ctx.fillRect(cx - (mounted ? 24 : 14), bottomY - 1, mounted ? 48 : 28, 3);
  }

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.translate(cx, bottomY);
  ctx.scale(p.facing * p.scaleX, p.scaleY);
  if (desertWeariness > 0.05 && p.grounded && !mounted) {
    // Organic desert heat stoop & labored stride sway without breaking Rostam's 6-frame walk cycle
    const sway = Math.abs(p.vx) > 8 ? Math.sin(p.walkDist * 2.2) * 0.025 * desertWeariness : Math.sin(t * 2.2) * 0.015 * desertWeariness;
    ctx.transform(1, 0, -(0.075 * desertWeariness + sway), 1 - 0.03 * desertWeariness, 0, 0);
  }

  // Active Mythic Ability Sacred Halo (Farr-e Izadi)
  if (p.mythicActiveTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle =
      mechanicId === 'oasis_spring'
        ? '#25b0c4'
        : mechanicId === 'tanbur_truth'
        ? '#2dd4bf'
        : '#d4a243';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, mounted ? -37 : -35, (mounted ? 38 : 32) + Math.sin(t * 10) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Armored Combat Dodge golden wind-arc
  if ((p.dodgeTimer ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 162, 67, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-4, -18, 20, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-9, -18, 16, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
    ctx.restore();
  }

  // Short-Tempered Titan Wrath Aura (খشمِ تهمتن)
  if (p.furyTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, mounted ? -35 : -33, (mounted ? 35 : 29) + Math.sin(t * 18) * 1.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const flash = p.hitFlashTimer > 0;
  if (mounted) {
    const mountedAtlas = getSpriteAtlas('/assets/sprites/rostam_mounted_atlas.webp', true);
    if (mountedAtlas.ready && mountedAtlas.image) {
      const { row, col } = selectMountedRostamAnimFrame(p, t);
      const srcImg = flash && mountedAtlas.flashCanvas ? mountedAtlas.flashCanvas : mountedAtlas.image;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        srcImg,
        col * ROSTAM_MOUNTED_CELL_W,
        row * ROSTAM_MOUNTED_CELL_H,
        ROSTAM_MOUNTED_CELL_W,
        ROSTAM_MOUNTED_CELL_H,
        -ROSTAM_MOUNTED_ANCHOR_X,
        -ROSTAM_MOUNTED_GROUND_Y,
        ROSTAM_MOUNTED_CELL_W,
        ROSTAM_MOUNTED_CELL_H
      );
      drawGorzCrescentSmear(ctx, p, true);
      ctx.restore();
      return;
    }
  }

  const rostamAtlas = getSpriteAtlas('/assets/sprites/rostam_atlas.webp', true);
  if (rostamAtlas.ready && rostamAtlas.image) {
    const { row, col } = selectRostamAnimFrame(p, t);
    const srcImg = flash && rostamAtlas.flashCanvas ? rostamAtlas.flashCanvas : rostamAtlas.image;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      srcImg,
      col * ROSTAM_CELL_W,
      row * ROSTAM_CELL_H,
      ROSTAM_CELL_W,
      ROSTAM_CELL_H,
      -ROSTAM_ANCHOR_X,
      -ROSTAM_GROUND_Y,
      ROSTAM_CELL_W,
      ROSTAM_CELL_H
    );
    drawGorzCrescentSmear(ctx, p, false);
    ctx.restore();

    if (p.lassoTarget && p.mythicActiveTimer > 0) {
      ctx.strokeStyle = '#d4a243';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, bottomY - 16);
      ctx.lineTo(Math.round(p.lassoTarget.x - camX), Math.round(p.lassoTarget.y));
      ctx.stroke();
    }
    return;
  }

  const moving = Math.abs(p.vx) > 15;
  const stride = p.grounded ? Math.round(Math.sin(p.walkDist * 2.6) * 3) : 2;
  const cloakWave = Math.round(Math.sin(t * (moving ? 14 : 4)) * (moving ? 3 : 1));

  // BLASPHEMOUS-INSPIRED FLOWING TATTERED WAR CLOAK (شنل رزم سرخ تهمتن)
  ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
  ctx.fillRect(-14 - (moving ? 3 : 0), -20, 10 + (moving ? 3 : 0), 17);
  ctx.fillStyle = flash ? '#fff7ed' : '#5e111a';
  ctx.fillRect(-13 - (moving ? 3 : 0), -19, 8 + (moving ? 3 : 0), 14);
  ctx.fillStyle = flash ? '#fff7ed' : '#881337';
  ctx.fillRect(-11 - (moving ? 2 : 0), -18, 6, 11);
  // Tattered trailing hem pixels
  ctx.fillRect(-15 - (moving ? 4 : 0), -8 + cloakWave, 4, 3);
  ctx.fillRect(-13 - (moving ? 2 : 0), -5 - cloakWave, 3, 2);

  // Articulated Greaves & Persian War Boots (ساق‌بند پولادین و چاروق)
  ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
  ctx.fillRect(-6 + stride, -8, 6, 8);
  ctx.fillRect(0 - stride, -8, 6, 8);
  ctx.fillStyle = flash ? '#fff7ed' : '#451a03';
  ctx.fillRect(-5 + stride, -7, 4, 7);
  ctx.fillRect(1 - stride, -7, 4, 7);
  // Antique gold knee guards
  ctx.fillStyle = flash ? '#fff7ed' : '#d4a243';
  ctx.fillRect(-5 + stride, -7, 4, 2);
  ctx.fillRect(1 - stride, -7, 4, 2);

  // Main 18x19 Gothic-Persian Champion Torso & Helm
  drawPixelGrid(ctx, ROSTAM_SPRITE_GRID, ROSTAM_COLORS, -9, -26, flash);

  // GORZ-E GAV-PEYKAR (گرز گاوپیکر — Weighty Bull-Headed Mace with Crimson-Gold Slash Arc)
  if (p.attackPhase === 'windup') {
    // Pulled high behind back with tarnished gold glint
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-14, -33, 5, 16);
    ctx.fillStyle = '#d4a243';
    ctx.fillRect(-13, -32, 3, 14);
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-17, -39, 11, 8);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-16, -38, 9, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-17, -41, 2, 3);
    ctx.fillRect(-8, -41, 2, 3);
  } else if (p.attackPhase === 'active') {
    // Dramatic Blasphemous-style dual-layer arterial-crimson & gold-leaf crescent cleave!
    ctx.fillStyle = 'rgba(185, 28, 28, 0.55)';
    ctx.fillRect(4, -32, 28, 28);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.82)';
    ctx.fillRect(8, -29, 22, 22);
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(24, -27, 4, 18);

    // Extended Bull-Headed Mace shaft & horned head
    ctx.fillStyle = '#07080d';
    ctx.fillRect(3, -19, 18, 5);
    ctx.fillStyle = '#d4a243';
    ctx.fillRect(4, -18, 16, 3);
    ctx.fillStyle = '#07080d';
    ctx.fillRect(17, -24, 11, 11);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(18, -23, 9, 9);
    // Curved ivory bull horns & glowing crimson eye
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(20, -27, 2, 4);
    ctx.fillRect(25, -27, 2, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(24, -20, 2, 2);
  } else {
    // Held heavy at side
    ctx.fillStyle = '#07080d';
    ctx.fillRect(3, -17, 11, 4);
    ctx.fillStyle = '#d4a243';
    ctx.fillRect(4, -16, 10, 2);
    ctx.fillStyle = '#07080d';
    ctx.fillRect(11, -22, 9, 9);
    ctx.fillStyle = '#c9973e';
    ctx.fillRect(12, -21, 7, 7);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(13, -24, 2, 3);
    ctx.fillRect(17, -24, 2, 3);
  }

  ctx.restore();

  // Golden 60-Coil Kamand Lasso rope if grappling (Khan V)
  if (p.lassoTarget && p.mythicActiveTimer > 0) {
    ctx.strokeStyle = '#d4a243';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, bottomY - 16);
    ctx.lineTo(Math.round(p.lassoTarget.x - camX), Math.round(p.lassoTarget.y));
    ctx.stroke();
  }
}

/**
 * BLASPHEMOUS-INSPIRED DARK FANTASY SHAHNAMEH ENEMIES
 * 4 Distinct Gothic-Mythic Silhouettes with dark ink outlines, chiaroscuro shading, and Elite Cursed Auras.
 */
export function drawDetailedEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  camX: number,
  t: number,
  accent: string
): void {
  const cx = Math.round(e.x + e.w / 2 - camX);
  const bottomY = Math.round(e.y + e.h);

  // Ground shadow
  if (e.state !== 'ko') {
    ctx.fillStyle = 'rgba(4, 5, 10, 0.5)';
    ctx.fillRect(cx - 10, bottomY - 1, 20, 3);
  }

  const bloodAtlas = e.archetype === 'prowler' ? getBloodMonsterAssets() : null;
  const useBloodSprite = Boolean(bloodAtlas && bloodAtlas.ready && bloodAtlas.image);

  ctx.save();
  ctx.translate(cx, bottomY);
  if (e.state === 'ko' && !useBloodSprite) {
    ctx.rotate(e.koAngle);
  }
  ctx.scale(e.facing, 1);

  const flash = e.hitFlashTimer > 0;
  const bob = e.state !== 'ko' ? Math.round(Math.sin(t * 6 + e.id) * 1) : 0;

  // Cursed Elite Crimson-Gold Aura Ring
  if (e.elite && e.state !== 'ko') {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1;
    if (useBloodSprite) {
      ctx.strokeRect(-12, -21, 24, 21);
    } else {
      ctx.strokeRect(-12, -34, 24, 34);
    }
  }

  if (e.archetype === 'prowler') {
    if (useBloodSprite && bloodAtlas?.image) {
      ctx.imageSmoothingEnabled = false;
      const { row, col } = selectBloodMonsterFrame(e, t);
      const srcImg = flash && bloodAtlas.flashCanvas ? bloodAtlas.flashCanvas : bloodAtlas.image;
      ctx.drawImage(
        srcImg,
        col * BLOOD_MONSTER_CELL_W,
        row * BLOOD_MONSTER_CELL_H,
        BLOOD_MONSTER_CELL_W,
        BLOOD_MONSTER_CELL_H,
        -BLOOD_MONSTER_ANCHOR_X,
        -BLOOD_MONSTER_GROUND_Y,
        BLOOD_MONSTER_CELL_W,
        BLOOD_MONSTER_CELL_H
      );
    } else {
      // GHOUL OF THE REEDS (غول نیزار): Fallback procedural silhouette
      ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
      ctx.fillRect(-9, -24 + bob, 18, 17);
      ctx.fillRect(-7, -8, 5, 8);
      ctx.fillRect(2, -8, 5, 8);
      // Dark decayed hide
      ctx.fillStyle = flash ? '#fff7ed' : '#4a2c20';
      ctx.fillRect(-8, -23 + bob, 16, 15);
      ctx.fillRect(-6, -7, 3, 7);
      ctx.fillRect(3, -7, 3, 7);
      if (!flash) {
        // Exposed bone ribs & ragged shroud
        ctx.fillStyle = '#d6cfc2';
        ctx.fillRect(-4, -19 + bob, 7, 2);
        ctx.fillRect(-4, -15 + bob, 6, 2);
        // Hunched fanged skull head + glowing crimson-gold eye
        ctx.fillStyle = '#2b1812';
        ctx.fillRect(0, -29 + bob, 10, 8);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(6, -27 + bob, 2, 2);
        // Long curved bone/iron claws
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(7, -14 + bob, 6, 2);
        ctx.fillRect(8, -10 + bob, 5, 2);
      }
    }
  } else if (e.archetype === 'archer') {
    // HEX-ACOLYTE (کماندار افسونگر): Tall hooded penitent silhouette, gold censer-trimmed robe, bone bow
    ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
    ctx.fillRect(-8, -32 + bob, 16, 32);
    ctx.fillStyle = flash ? '#fff7ed' : '#133138';
    ctx.fillRect(-7, -31 + bob, 14, 29);
    if (!flash) {
      // Pointed gothic-Persian hood & shadowed hollow face
      ctx.fillStyle = '#091a1f';
      ctx.fillRect(-5, -34 + bob, 10, 6);
      ctx.fillStyle = '#04060a';
      ctx.fillRect(-2, -28 + bob, 7, 6);
      // Two eerie turquoise/amber glowing eyes in hood shadow
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(2, -26 + bob, 2, 2);
      // Tarnished gold stole & tattered robe hem
      ctx.fillStyle = '#c9973e';
      ctx.fillRect(-2, -21 + bob, 4, 16);
      // Recurve Persian Bone Bow
      ctx.fillStyle = '#d6cfc2';
      ctx.fillRect(7, -26 + bob, 2, 16);
      ctx.fillRect(5, -27 + bob, 3, 2);
      ctx.fillRect(5, -11 + bob, 3, 2);
    }
  } else if (e.archetype === 'lancer') {
    // FLAGELLANT SPEAR-DIV (نیزه‌دار دیو): Horned iron-masked warrior with tattered banner & massive pike
    ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
    ctx.fillRect(-9, -31 + bob, 18, 24);
    ctx.fillRect(-7, -8, 5, 8);
    ctx.fillRect(2, -8, 5, 8);
    ctx.fillStyle = flash ? '#fff7ed' : '#6b121c';
    ctx.fillRect(-8, -23 + bob, 16, 15);
    ctx.fillStyle = flash ? '#fff7ed' : '#292524';
    ctx.fillRect(-6, -30 + bob, 12, 8);
    ctx.fillRect(-6, -7, 3, 7);
    ctx.fillRect(3, -7, 3, 7);
    if (!flash) {
      // Curved iron demon horns
      ctx.fillStyle = '#d6cfc2';
      ctx.fillRect(-7, -35 + bob, 3, 5);
      ctx.fillRect(4, -35 + bob, 3, 5);
      // Glowing eye slit in bronze mask
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(1, -27 + bob, 4, 2);
      // Long rusted war-pike + tattered crimson pennant
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-4, -16 + bob, 22, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(17, -18 + bob, 7, 5);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(12, -14 + bob, 4, 7);
    }
  } else {
    // IRON-CAGED WARDEN (دژبان مفرغین): Hulking penitent demon-knight with spiked iron cage helm & giant Sipar shield
    ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
    ctx.fillRect(-10, -33 + bob, 20, 26);
    ctx.fillRect(-8, -8, 6, 8);
    ctx.fillRect(2, -8, 6, 8);
    ctx.fillStyle = flash ? '#fff7ed' : '#27272a';
    ctx.fillRect(-9, -24 + bob, 18, 16);
    ctx.fillRect(-7, -7, 4, 7);
    ctx.fillRect(3, -7, 4, 7);
    if (!flash) {
      // Spiked bronze cage-helm (Blasphemous penitent iron motif)
      ctx.fillStyle = '#78716c';
      ctx.fillRect(-6, -32 + bob, 12, 9);
      ctx.fillStyle = '#d4a243';
      ctx.fillRect(-6, -32 + bob, 12, 2);
      ctx.fillRect(-1, -36 + bob, 2, 4);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(1, -28 + bob, 3, 2);
      // Towering Embossed Bronze Gate-Shield (سپر مفرغین)
      if (!e.shieldBroken) {
        const guardLowered = e.state === 'active' || e.state === 'recovery';
        const syOff = guardLowered ? 6 : 0;
        ctx.fillStyle = '#07080d';
        ctx.fillRect(4, -29 + bob + syOff, 8, 27 - syOff);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(5, -28 + bob + syOff, 6, 25 - syOff);
        ctx.fillStyle = '#d4a243';
        ctx.fillRect(6, -26 + bob + syOff, 4, 21 - syOff);
        ctx.fillStyle = guardLowered ? '#78716c' : '#dc2626';
        ctx.fillRect(7, -18 + bob + syOff, 2, 6); // Sigil eye dims when guard lowered
        if ((e.shieldHits ?? 0) > 0) {
          ctx.fillStyle = '#07080d';
          ctx.fillRect(4, -19 + bob + syOff, 5, 2);
          if ((e.shieldHits ?? 0) > 1) {
            ctx.fillRect(6, -13 + bob + syOff, 6, 2);
          }
        }
      }
    }
  }

  ctx.restore();

  const uiTop = useBloodSprite ? 24 : 39;

  // Burning Ember Indicator (Atashkadeh Relic)
  if (e.burnTimer > 0 && e.state !== 'ko') {
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cx - 4 + Math.round(Math.sin(t * 18) * 3), bottomY - (uiTop - 9), 3, 4);
  }

  // Overhead HP micro-bar when injured
  if (e.hp < e.maxHp && e.state !== 'ko') {
    const barW = 20;
    const fillW = Math.max(2, Math.round((e.hp / e.maxHp) * barW));
    ctx.fillStyle = '#07080d';
    ctx.fillRect(cx - 10, bottomY - uiTop, barW, 4);
    ctx.fillStyle = e.elite ? '#d4a243' : '#b91c1c';
    ctx.fillRect(cx - 9, bottomY - uiTop + 1, fillW - 2 > 0 ? fillW - 2 : 2, 2);
  }

  // Dramatic Attack Telegraph ('!' + crimson/gold glint) during windup
  if (e.state === 'windup') {
    ctx.fillStyle = '#07080d';
    ctx.fillRect(cx - 3, bottomY - (uiTop + 9), 6, 13);
    ctx.fillStyle = accent;
    ctx.fillRect(cx - 2, bottomY - (uiTop + 8), 4, 7);
    ctx.fillRect(cx - 2, bottomY - (uiTop - 1), 4, 3);
  } else if (e.state === 'stunned') {
    const starX = Math.round(Math.cos(t * 10) * 7);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx + starX - 2, bottomY - uiTop, 4, 4);
  }
}

/**
 * MONUMENTAL BLASPHEMOUS × SHAHNAMEH DARK EPIC BOSSES
 */
export function drawDetailedBoss(
  ctx: CanvasRenderingContext2D,
  b: BossEntity,
  camX: number,
  t: number,
  accent: string,
  isBossSpeaking: boolean = false
): void {
  const cx = Math.round(b.x + b.w / 2 - camX);
  const bottomY = Math.round(b.y + b.h);

  // Dark ground shadow beneath colossal boss
  ctx.fillStyle = 'rgba(4, 5, 10, 0.65)';
  ctx.fillRect(cx - Math.round(b.w * 0.55), bottomY - 2, Math.round(b.w * 1.1), 4);

  // Ground Target Ring & Crimson-Gold Warning Sign during Boss Windup
  if (b.state === 'windup') {
    const tx = Math.round(b.targetX - camX);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(tx - 20, GROUND_Y - 3, 40, 3);
    ctx.fillStyle = '#07080d';
    ctx.fillRect(cx - 4, bottomY - b.h - 20, 8, 15);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 2, bottomY - b.h - 18, 4, 8);
    ctx.fillRect(cx - 2, bottomY - b.h - 8, 4, 3);
  }

  ctx.save();
  ctx.translate(cx, bottomY);
  if (b.veiled) {
    ctx.globalAlpha = 0.56 + Math.sin(t * 8) * 0.14;
    ctx.strokeStyle = b.id === 'div_e_sarab' ? '#a855f7' : '#67e8f9';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -b.h * 0.55, b.w * 0.55, b.h * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.scale(b.facing, 1);

  const flash = b.hitFlashTimer > 0;
  const breath = Math.round(Math.sin(t * 4) * 1.5);

  if (b.id === 'shir_e_jiyan') {
    const lionPhase2 = b.phase === 2 && b.state !== 'ko';
    if (lionPhase2) {
      // Fiercer, slightly larger enraged silhouette + crimson claw slash arcs on active lunges
      const snarlPulse = 1 + Math.sin(t * 14) * 0.025;
      ctx.scale(1.12 * snarlPulse, 1.12);
      if (b.state === 'active') {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(24, -22, 24, -1.05, 0.85);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(26, -22, 26, -0.9, 0.7);
        ctx.stroke();
        ctx.restore();
      }
    }
    const atlas = getShirEJiyanAtlas();
    if (atlas.ready && atlas.image) {
      // Atlas frames face left naturally; flip horizontally against b.facing
      ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      const { row, col } = selectLionAnimFrame(b, t, isBossSpeaking);
      const srcImg = flash && atlas.flashCanvas ? atlas.flashCanvas : atlas.image;
      ctx.drawImage(
        srcImg,
        col * LION_CELL_W,
        row * LION_CELL_H,
        LION_CELL_W,
        LION_CELL_H,
        -LION_ANCHOR_X,
        -LION_GROUND_Y,
        LION_CELL_W,
        LION_CELL_H
      );
      if (lionPhase2 && !flash) {
        // Blazing molten predator eyes & mane fury sparks
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-20, -34, 4, 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.fillRect(-22, -35, 8, 4);
      }
      ctx.restore();
      return;
    }

    // KHAN I: SHIR-E JIYAN — Fallback procedural silhouette while sprite atlas loads
    ctx.fillStyle = flash ? '#fff7ed' : '#07080d';
    ctx.fillRect(-25, -28 + breath, 48, 22);
    ctx.fillRect(4, -40 + breath, 24, 26);
    // Tail with dark tuft
    ctx.fillStyle = flash ? '#fff7ed' : '#9a3412';
    ctx.fillRect(-28, -28, 4, 14);
    ctx.fillStyle = '#29150b';
    ctx.fillRect(-29, -32, 6, 6);
    // Muscular scarred body
    ctx.fillStyle = flash ? '#fff7ed' : '#b45309';
    ctx.fillRect(-23, -26 + breath, 44, 18);
    if (!flash) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-18, -14 + breath, 32, 5);
      // Dried blood battle scars across flank
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(-12, -22 + breath, 3, 8);
      ctx.fillRect(-6, -20 + breath, 2, 7);
      // Broken rusted chain hanging from mane
      ctx.fillStyle = '#64748b';
      ctx.fillRect(2, -16 + breath, 3, 12);
    }
    // 4 heavy clawed paws
    [-22, -10, 6, 17].forEach((lx) => {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(lx - 1, -10, 8, 10);
      ctx.fillStyle = flash ? '#fff7ed' : '#92400e';
      ctx.fillRect(lx, -9, 6, 9);
      ctx.fillStyle = '#d6cfc2';
      ctx.fillRect(lx + 4, -3, 3, 3);
    });
    // Massive Dark Crimson-Bronze Flame Mane & Roaring Skull Jaws
    ctx.fillStyle = flash ? '#fff7ed' : '#451a03';
    ctx.fillRect(5, -39 + breath, 20, 24);
    ctx.fillStyle = flash ? '#fff7ed' : '#78350f';
    ctx.fillRect(8, -36 + breath, 16, 19);
    ctx.fillStyle = flash ? '#fff7ed' : '#b45309';
    ctx.fillRect(15, -34 + breath, 13, 13);
    if (!flash) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(19, -31 + breath, 3, 3);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(21, -26 + breath, 7, 5);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(25, -26 + breath, 2, 4);
      ctx.fillRect(22, -22 + breath, 2, 3);
    }
  } else if (b.id === 'azhdaha') {
    // KHAN III: AZHDAHA — Colossal dark-emerald & charred-obsidian coiled dragon with ember fissures
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-29, -25, 54, 24);
    ctx.fillRect(4, -52 + breath, 22, 36);
    ctx.fillStyle = flash ? '#fff7ed' : '#0f3f26';
    ctx.fillRect(-27, -23, 50, 20);
    ctx.fillRect(-16, -36 + breath, 26, 16);
    ctx.fillRect(6, -50 + breath, 18, 32);
    ctx.fillRect(12, -55 + breath, 20, 14);
    if (!flash) {
      // Glowing volcanic belly plates & gold scale rims
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-22, -9, 40, 5);
      ctx.fillStyle = '#ea580c';
      for (let sx = -22; sx < 14; sx += 8) {
        ctx.fillRect(sx, -17, 3, 3);
      }
      // Blazing Persian miniature shoulder flame-crests
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-8, -42 + breath, 14, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-5, -40 + breath, 8, 4);
      // Bone antlers, dorsal spikes & burning red dragon eye
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(3, -52 + breath, 4, 28);
      ctx.fillStyle = '#d6cfc2';
      ctx.fillRect(14, -62 + breath, 3, 8);
      ctx.fillRect(28, -45 + breath, 3, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(21, -52 + breath, 4, 3);
    }
  } else if (b.id === 'div_e_sepid') {
    // KHAN VII: DIV-E SEPID — Towering pale bone-white horned behemoth draped in torn crimson & iron shackles
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-25, -49 + breath, 50, 38);
    ctx.fillRect(-20, -14, 15, 14);
    ctx.fillRect(5, -14, 15, 14);
    ctx.fillRect(-16, -61 + breath, 32, 16);

    ctx.fillStyle = flash ? '#fff7ed' : '#d6cfc2';
    ctx.fillRect(-23, -47 + breath, 46, 34);
    ctx.fillRect(-18, -13, 12, 13);
    ctx.fillRect(6, -13, 12, 13);
    ctx.fillRect(-14, -59 + breath, 28, 14);

    if (!flash) {
      // Ribbed muscle shadows & ancient gray fur spots
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-18, -40 + breath, 5, 4);
      ctx.fillRect(10, -38 + breath, 5, 4);
      ctx.fillRect(-10, -30 + breath, 4, 4);
      ctx.fillRect(11, -28 + breath, 4, 4);

      // Torn arterial-crimson ritual cloth & bronze chains
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(-22, -21 + breath, 44, 10);
      ctx.fillStyle = '#c9973e';
      ctx.fillRect(-22, -23 + breath, 44, 3);
      ctx.fillRect(-25, -37 + breath, 5, 4);
      ctx.fillRect(20, -37 + breath, 5, 4);

      // Massive blackened-bone curved horns & pitch-dark demon face ("سرش قیرگون")
      ctx.fillStyle = '#18181b';
      ctx.fillRect(-12, -57 + breath, 24, 10);
      ctx.fillRect(-22, -69 + breath, 8, 12);
      ctx.fillRect(14, -69 + breath, 8, 12);
      ctx.fillStyle = '#c9973e';
      ctx.fillRect(-24, -71 + breath, 5, 4);
      ctx.fillRect(19, -71 + breath, 5, 4);

      // Burning scarlet eyes & upturned ivory tusks
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(3, -55 + breath, 5, 3);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(6, -52 + breath, 3, 5);
      ctx.fillRect(-4, -51 + breath, 3, 4);
    }
  } else {
    // KHANS II, IV, V, VI: Dark Gothic-Persian Warlords, Divs & Sorceress
    const robeColor = flash
      ? '#fff7ed'
      : b.id === 'jadugar'
      ? '#4c1d63'
      : b.id === 'olad'
      ? '#172554'
      : b.id === 'div_e_sarab'
      ? '#92400e'
      : '#6b121c';

    ctx.fillStyle = '#07080d';
    ctx.fillRect(-21, -41 + breath, 42, 32);
    ctx.fillRect(-16, -12, 12, 12);
    ctx.fillRect(4, -12, 12, 12);
    ctx.fillRect(-14, -52 + breath, 28, 15);

    ctx.fillStyle = robeColor;
    ctx.fillRect(-19, -39 + breath, 38, 28);
    ctx.fillRect(-14, -10, 10, 10);
    ctx.fillRect(4, -10, 10, 10);
    ctx.fillRect(-12, -50 + breath, 24, 13);

    if (!flash) {
      // Tarnished gold sash, crown/horns, glowing eyes & weapon
      ctx.fillStyle = accent;
      ctx.fillRect(-19, -22 + breath, 38, 3);
      ctx.fillRect(-14, -55 + breath, 28, 5);
      if (b.id === 'arzhang' || b.id === 'div_e_sarab') {
        ctx.fillStyle = '#d6cfc2';
        ctx.fillRect(-17, -63 + breath, 4, 8);
        ctx.fillRect(13, -63 + breath, 4, 8);
      } else if (b.id === 'jadugar') {
        // Floating dark halo behind Sorceress
        ctx.strokeStyle = '#d84a6b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -44 + breath, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, -45 + breath, 4, 3);
      ctx.fillStyle = accent;
      ctx.fillRect(15, -36 + breath, 14, 6);
    }
  }

  ctx.restore();
}

export interface RamDrawOptions {
  player?: PlayerEntity;
  inSanctuary?: boolean;
  solidMirages?: PlatformDef[];
  promptCharge?: boolean;
}

/**
 * KHAN II NPC GUIDE & SPIRIT SUMMON: MYSTICAL RAM GUARDIAN (میشِ راهنما)
 * Draws a luminous turquoise-gold Sanctuary Dome (ram.auraRadius) sheltering Rostam from desert
 * heat, an essence tether when sheltered, and celestial beams crystallizing Mirage Bridges!
 */
export function drawDetailedRamGuardian(
  ctx: CanvasRenderingContext2D,
  ram: RamGuardianEntity,
  camX: number,
  t: number,
  opts?: RamDrawOptions
): void {
  if (!ram.active) return;
  const cx = Math.round(ram.x + ram.w / 2 - camX);
  const bottomY = Math.round(ram.y + ram.h);

  // 1. Radiant Sanctuary Dome + Ground Ring (unmistakable safe-zone dome!)
  ctx.save();
  const pulse = 0.85 + Math.sin(t * 3.5) * 0.15;
  const rx = ram.auraRadius;
  const gy = GROUND_Y + 1;
  const sheltered = Boolean(opts?.inSanctuary);

  // Overhead arched Sanctuary Dome canopy
  const domeGrad = ctx.createRadialGradient(cx, gy - 20, 8, cx, gy - 20, rx);
  domeGrad.addColorStop(
    0,
    ram.state === 'charge'
      ? 'rgba(103, 232, 249, 0.22)'
      : sheltered
      ? 'rgba(37, 176, 196, 0.14)'
      : 'rgba(212, 162, 67, 0.11)'
  );
  domeGrad.addColorStop(1, 'rgba(37, 176, 196, 0)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.ellipse(cx, gy, rx, 64, 0, Math.PI, 0);
  ctx.fill();

  // Crisp luminous Sanctuary Dome rim arc & dashed inner beacon ticks
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -t * 16;
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = ram.state === 'charge'
    ? 'rgba(254, 240, 138, 0.9)'
    : sheltered
    ? 'rgba(103, 232, 249, 0.55)'
    : `rgba(212, 162, 67, ${(0.48 * pulse).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(cx, gy, rx, 64, 0, Math.PI, 0);
  ctx.stroke();

  // Solid ground sanctuary ellipse border
  ctx.setLineDash([]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, gy + 1, rx, 14, 0, 0, Math.PI * 2);
  ctx.strokeStyle = sheltered ? 'rgba(103, 232, 249, 0.65)' : 'rgba(212, 162, 67, 0.52)';
  ctx.stroke();

  // 2. Celestial Projection Beams onto Illuminated Mirage Bridges
  if (opts?.solidMirages && opts.solidMirages.length > 0) {
    for (const plat of opts.solidMirages) {
      const mx = Math.round(plat.x + plat.w / 2 - camX);
      const my = Math.round(plat.y + 4);
      const beamGrad = ctx.createLinearGradient(cx, bottomY - 22, mx, my);
      beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
      beamGrad.addColorStop(1, 'rgba(103, 232, 249, 0.35)');
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + ram.facing * 8, bottomY - 24);
      ctx.lineTo(mx, my);
      ctx.stroke();
    }
  }

  // 3. Protective Sanctuary Tether from Ram Halo -> Rostam when inside dome!
  if (sheltered && opts?.player) {
    const px = Math.round(opts.player.x + opts.player.w / 2 - camX);
    const py = Math.round(opts.player.y + opts.player.h * 0.45);
    ctx.strokeStyle = `rgba(103, 232, 249, ${(0.35 + Math.sin(t * 6) * 0.12).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, bottomY - 26);
    ctx.quadraticCurveTo((cx + px) * 0.5, Math.min(bottomY - 34, py - 14), px, py);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Hooves shadow
  ctx.fillStyle = 'rgba(4, 5, 10, 0.55)';
  ctx.fillRect(cx - 18, bottomY - 1, 36, 3);

  const atlas = getSpriteAtlas('/assets/sprites/ram_guardian_atlas.webp', false);
  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(ram.facing, 1);

  if (atlas.ready && atlas.image) {
    ctx.imageSmoothingEnabled = false;
    const { row, col } = selectRamAnimFrame(ram, t);
    ctx.drawImage(
      atlas.image,
      col * RAM_CELL_W,
      row * RAM_CELL_H,
      RAM_CELL_W,
      RAM_CELL_H,
      -RAM_ANCHOR_X,
      -RAM_GROUND_Y,
      RAM_CELL_W,
      RAM_CELL_H
    );
  } else {
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-13, -24, 26, 16);
    ctx.fillStyle = '#e7dfcf';
    ctx.fillRect(-11, -22, 22, 12);
    ctx.fillStyle = '#b62638';
    ctx.fillRect(-7, -20, 10, 8);
    ctx.fillStyle = '#d4a243';
    ctx.fillRect(4, -27, 8, 5);
  }
  ctx.restore();

  // 5. Clear World-Space [K] Prompt above Ram when Div-e Sarab hides behind Mirage Veil!
  if (opts?.promptCharge) {
    const bob = Math.round(Math.sin(t * 7) * 2);
    const by = bottomY - 46 + bob;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 13, 0.88)';
    ctx.fillRect(cx - 11, by - 9, 22, 12);
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 11, by - 9, 22, 12);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[K]', cx, by);
    ctx.restore();
  }
}

/**
 * SCULPTED PIXEL-ART PROJECTILES (Shir-e Jiyan quality parity):
 * Renders every non-Rakhsh projectile using projectiles_atlas.png (24x24 cells)
 * with directional aim rotation and golden parry aura when reflected.
 */
export function drawDetailedProjectile(
  ctx: CanvasRenderingContext2D,
  proj: ProjectileEntity,
  camX: number,
  t: number
): void {
  const px = Math.round(proj.x - camX);
  const py = Math.round(proj.y);

  if (proj.kind === 'rakhsh_summon') {
    ctx.save();
    ctx.translate(px, py);
    if (proj.vx < 0) ctx.scale(-1, 1);
    if (proj.hideHorse) {
      // Mounted stampede shockwave crest (player themselves is riding Rakhsh)
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(4, 2, 16, -0.8, 0.8);
      ctx.stroke();
      ctx.fillStyle = '#eab64d';
      ctx.fillRect(-6, -2, 12, 4);
    } else {
      drawDetailedRakhsh(ctx, -24, -22, t, true, 1);
    }
    ctx.restore();
    return;
  }

  if (proj.reflected) {
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, proj.r + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const atlas = getSpriteAtlas('/assets/sprites/projectiles_atlas.webp', false);
  const cell = selectProjectileAtlasCell(proj.kind, t);
  if (atlas.ready && atlas.image && cell) {
    ctx.save();
    ctx.translate(px, py);
    if (
      proj.kind === 'arrow' ||
      proj.kind === 'dragon_flame' ||
      proj.kind === 'kamand_rope' ||
      proj.kind === 'shockwave'
    ) {
      ctx.rotate(Math.atan2(proj.vy, proj.vx));
    } else if (proj.kind === 'millstone') {
      ctx.rotate(t * 10 * Math.sign(proj.vx || 1));
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      atlas.image,
      cell.col * PROJ_CELL_SIZE,
      cell.row * PROJ_CELL_SIZE,
      PROJ_CELL_SIZE,
      PROJ_CELL_SIZE,
      -12,
      -12,
      PROJ_CELL_SIZE,
      PROJ_CELL_SIZE
    );
    ctx.restore();
    return;
  }

  // Fallback pixel projectile before atlas loads
  ctx.fillStyle = '#07080d';
  ctx.fillRect(px - proj.r - 1, py - proj.r - 1, proj.r * 2 + 2, proj.r * 2 + 2);
  ctx.fillStyle = proj.color;
  ctx.fillRect(px - proj.r, py - proj.r, proj.r * 2, proj.r * 2);
}

/**
 * Playable Rakhsh Warhorse renderer for Khan I (بیشهٔ شیر):
 * Supports Heavy Fore-Hooves Rear/Smash, Dodge Vault, and Keen-Teeth Back-Bite frames.
 */
export function drawPlayableRakhsh(
  ctx: CanvasRenderingContext2D,
  p: PlayerEntity,
  camX: number,
  t: number
): void {
  const cx = Math.round(p.x + p.w / 2 - camX);
  const bottomY = Math.round(p.y + p.h);

  if (p.grounded) {
    ctx.fillStyle = 'rgba(4, 5, 10, 0.58)';
    ctx.fillRect(cx - 26, bottomY - 1, 52, 3);
  }

  ctx.save();
  ctx.globalAlpha = (p.dodgeTimer ?? 0) > 0 ? 0.85 : 1;
  ctx.translate(cx, bottomY);
  ctx.scale(p.facing * p.scaleX, p.scaleY);

  // Dodge-evade cyan glint or Hooves Smash golden shock arc
  if ((p.dodgeTimer ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -28, 32, -0.7, Math.PI + 0.7);
    ctx.stroke();
    ctx.restore();
  }
  if (p.attackPhase === 'active') {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(24, -18, 22, -1.15, 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(25, -18, 23, -1.0, 0.85);
    ctx.stroke();
    ctx.restore();
  }
  if (p.bitePhase === 'active') {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.55)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(26, -24, 17, -1.0, 1.0);
    ctx.stroke();
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(27, -24, 18, -0.85, 0.85);
    ctx.stroke();
    ctx.restore();
  }

  const atlas = getSpriteAtlas('/assets/sprites/rakhsh_atlas.webp', true);
  if (atlas.ready && atlas.image) {
    const flash = p.hitFlashTimer > 0;
    const srcImg = flash && atlas.flashCanvas ? atlas.flashCanvas : atlas.image;
    const { row, col } = selectRakhshAnimFrame(t, Math.abs(p.vx) > 15, p);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      srcImg,
      col * RAKHSH_CELL_W,
      row * RAKHSH_CELL_H,
      RAKHSH_CELL_W,
      RAKHSH_CELL_H,
      -RAKHSH_ANCHOR_X,
      -RAKHSH_GROUND_Y,
      RAKHSH_CELL_W,
      RAKHSH_CELL_H
    );
  } else {
    drawDetailedRakhsh(ctx, -32, -30, t, Math.abs(p.vx) > 15, 1);
  }
  ctx.restore();
}

/**
 * Sleeping & Awakened Dawn Rostam on the Khan I Reed-Bed (رستمِ خفته، عتاب صبحگاهی و تیمار رخش).
 */
export function drawSleepingRostam(
  ctx: CanvasRenderingContext2D,
  worldX: number,
  groundY: number,
  camX: number,
  pose: RostamSleepPose,
  facing: 1 | -1 = 1
): void {
  const cx = Math.round(worldX - camX);
  const bottomY = Math.round(groundY);
  if (cx < -100 || cx > 580) return;

  ctx.fillStyle = 'rgba(4, 5, 10, 0.45)';
  ctx.fillRect(cx - (pose === 'sleep' || pose === 'stir' ? 38 : 16), bottomY - 1, pose === 'sleep' || pose === 'stir' ? 76 : 32, 3);

  const atlas = getSpriteAtlas('/assets/sprites/rostam_sleep_atlas.webp', false);
  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(facing, 1);

  if (atlas.ready && atlas.image) {
    ctx.imageSmoothingEnabled = false;
    const col = selectRostamSleepCol(pose);
    ctx.drawImage(
      atlas.image,
      col * ROSTAM_SLEEP_CELL_W,
      0,
      ROSTAM_SLEEP_CELL_W,
      ROSTAM_SLEEP_CELL_H,
      -ROSTAM_SLEEP_ANCHOR_X,
      -ROSTAM_SLEEP_GROUND_Y,
      ROSTAM_SLEEP_CELL_W,
      ROSTAM_SLEEP_CELL_H
    );
  } else {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(-34, -18, 68, 16);
    ctx.fillStyle = '#c2702c';
    ctx.fillRect(-20, -20, 24, 14);
  }
  ctx.restore();
}

/**
 * Khan II Desert Endurance & Oasis Camp Rostam renderer (`rostam_thirst_atlas.png`).
 * Covers Zupin stagger, kneeling prayer, sand collapse, Shamshir tracking, Bow & Arrow, and Oasis Wash.
 */
export function drawDesertRostam(
  ctx: CanvasRenderingContext2D,
  p: PlayerEntity,
  camX: number,
  t: number,
  pose: RostamThirstPose
): void {
  const cx = Math.round(p.x + p.w / 2 - camX);
  const bottomY = Math.round(p.y + p.h);

  if (p.grounded) {
    ctx.fillStyle = 'rgba(4, 5, 10, 0.48)';
    const shW = pose === 'collapsed' ? 58 : 30;
    ctx.fillRect(cx - shW / 2, bottomY - 1, shW, 3);
  }

  const atlas = getSpriteAtlas('/assets/sprites/rostam_thirst_atlas.webp', true);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.translate(cx, bottomY);
  ctx.scale(p.facing * p.scaleX, p.scaleY);

  if (p.mythicActiveTimer > 0) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -34, 34 + Math.sin(t * 10) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (atlas.ready && atlas.image) {
    const flash = p.hitFlashTimer > 0;
    const srcImg = flash && atlas.flashCanvas ? atlas.flashCanvas : atlas.image;
    const { row, col } = selectRostamThirstFrame(pose);
    const isBowPose = pose.startsWith('bow_');
    const breathY =
      pose === 'prayer' || pose === 'bow_nock' || pose === 'bow_draw'
        ? Math.sin(t * 3.2) * 0.014
        : 0;
    if (breathY !== 0) {
      ctx.scale(1, 1 + breathY);
    }
    if (isBowPose && pose === 'bow_draw') {
      // Subtle golden sheen along drawn arrow tip when poised to shoot
      ctx.save();
      ctx.globalAlpha = 0.22 + Math.sin(t * 8) * 0.12;
      ctx.fillStyle = '#fde047';
      ctx.fillRect(28, -36, 7, 2);
      ctx.restore();
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      srcImg,
      col * ROSTAM_THIRST_CELL_W,
      row * ROSTAM_THIRST_CELL_H,
      ROSTAM_THIRST_CELL_W,
      ROSTAM_THIRST_CELL_H,
      -ROSTAM_THIRST_ANCHOR_X,
      -ROSTAM_THIRST_GROUND_Y,
      ROSTAM_THIRST_CELL_W,
      ROSTAM_THIRST_CELL_H
    );
  } else {
    ctx.restore();
    drawDetailedRostam(ctx, p, camX, t, 'oasis_spring');
    return;
  }
  ctx.restore();
}

/**
 * Khan II Bespoke Props (`oasis_spring_atlas.png`):
 * - oasis_spring_pool (col 0): Miraculous glowing turquoise basin, emerald moss, date palm
 * - desert_cairn (col 1): Sun-bleached horned skull wilderness landmark
 */
export function drawOasisProp(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  groundY: number,
  kind: 'oasis_spring_pool' | 'desert_cairn',
  t: number
): void {
  const px = Math.round(screenX);
  const py = Math.round(groundY);
  const col = kind === 'oasis_spring_pool' ? 0 : 1;

  if (kind === 'oasis_spring_pool') {
    const glow = ctx.createRadialGradient(px, py - 34, 8, px, py - 34, 86);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.36)');
    glow.addColorStop(0.65, 'rgba(34, 197, 94, 0.14)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - 86, py - 120, 172, 120);
  }

  const atlas = getSpriteAtlas('/assets/props/oasis_spring_atlas.webp', false);
  if (atlas.ready && atlas.image) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      atlas.image,
      col * OASIS_PROP_CELL_W,
      0,
      OASIS_PROP_CELL_W,
      OASIS_PROP_CELL_H,
      px - OASIS_PROP_ANCHOR_X,
      py - OASIS_PROP_GROUND_Y,
      OASIS_PROP_CELL_W,
      OASIS_PROP_CELL_H
    );
    ctx.restore();
  } else {
    ctx.fillStyle = kind === 'oasis_spring_pool' ? '#06b6d4' : '#d97736';
    ctx.fillRect(px - 20, py - 42, 40, 42);
  }

  if (kind === 'oasis_spring_pool') {
    // Sparkling surface droplets rising off miraculous spring
    for (let i = 0; i < 4; i++) {
      const gx = px - 22 + ((i * 17 + Math.floor(t * 14)) % 44);
      const gy = py - 24 - Math.round(Math.abs(Math.sin(t * 3.5 + i)) * 26);
      ctx.fillStyle = i % 2 === 0 ? '#a5f3fc' : '#fef08a';
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
}

/**
 * Zabolestan Courtyard Farewell NPCs (Zal & Rudabeh) from zabol_npcs_atlas.png
 * Supports horizontal flipping via ctx.scale(npc.facing, 1) so Rudabeh faces Rostam.
 */
export function drawZabolNpc(
  ctx: CanvasRenderingContext2D,
  npc: PrologueNpcEntity,
  camX: number,
  t: number
): void {
  const cx = Math.round(npc.x + npc.w / 2 - camX);
  const bottomY = Math.round(npc.y + npc.h);

  ctx.fillStyle = 'rgba(4, 5, 10, 0.45)';
  ctx.fillRect(cx - 12, bottomY - 1, 24, 3);

  const atlas = getSpriteAtlas('/assets/sprites/zabol_npcs_atlas.webp', false);
  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(npc.facing, 1);

  if (atlas.ready && atlas.image) {
    ctx.imageSmoothingEnabled = false;
    const col = selectZabolNpcCol(npc, t);
    ctx.drawImage(
      atlas.image,
      col * ZABOL_NPC_CELL_W,
      0,
      ZABOL_NPC_CELL_W,
      ZABOL_NPC_CELL_H,
      -ZABOL_NPC_ANCHOR_X,
      -ZABOL_NPC_GROUND_Y,
      ZABOL_NPC_CELL_W,
      ZABOL_NPC_CELL_H
    );
  } else {
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-10, -48, 20, 48);
    ctx.fillStyle = npc.id === 'zal' ? '#cbd5e1' : '#be123c';
    ctx.fillRect(-8, -46, 16, 44);
    ctx.fillStyle = '#d4a243';
    ctx.fillRect(-6, -46, 12, 5);
  }
  ctx.restore();
}

/**
 * Persian Onager (گورخر ایرانی) for Stage 0 Prologue hunt, rendered from onager_atlas.png.
 * When snared by the Kamand, draws a taut golden lasso cord toward Rostam.
 */
export function drawPersianOnager(
  ctx: CanvasRenderingContext2D,
  onager: OnagerEntity,
  camX: number,
  t: number,
  roperScreen?: { x: number; y: number }
): void {
  const cx = Math.round(onager.x + onager.w / 2 - camX);
  const bottomY = Math.round(onager.y + onager.h);

  if (onager.state === 'snared' && roperScreen) {
    const neckX = cx - onager.facing * 6;
    const neckY = bottomY - 26;
    ctx.save();
    ctx.strokeStyle = '#d4a243';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(roperScreen.x, roperScreen.y);
    ctx.quadraticCurveTo(
      (roperScreen.x + neckX) * 0.5,
      Math.max(roperScreen.y, neckY) + 8,
      neckX,
      neckY
    );
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(4, 5, 10, 0.45)';
  ctx.fillRect(cx - 18, bottomY - 1, 36, 3);

  const atlas = getSpriteAtlas('/assets/sprites/onager_atlas.webp', false);
  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(onager.facing, 1);

  if (atlas.ready && atlas.image) {
    ctx.imageSmoothingEnabled = false;
    const col = selectOnagerCol(onager, t);
    ctx.drawImage(
      atlas.image,
      col * ONAGER_CELL_W,
      0,
      ONAGER_CELL_W,
      ONAGER_CELL_H,
      -ONAGER_ANCHOR_X,
      -ONAGER_GROUND_Y,
      ONAGER_CELL_W,
      ONAGER_CELL_H
    );
  } else {
    ctx.fillStyle = '#07080d';
    ctx.fillRect(-16, -26, 32, 22);
    ctx.fillStyle = '#c89e64';
    ctx.fillRect(-14, -24, 28, 16);
  }
  ctx.restore();
}

/**
 * Dry Reedbed Brushpile / Flint-Sparked Hearth (خاشاک و هیزم) for Prologue Section 3.
 */
export function drawBrushpile(
  ctx: CanvasRenderingContext2D,
  screenX: number,
  groundY: number,
  lit: boolean,
  nearPlayer: boolean,
  t: number
): void {
  const bx = Math.round(screenX);
  const by = Math.round(groundY);

  // Dark soil & river stones hearth ring
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bx - 16, by - 3, 32, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(bx - 14, by - 4, 6, 3);
  ctx.fillRect(bx - 4, by - 4, 7, 3);
  ctx.fillRect(bx + 6, by - 4, 7, 3);

  // Crossed dry reedwood & steppe timber logs
  ctx.fillStyle = '#3b2314';
  ctx.fillRect(bx - 12, by - 8, 24, 4);
  ctx.fillRect(bx - 9, by - 12, 18, 4);
  ctx.fillStyle = lit ? '#ea580c' : '#78350f';
  ctx.fillRect(bx - 7, by - 10, 14, 3);
  ctx.fillStyle = lit ? '#fde047' : '#a16207';
  ctx.fillRect(bx - 4, by - 13, 8, 2);

  if (lit) {
    // Wooden spit & warm roasting embers once kindled
    ctx.fillStyle = '#78350f';
    ctx.fillRect(bx - 16, by - 22, 2, 20);
    ctx.fillRect(bx + 14, by - 22, 2, 20);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(bx - 17, by - 18, 34, 2);
  } else if (nearPlayer) {
    const bob = Math.round(Math.sin(t * 7) * 2);
    const py = by - 30 + bob;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 13, 0.88)';
    ctx.fillRect(bx - 16, py - 9, 32, 12);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 16, py - 9, 32, 12);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[J/K]', bx, py);
    ctx.restore();
  }
}
