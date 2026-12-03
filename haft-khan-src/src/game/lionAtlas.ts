import { BossEntity } from './types';
import { GROUND_Y } from './levels';
import { getSpriteAtlas, SpriteAtlasAssets } from './spriteAtlases';

export type LionAnimName = 'idle' | 'move' | 'windup' | 'attack' | 'roar' | 'hit' | 'death';

export interface LionAnimDef {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

export const LION_CELL_W = 96;
export const LION_CELL_H = 64;
export const LION_ANCHOR_X = 48;
export const LION_GROUND_Y = 61;

export const LION_ANIMS: Record<LionAnimName, LionAnimDef> = {
  idle: { row: 0, frames: 3, fps: 4.5, loop: true },
  move: { row: 1, frames: 3, fps: 7.5, loop: true },
  windup: { row: 2, frames: 2, fps: 6, loop: true },
  attack: { row: 3, frames: 3, fps: 8, loop: false },
  roar: { row: 4, frames: 2, fps: 6, loop: true },
  hit: { row: 5, frames: 2, fps: 8, loop: false },
  death: { row: 6, frames: 2, fps: 4, loop: false },
};

export type LionAtlasAssets = SpriteAtlasAssets;

export function getShirEJiyanAtlas(): LionAtlasAssets {
  return getSpriteAtlas('/assets/sprites/shir_e_jiyan_atlas.webp', true);
}

/**
 * Maps Shir-e Jiyan's live engine state to the corresponding Sprite Atlas row & frame index.
 */
export function selectLionAnimFrame(
  b: BossEntity,
  t: number,
  isSpeakingIntro: boolean = false
): { anim: LionAnimName; row: number; col: number } {
  const time = b.animTime > 0 ? b.animTime : t;

  if (b.state === 'ko') {
    // 0.65s ko timer counts down: first ~0.22s kneel slump, then flat collapse
    const col = b.stateTimer > 0.43 ? 0 : 1;
    return { anim: 'death', row: LION_ANIMS.death.row, col };
  }

  if (b.hitFlashTimer > 0 || (b.hitReactTimer > 0 && b.state !== 'active') || b.state === 'stunned') {
    const col = b.hitReactTimer > 0.16 || b.hitFlashTimer > 0 ? 0 : 1;
    return { anim: 'hit', row: LION_ANIMS.hit.row, col };
  }

  if (b.state === 'windup') {
    if (b.attackPattern === 1 || b.attackPattern === 2) {
      const def = LION_ANIMS.roar;
      const col = Math.floor(time * def.fps) % def.frames;
      return { anim: 'roar', row: def.row, col };
    }
    const def = LION_ANIMS.windup;
    // Shift into deeper crouched snarl in second half of 0.52s windup
    const col = b.stateTimer < 0.26 ? 1 : 0;
    return { anim: 'windup', row: def.row, col };
  }

  if (b.state === 'active') {
    if (b.attackPattern === 1) {
      return { anim: 'roar', row: LION_ANIMS.roar.row, col: 1 };
    }
    if (b.attackPattern === 2) {
      const col = b.stateTimer > 0.18 ? 1 : 2;
      return { anim: 'attack', row: LION_ANIMS.attack.row, col };
    }
    // Pounce & claw slash progression across 0.42s active lunge
    const col = b.stateTimer > 0.28 ? 0 : b.stateTimer > 0.12 ? 1 : 2;
    return { anim: 'attack', row: LION_ANIMS.attack.row, col };
  }

  if (isSpeakingIntro) {
    const def = LION_ANIMS.roar;
    const col = Math.floor(time * def.fps) % def.frames;
    return { anim: 'roar', row: def.row, col };
  }

  if (b.y + b.h < GROUND_Y - 3) {
    return { anim: 'move', row: LION_ANIMS.move.row, col: 2 };
  }

  if (Math.abs(b.vx) > 8) {
    const def = LION_ANIMS.move;
    const col = Math.floor(time * 6) % 2; // smooth walk/run stride cycle
    return { anim: 'move', row: def.row, col };
  }

  // Living breathing idle cycle: 0 -> 1 -> 2 -> 1
  const seq = [0, 1, 2, 1];
  const idx = Math.floor(time * LION_ANIMS.idle.fps) % seq.length;
  return { anim: 'idle', row: LION_ANIMS.idle.row, col: seq[idx] };
}
