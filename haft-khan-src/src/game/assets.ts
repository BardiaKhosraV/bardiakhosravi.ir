import { EnemyEntity } from './types';
import { markTrackedAssetSettled, registerTrackedAsset } from './assetProgress';

export interface SpriteSheetAsset {
  ready: boolean;
  image: HTMLImageElement | null;
  flashCanvas: HTMLCanvasElement | null;
}

export interface WorldPixelAssets {
  floorTiles: HTMLImageElement | null;
  otherTiles: HTMLImageElement | null;
  decorProps: HTMLImageElement | null;
  torchSheet: HTMLImageElement | null;
  campfireSheet: HTMLImageElement | null;
  portalSheet: HTMLImageElement | null;
  forestSilhouette: HTMLImageElement | null;
}

export const BLOOD_MONSTER_CELL_W = 56;
export const BLOOD_MONSTER_CELL_H = 36;
export const BLOOD_MONSTER_ANCHOR_X = 20;
export const BLOOD_MONSTER_GROUND_Y = 34;

let bloodMonsterCache: SpriteSheetAsset | null = null;
let bloodMonsterLoading = false;

const worldCache: WorldPixelAssets = {
  floorTiles: null,
  otherTiles: null,
  decorProps: null,
  torchSheet: null,
  campfireSheet: null,
  portalSheet: null,
  forestSilhouette: null,
};
let worldLoading = false;

function buildFlashCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  } catch {
    return null;
  }
}

function resolvePublicAsset(path: string): string {
  const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}

function loadRawImage(src: string, onLoad: (img: HTMLImageElement) => void): void {
  if (typeof Image === 'undefined') return;
  registerTrackedAsset(src);
  const img = new Image();
  img.decoding = 'async';
  const finish = (ok: boolean) => {
    if (ok) onLoad(img);
    markTrackedAssetSettled(src);
  };
  img.onload = () => {
    if (typeof img.decode === 'function') {
      img.decode().then(() => finish(true)).catch(() => finish(true));
    } else {
      finish(true);
    }
  };
  img.onerror = () => finish(false);
  img.src = resolvePublicAsset(src);
}

/** Lazily loads and caches the packed Blood Monster_A sprite sheet & hit-flash mask. */
export function getBloodMonsterAssets(): SpriteSheetAsset {
  if (typeof Image === 'undefined' || typeof document === 'undefined') {
    return { ready: false, image: null, flashCanvas: null };
  }
  if (!bloodMonsterCache) {
    bloodMonsterCache = { ready: false, image: null, flashCanvas: null };
  }
  if (!bloodMonsterLoading) {
    bloodMonsterLoading = true;
    loadRawImage('/assets/sprites/blood_monster_atlas.webp', (img) => {
      bloodMonsterCache = {
        ready: true,
        image: img,
        flashCanvas: buildFlashCanvas(img),
      };
    });
  }
  return bloodMonsterCache;
}

/** Lazily loads curated platformer tile, prop, campfire, torch, portal, and forest sheets. */
export function getWorldAssets(): WorldPixelAssets {
  if (typeof Image === 'undefined') return worldCache;
  if (!worldLoading) {
    worldLoading = true;
    loadRawImage('/assets/tiles/floor_tiles.webp', (img) => { worldCache.floorTiles = img; });
    loadRawImage('/assets/tiles/other_tiles.webp', (img) => { worldCache.otherTiles = img; });
    loadRawImage('/assets/tiles/decor_props.webp', (img) => { worldCache.decorProps = img; });
    loadRawImage('/assets/props/torch_sheet.webp', (img) => { worldCache.torchSheet = img; });
    loadRawImage('/assets/props/campfire_sheet.webp', (img) => { worldCache.campfireSheet = img; });
    loadRawImage('/assets/props/portal_sheet.webp', (img) => { worldCache.portalSheet = img; });
    loadRawImage('/assets/bg/forest_silhouette.webp', (img) => { worldCache.forestSilhouette = img; });
  }
  return worldCache;
}

/** Preloads all sprite & environment sheets cleanly on app mount. */
export function preloadGameAssets(): void {
  getBloodMonsterAssets();
  getWorldAssets();
}

/** Maps a prowler enemy's state & timer onto Blood Monster_A's 8x6 animation atlas. */
export function selectBloodMonsterFrame(e: EnemyEntity, t: number): { row: number; col: number } {
  if (e.state === 'ko') {
    // 0.38s ko timer counts down: progress across 4 death frames (row 5)
    const progress = Math.max(0, Math.min(0.999, 1 - e.stateTimer / 0.38));
    return { row: 5, col: Math.floor(progress * 4) };
  }
  if (e.hitFlashTimer > 0 || e.state === 'stunned') {
    const col = e.hitFlashTimer > 0 ? 1 : Math.floor(t * 7 + e.id) % 4;
    return { row: 4, col };
  }
  if (e.state === 'windup') {
    // Windup raises claws (row 2, frames 0..3 over 0.32s)
    const progress = Math.max(0, Math.min(0.999, 1 - e.stateTimer / 0.32));
    return { row: 2, col: Math.floor(progress * 4) };
  }
  if (e.state === 'active') {
    // Slash follow-through with dramatic bone-white arc (row 2, frames 4..7)
    const progress = Math.max(0, Math.min(0.999, 1 - e.stateTimer / 0.18));
    return { row: 2, col: 4 + Math.floor(progress * 4) };
  }
  if (Math.abs(e.vx) > 6) {
    return { row: 1, col: Math.floor(t * 10 + e.id) % 8 };
  }
  return { row: 0, col: Math.floor(t * 6 + e.id) % 6 };
}
