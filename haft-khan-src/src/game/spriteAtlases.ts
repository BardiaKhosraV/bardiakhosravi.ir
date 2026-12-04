import { OnagerEntity, PlayerEntity, ProjectileEntity, PrologueNpcEntity, RamGuardianEntity } from './types';
import { markTrackedAssetSettled, registerTrackedAsset } from './assetProgress';

export interface SpriteAtlasAssets {
  ready: boolean;
  image: HTMLImageElement | null;
  flashCanvas: HTMLCanvasElement | null;
}

const atlasCache = new Map<string, SpriteAtlasAssets>();
const loadStartedSet = new Set<string>();

function resolvePublicAsset(path: string): string {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

/**
 * Shared browser-safe PNG sprite atlas loader with optional #fff7ed hit-flash silhouette cache.
 */
export function getSpriteAtlas(url: string, withFlashCanvas: boolean = false): SpriteAtlasAssets {
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return { ready: false, image: null, flashCanvas: null };
  }

  let entry = atlasCache.get(url);
  if (!entry) {
    entry = { ready: false, image: null, flashCanvas: null };
    atlasCache.set(url, entry);
  }

  if (!loadStartedSet.has(url)) {
    loadStartedSet.add(url);
    registerTrackedAsset(url);
    const img = new Image();
    img.decoding = 'async';
    const commitLoaded = () => {
      let flashCanvas: HTMLCanvasElement | null = null;
      if (withFlashCanvas) {
        try {
          flashCanvas = document.createElement('canvas');
          flashCanvas.width = img.width;
          flashCanvas.height = img.height;
          const fctx = flashCanvas.getContext('2d');
          if (fctx) {
            fctx.imageSmoothingEnabled = false;
            fctx.drawImage(img, 0, 0);
            fctx.globalCompositeOperation = 'source-in';
            fctx.fillStyle = '#fff7ed';
            fctx.fillRect(0, 0, flashCanvas.width, flashCanvas.height);
          }
        } catch {
          flashCanvas = null;
        }
      }
      atlasCache.set(url, { ready: true, image: img, flashCanvas });
      markTrackedAssetSettled(url);
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(commitLoaded).catch(commitLoaded);
      } else {
        commitLoaded();
      }
    };
    img.onerror = () => {
      markTrackedAssetSettled(url);
    };
    img.src = resolvePublicAsset(url);
  }

  return atlasCache.get(url)!;
}

export function preloadAllGameAtlases(): void {
  getSpriteAtlas('/assets/sprites/shir_e_jiyan_atlas.webp', true);
  getSpriteAtlas('/assets/sprites/ram_guardian_atlas.webp', false);
  getSpriteAtlas('/assets/sprites/rostam_atlas.webp', true);
  getSpriteAtlas('/assets/sprites/rostam_mounted_atlas.webp', true);
  getSpriteAtlas('/assets/sprites/rakhsh_atlas.webp', true);
  getSpriteAtlas('/assets/sprites/rostam_sleep_atlas.webp', false);
  getSpriteAtlas('/assets/sprites/rostam_thirst_atlas.webp', true);
  getSpriteAtlas('/assets/props/oasis_spring_atlas.webp', false);
  getSpriteAtlas('/assets/sprites/projectiles_atlas.webp', false);
  getSpriteAtlas('/assets/sprites/zabol_npcs_atlas.webp', false);
  getSpriteAtlas('/assets/sprites/onager_atlas.webp', false);
}

// =============================================================================
// ROSTAM ON-FOOT ATLAS (126x84 per cell, anchor=(55, 78), 9 cols x 6 rows)
// =============================================================================
export const ROSTAM_CELL_W = 126;
export const ROSTAM_CELL_H = 84;
export const ROSTAM_ANCHOR_X = 55;
export const ROSTAM_GROUND_Y = 78;

export function selectRostamAnimFrame(
  p: PlayerEntity,
  t: number
): { row: number; col: number } {
  if (p.hp <= 0) {
    return { row: 5, col: 1 };
  }
  if (p.hitFlashTimer > 0) {
    return { row: 5, col: 0 };
  }
  // Hit 1 -> 0..2 (Cross), Hit 2 -> 3..5 (Low Forehand), Hit 3 Finisher -> 6..8 (Overhead Crescent Slam)
  const comboBase = p.attackCombo === 1 ? 0 : p.attackCombo === 2 ? 3 : 6;
  if (p.attackPhase === 'windup') {
    return { row: 3, col: comboBase };
  }
  if (p.attackPhase === 'active') {
    return { row: 3, col: comboBase + 1 };
  }
  if (p.attackPhase === 'recovery') {
    return { row: 3, col: comboBase + 2 };
  }
  if (p.mythicCastTimer > 0 && p.grounded) {
    return { row: 4, col: Math.floor(t * 10) % 3 };
  }
  if (!p.grounded) {
    if (p.plunging) {
      return { row: 2, col: 2 };
    }
    return { row: 2, col: p.vy < 0 ? 0 : 1 };
  }
  if (Math.abs(p.vx) > 15) {
    return { row: 1, col: Math.floor(p.walkDist) % 6 };
  }
  const rate = p.furyTimer > 0 ? 6.0 : 3.0;
  return { row: 0, col: Math.floor(t * rate) % 4 };
}

// =============================================================================
// MOUNTED ROSTAM ON RAKHSH ATLAS (146x92 per cell, anchor=(72, 85), 6 cols x 4 rows)
// =============================================================================
export const ROSTAM_MOUNTED_CELL_W = 146;
export const ROSTAM_MOUNTED_CELL_H = 92;
export const ROSTAM_MOUNTED_ANCHOR_X = 72;
export const ROSTAM_MOUNTED_GROUND_Y = 85;

export function selectMountedRostamAnimFrame(
  p: PlayerEntity,
  t: number
): { row: number; col: number } {
  if (p.hp <= 0) {
    return { row: 3, col: 4 };
  }
  if (p.hitFlashTimer > 0) {
    return { row: 3, col: 3 };
  }
  if (p.attackPhase === 'windup') {
    return { row: 2, col: 1 };
  }
  if (p.attackPhase === 'active') {
    return { row: 2, col: p.attackCombo === 0 ? 3 : 2 };
  }
  if (p.attackPhase === 'recovery') {
    return { row: 2, col: 4 };
  }
  if (p.mythicCastTimer > 0) {
    const step = Math.min(2, Math.floor(((0.36 - Math.min(0.36, p.mythicCastTimer)) / 0.36) * 3));
    return { row: 3, col: step };
  }
  if (!p.grounded) {
    return { row: 1, col: p.vy < 0 ? 4 : 5 };
  }
  if (Math.abs(p.vx) > 15) {
    return { row: 1, col: Math.floor(p.walkDist) % 4 };
  }
  return { row: 0, col: Math.floor(t * 3.5) % 3 };
}

// =============================================================================
// RAKHSH ATLAS (104x84 per cell, anchor=(52, 79), 4 cols x 4 rows)
// Row 0: Idle | Row 1: Gallop | Row 2: Hooves Rear & Smash | Row 3: Dodge Vault & Keen-Teeth Bite
// =============================================================================
export const RAKHSH_CELL_W = 104;
export const RAKHSH_CELL_H = 84;
export const RAKHSH_ANCHOR_X = 52;
export const RAKHSH_GROUND_Y = 79;

export function selectRakhshAnimFrame(
  t: number,
  galloping: boolean,
  hero?: PlayerEntity
): { row: number; col: number } {
  if (hero) {
    if (hero.hitFlashTimer > 0) {
      return { row: 2, col: 0 };
    }
    if (hero.attackPhase === 'windup') {
      return { row: 2, col: hero.attackTimer > 0.08 ? 0 : 1 };
    }
    if (hero.attackPhase === 'active') {
      return { row: 2, col: 2 };
    }
    if (hero.attackPhase === 'recovery') {
      return { row: 2, col: 3 };
    }
    if (hero.bitePhase === 'windup') {
      return { row: 3, col: 1 };
    }
    if (hero.bitePhase === 'active') {
      return { row: 3, col: 2 };
    }
    if (hero.bitePhase === 'recovery') {
      return { row: 3, col: 3 };
    }
    if ((hero.dodgeTimer ?? 0) > 0 || !hero.grounded) {
      return { row: 3, col: 0 };
    }
    if (Math.abs(hero.vx) > 15) {
      return { row: 1, col: Math.floor(hero.walkDist * 1.4) % 4 };
    }
    return { row: 0, col: Math.floor(t * 2.8) % 4 };
  }
  if (galloping) {
    return { row: 1, col: Math.floor(t * 12) % 4 };
  }
  return { row: 0, col: Math.floor(t * 2.8) % 4 };
}

// =============================================================================
// SLEEPING & DAWN ROSTAM ATLAS (96x74 per cell, anchor=(48, 70), 4 cols x 1 row)
// Col 0: Deep Sleep | Col 1: Stirred Gripping Mace | Col 2: Dawn Reproach | Col 3: Grooming Rakhsh
// =============================================================================
export const ROSTAM_SLEEP_CELL_W = 96;
export const ROSTAM_SLEEP_CELL_H = 74;
export const ROSTAM_SLEEP_ANCHOR_X = 48;
export const ROSTAM_SLEEP_GROUND_Y = 70;

export type RostamSleepPose = 'sleep' | 'stir' | 'reproach' | 'groom';

export function selectRostamSleepCol(pose: RostamSleepPose): number {
  switch (pose) {
    case 'stir':
      return 1;
    case 'reproach':
      return 2;
    case 'groom':
      return 3;
    default:
      return 0;
  }
}

// =============================================================================
// KHAN II EXCLUSIVE DESERT / OASIS / ARCHERY ATLAS (96x78 per cell, anchor=(46, 74), 4 cols x 2 rows)
// Standard movement, idle, jump & dodge use rostam_atlas.webp for silky 6-frame animation.
// Row 0: Kneeling Prayer, Parched Sand Collapse, Oasis Wash Scoop (A), Oasis Water Splash (B)
// Row 1: 4-Frame Kneeling Persian Bow Sequence — Nock, Full Draw, Arrow Release, Follow-Through
// =============================================================================
export const ROSTAM_THIRST_CELL_W = 96;
export const ROSTAM_THIRST_CELL_H = 78;
export const ROSTAM_THIRST_ANCHOR_X = 46;
export const ROSTAM_THIRST_GROUND_Y = 74;

export type RostamThirstPose =
  | 'prayer'
  | 'collapsed'
  | 'wash_a'
  | 'wash_b'
  | 'bow_nock'
  | 'bow_draw'
  | 'bow_release'
  | 'bow_follow';

export function selectRostamThirstFrame(pose: RostamThirstPose): { row: number; col: number } {
  switch (pose) {
    case 'prayer':
      return { row: 0, col: 0 };
    case 'collapsed':
      return { row: 0, col: 1 };
    case 'wash_a':
      return { row: 0, col: 2 };
    case 'wash_b':
      return { row: 0, col: 3 };
    case 'bow_nock':
      return { row: 1, col: 0 };
    case 'bow_draw':
      return { row: 1, col: 1 };
    case 'bow_release':
      return { row: 1, col: 2 };
    case 'bow_follow':
      return { row: 1, col: 3 };
  }
}

// =============================================================================
// KHAN II OASIS SPRING & DESERT CAIRN ATLAS (128x116 per cell, anchor=(64, 112), 2 cols x 1 row)
// Col 0: Lush Turquoise Oasis Spring Pool | Col 1: Sun-Bleached Skull Cairn
// =============================================================================
export const OASIS_PROP_CELL_W = 128;
export const OASIS_PROP_CELL_H = 116;
export const OASIS_PROP_ANCHOR_X = 64;
export const OASIS_PROP_GROUND_Y = 112;

// =============================================================================
// MYSTICAL RAM GUARDIAN ATLAS (88x68 per cell, anchor=(44, 62), 4 cols x 6 rows)
// =============================================================================
export const RAM_CELL_W = 88;
export const RAM_CELL_H = 68;
export const RAM_ANCHOR_X = 44;
export const RAM_GROUND_Y = 62;

export function selectRamAnimFrame(ram: RamGuardianEntity, t: number): { row: number; col: number } {
  const time = ram.animTime > 0 ? ram.animTime : t;
  switch (ram.state) {
    case 'walk':
      return { row: 1, col: Math.floor(time * 6.8) % 4 };
    case 'look_back':
      return { row: 2, col: Math.floor(time * 2.5) % 2 };
    case 'leap':
      return { row: 3, col: ram.vy < 0 ? 0 : 1 };
    case 'cry':
      return { row: 4, col: Math.floor(time * 5) % 2 };
    case 'charge':
      return { row: 5, col: Math.floor(time * 9) % 2 };
    default:
      return { row: 0, col: Math.floor(time * 2.6) % 3 };
  }
}

// =============================================================================
// PROJECTILES ATLAS (24x24 per cell, 2 cols x 7 rows)
// =============================================================================
export const PROJ_CELL_SIZE = 24;

export function selectProjectileAtlasCell(
  kind: ProjectileEntity['kind'],
  t: number
): { row: number; col: number } | null {
  const col = Math.floor(t * 10) % 2;
  switch (kind) {
    case 'arrow':
      return { row: 0, col };
    case 'sun_orb':
      return { row: 1, col };
    case 'dragon_flame':
      return { row: 2, col };
    case 'hex_goblet':
      return { row: 3, col };
    case 'millstone':
      return { row: 4, col };
    case 'shockwave':
      return { row: 5, col };
    case 'kamand_rope':
      return { row: 6, col };
    default:
      return null;
  }
}

// =============================================================================
// ZABOLESTAN NPC ATLAS (52x74 per cell, anchor=(24, 70), 4 cols x 1 row)
// Col 0: Zal arm raised blessing, Col 1: Zal solemn bowed
// Col 2: Rudabeh weeping wiping tears, Col 3: Rudabeh reaching forward
// =============================================================================
export const ZABOL_NPC_CELL_W = 52;
export const ZABOL_NPC_CELL_H = 74;
export const ZABOL_NPC_ANCHOR_X = 24;
export const ZABOL_NPC_GROUND_Y = 70;

export function selectZabolNpcCol(npc: PrologueNpcEntity, t: number): number {
  if (npc.id === 'zal') {
    return npc.state === 'blessing' || npc.talked
      ? Math.floor(t * 2.2) % 2 === 0 ? 0 : 1
      : 1;
  }
  return npc.state === 'weeping' || npc.talked
    ? Math.floor(t * 2.5) % 2 === 0 ? 2 : 3
    : 2;
}

// =============================================================================
// PERSIAN ONAGER (GOR-E KHAR) ATLAS (88x52 per cell, anchor=(38, 48), 5 cols x 1 row)
// Col 0: Idle, Cols 1..3: Gallop loop, Col 4: Snared pull-back with rope
// =============================================================================
export const ONAGER_CELL_W = 88;
export const ONAGER_CELL_H = 52;
export const ONAGER_ANCHOR_X = 38;
export const ONAGER_GROUND_Y = 48;

export function selectOnagerCol(onager: OnagerEntity, t: number): number {
  if (onager.state === 'snared') {
    return 4;
  }
  if (onager.state === 'run') {
    const step = Math.floor((onager.animTime > 0 ? onager.animTime : t) * 10) % 3;
    return 1 + step;
  }
  return 0;
}
