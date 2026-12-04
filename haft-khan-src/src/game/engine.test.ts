import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from './engine';
import { LEVELS, generateKhanInstance } from './levels';
import { RELICS } from './relics';
import { BOSS_INTRO_DIALOGUES } from './dialogues';
import { LION_ANIMS, selectLionAnimFrame } from './lionAtlas';
import { selectBloodMonsterFrame } from './assets';
import {
  selectMountedRostamAnimFrame,
  selectProjectileAtlasCell,
  selectRakhshAnimFrame,
  selectRamAnimFrame,
  selectRostamAnimFrame,
  selectRostamSleepCol,
  selectRostamThirstFrame,
} from './spriteAtlases';
import { InputState } from './types';
import { KHAN2_OASIS_TRIGGER_X } from './engine';

function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    jumpJustReleased: false,
    attackJustPressed: false,
    mythicJustPressed: false,
    flaskJustPressed: false,
    pauseJustPressed: false,
  };
}

/**
 * The engine holds the battlefield still while a story dialogue is open
 * (so the player can read/listen without being hit). Gameplay-simulating
 * tests must click through the opening dialogue(s) first, like a player would.
 */
function drainDialogues(engine: GameEngine): void {
  let guard = 0;
  while ((engine.activeDialogue !== null || engine.dialogueQueue.length > 0) && guard < 32) {
    engine.dismissDialogue();
    guard += 1;
  }
}

test('Prologue Stage 0 + all 7 Khans of Rostam have unique mechanics, bosses, verbatim verses, and dialogues', () => {
  assert.equal(LEVELS.length, 8);
  assert.equal(LEVELS[0].khanNumber, 0);
  assert.equal(LEVELS[0].mechanicId, 'zabol_hunt');

  const khans = LEVELS.slice(1);
  const mechanics = new Set(khans.map((l) => l.mechanicId));
  const bosses = new Set(khans.map((l) => l.boss.id));
  assert.equal(mechanics.size, 7);
  assert.equal(bosses.size, 7);

  for (const lvl of khans) {
    assert.ok(lvl.persianTitle.length > 3);
    assert.ok(lvl.persianMesra1.length > 5);
    assert.ok(lvl.persianMesra2.length > 5);
    assert.ok(lvl.boss.persianName.length > 2);
    const dlg = BOSS_INTRO_DIALOGUES[lvl.boss.id];
    assert.ok(dlg && dlg.length >= 2, `Boss ${lvl.boss.id} must have confrontation dialogue`);
    assert.equal(dlg[0].isRostam, false);
    assert.equal(dlg[1].isRostam, true);
  }
});

test('dt clamping prevents large time jumps and player survives idle start', () => {
  const engine = new GameEngine();
  engine.startNewRun(0, 424242);
  drainDialogues(engine);
  const startHp = engine.player.hp;
  engine.step(2.0, emptyInput());
  assert.equal(engine.stageTime, 0.05);
  for (let i = 0; i < 100; i++) {
    engine.step(0.05, emptyInput());
  }
  assert.equal(engine.player.hp, startHp);
  assert.equal(engine.state, 'playing');
});

test('jump buffering, variable jump cut, and Hooves of Rakhsh roguelike double jump work', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 424242);
  engine.selectRelic('hooves_of_rakhsh');
  engine.loadStage(1, true, true);
  drainDialogues(engine);
  assert.equal(engine.player.grounded, true);
  assert.equal(engine.player.maxAirJumps, 1);

  const jumpIn = emptyInput();
  jumpIn.jumpHeld = true;
  jumpIn.jumpJustPressed = true;
  engine.step(0.016, jumpIn);
  assert.equal(engine.player.grounded, false);
  assert.ok(engine.player.vy < -200);

  // Mid-air second jump via roguelike relic
  engine.step(0.05, emptyInput());
  engine.step(0.016, jumpIn);
  assert.equal(engine.player.airJumpsLeft, 0);
  assert.ok(engine.player.vy < -200);
});

test('Pomegranate Blood Flask [Q] heals Rostam and spawns lore-accurate bark', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 424242);
  drainDialogues(engine);
  engine.player.hp = 3;
  const startFlasks = engine.player.flasks;

  const flaskIn = emptyInput();
  flaskIn.flaskJustPressed = true;
  engine.step(0.016, flaskIn);

  assert.equal(engine.player.hp, 5);
  assert.equal(engine.player.flasks, startFlasks - 1);
  assert.ok(engine.floatingBarks.length > 0, 'drinking flask should trigger Rostam bark');
});

test('roguelike boss defeat opens Simorgh Relic Altar and advances run preserving relics', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 777777);
  engine.bossArenaLocked = true;

  engine.damageBoss(999);
  assert.equal(engine.boss.state, 'ko');

  // Khan I plays a 6.6s Dawn Cutscene before opening the Simorgh Relic Altar
  for (let i = 0; i < 140; i++) {
    engine.step(0.05, emptyInput());
  }

  // Should present 3 randomized Shahnameh Relics before Khan II
  assert.equal(engine.pendingRelicChoices.length, 3);
  assert.equal(engine.state, 'playing');

  const chosen = engine.pendingRelicChoices[0];
  engine.selectRelic(chosen.id);
  assert.equal(engine.khanIndex, 2, 'selecting a relic advances to Khan II');
  assert.ok(engine.hasRelic(chosen.id), 'chosen relic persists in run');
  assert.equal(engine.pendingRelicChoices.length, 0);
  assert.ok(RELICS.length >= 9);
});

test('entering Boss Arena triggers lore-accurate Boss & Rostam confrontation dialogue', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 123456);
  engine.player.x = engine.level.bossArenaX + 50;
  engine.step(0.016, emptyInput());

  assert.equal(engine.bossArenaLocked, true);
  assert.ok(engine.activeDialogue !== null);
  assert.equal(engine.activeDialogue?.isRostam, false);
  engine.dismissDialogue();
  assert.equal(engine.activeDialogue?.isRostam, true);
});

test('Shir-e Jiyan Sprite Atlas animation selector maps all core states cleanly', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 123456);
  const lion = engine.boss;
  assert.equal(lion.id, 'shir_e_jiyan');

  // Idle
  lion.state = 'idle';
  lion.vx = 0;
  assert.equal(selectLionAnimFrame(lion, 0).anim, 'idle');

  // Move (stalk/run)
  lion.vx = 60;
  assert.equal(selectLionAnimFrame(lion, 0.2).anim, 'move');
  lion.vx = 0;

  // Windup (pounce vs roar)
  lion.state = 'windup';
  lion.attackPattern = 0;
  assert.equal(selectLionAnimFrame(lion, 0.1).anim, 'windup');
  lion.attackPattern = 1;
  assert.equal(selectLionAnimFrame(lion, 0.1).anim, 'roar');

  // Attack (claw slash progression)
  lion.state = 'active';
  lion.attackPattern = 0;
  lion.stateTimer = 0.20;
  const atk = selectLionAnimFrame(lion, 0.1);
  assert.equal(atk.anim, 'attack');
  assert.equal(atk.col, 1);

  // Hit react
  lion.state = 'idle';
  engine.damageBoss(15);
  assert.ok(lion.hitReactTimer > 0);
  assert.equal(selectLionAnimFrame(lion, 0.1).anim, 'hit');

  // Death collapse progression
  engine.damageBoss(999);
  assert.equal(lion.state, 'ko');
  assert.deepEqual(selectLionAnimFrame(lion, 0.1), { anim: 'death', row: LION_ANIMS.death.row, col: 0 });
  lion.stateTimer = 0.2;
  assert.deepEqual(selectLionAnimFrame(lion, 0.5), { anim: 'death', row: LION_ANIMS.death.row, col: 1 });
});

test('Blood Monster_A prowler atlas selector maps idle, walk, windup, attack, hurt, and death', () => {
  const engine = new GameEngine();
  const prowlerStageIdx = LEVELS.findIndex((l) => l.enemies.some((e) => e.archetype === 'prowler'));
  assert.ok(prowlerStageIdx >= 0);
  engine.startNewRun(prowlerStageIdx, 123456);
  const prowler = engine.enemies.find((e) => e.archetype === 'prowler');
  assert.ok(prowler, 'Stage should contain a prowler enemy');

  prowler.state = 'patrol';
  prowler.vx = 0;
  assert.equal(selectBloodMonsterFrame(prowler, 0).row, 0);

  prowler.vx = 60;
  assert.equal(selectBloodMonsterFrame(prowler, 0.2).row, 1);

  prowler.state = 'windup';
  prowler.stateTimer = 0.28;
  assert.equal(selectBloodMonsterFrame(prowler, 0.2).row, 2);
  assert.ok(selectBloodMonsterFrame(prowler, 0.2).col < 4);

  prowler.state = 'active';
  prowler.stateTimer = 0.1;
  assert.equal(selectBloodMonsterFrame(prowler, 0.2).row, 2);
  assert.ok(selectBloodMonsterFrame(prowler, 0.2).col >= 4);

  prowler.hitFlashTimer = 0.05;
  assert.equal(selectBloodMonsterFrame(prowler, 0.2).row, 4);
  prowler.hitFlashTimer = 0;

  prowler.state = 'ko';
  prowler.stateTimer = 0.05;
  assert.equal(selectBloodMonsterFrame(prowler, 0.2).row, 5);
  assert.equal(selectBloodMonsterFrame(prowler, 0.2).col, 3);
});

test('Khan II: Thirst survival, scripted collapse & prayer, Ram tracking, Oasis wash, Bow hunt & Oath', () => {
  const engine = new GameEngine();
  engine.startNewRun(2, 123456);
  drainDialogues(engine);
  assert.equal(engine.level.mechanicId, 'oasis_spring');
  assert.equal(engine.level.noBoss, true);
  assert.equal(engine.enemies.length, 0, 'Khan II is a quiet survival breather with no enemies');
  assert.equal(engine.ram.active, false, 'Ram only appears after Collapse & Prayer');
  assert.equal(engine.khan2Phase, 'march');

  // 1. Parched March builds desertHeat -> crossing plateau triggers Scripted Collapse & Prayer
  const walkRight = { ...emptyInput(), right: true };
  engine.player.x = 560;
  for (let i = 0; i < 60; i++) engine.step(0.02, walkRight);
  assert.equal(engine.khan2Phase, 'collapse', 'Reaching heat exhaustion triggers Collapse & Prayer');
  assert.ok(engine.activeDialogue?.persianText.includes('دادگر'), 'Prayer dialogue plays on collapse');
  engine.dismissDialogue(); // let the prayer play out so the sim resumes

  // 2. Completing prayer reveals Celestial Ram & Mirage Tracks
  for (let i = 0; i < 75; i++) engine.step(0.05, emptyInput());
  assert.equal(engine.khan2Phase, 'track_ram');
  assert.equal(engine.ram.active, true, 'Celestial Ram materializes after prayer');
  assert.ok(engine.ramTracks.length > 0, 'Ram spawns glowing turquoise tracking footprints');
  engine.dismissDialogue(); // clear the Ram-reveal line

  // Staying on Ram trail cools heat; straying off trail spikes heat
  engine.player.x = engine.ram.x - 10;
  engine.player.desertHeat = 55;
  engine.step(0.05, emptyInput());
  assert.ok(engine.player.desertHeat < 55, 'Staying near Ram/trail cools desert heat');

  engine.player.x = 20;
  engine.ramTracks = [];
  engine.player.desertHeat = 20;
  for (let i = 0; i < 25; i++) engine.step(0.05, emptyInput());
  assert.ok(engine.player.desertHeat >= 35, 'Leaving Ram trail spikes mirage heat');

  // Pressing [K] reveals Mirage Tracks & solidifies Mirage bridges
  const firstMirage = engine.platforms.find((p) => p.kind === 'mirage')!;
  engine.player.spirit = 100;
  engine.triggerMythicMechanic();
  assert.equal(engine.isPlatformSolid(firstMirage), true);

  // 3. Reaching Oasis Spring cures thirst -> [J/K] washes Rakhsh -> Bow & Arrow hunts Meadow Onager -> Oath -> Relic Altar
  engine.player.x = KHAN2_OASIS_TRIGGER_X;
  engine.step(0.02, emptyInput());
  assert.equal(engine.khan2Phase, 'oasis_wash');
  assert.equal(engine.player.desertHeat, 0, 'Miraculous Oasis Spring completely cures thirst');
  engine.dismissDialogue(); // clear the oasis-arrival line

  engine.player.x = 3400; // beside the Oasis Spring & Rakhsh
  engine.step(0.016, { ...emptyInput(), attackJustPressed: true });
  assert.equal(engine.rakhshWashed, true, 'Washing Rakhsh at Oasis Spring succeeds');
  assert.equal(engine.khan2Phase, 'oasis_hunt');
  engine.dismissDialogue(); // clear the washed-Rakhsh line

  // Shoot Meadow Onager with Bow & Arrow [K]
  const onager = engine.onagers[0];
  onager.x = 3680; // KHAN2_OASIS_RAKHSH_X + 180
  engine.player.x = 3560;
  engine.player.facing = 1;
  engine.player.mythicCooldown = 0;
  engine.step(0.016, { ...emptyInput(), mythicJustPressed: true });
  for (let i = 0; i < 25; i++) engine.step(0.02, emptyInput());
  assert.equal(engine.onagerHunted, true, 'Bow arrow hunts the meadow Onager');
  assert.equal(engine.khan2Phase, 'oasis_oath', 'Oath to Rakhsh triggers after camp hunt');
  assert.ok(engine.activeDialogue?.persianText.includes('بپوی'));
  engine.dismissDialogue(); // clear the oath line so the vow timer can run

  for (let i = 0; i < 85; i++) engine.step(0.05, emptyInput());
  assert.equal(engine.pendingRelicChoices.length, 3, 'Khan II completion opens Simorgh Relic Altar before Khan III');
});

test('Upgraded sprite atlas selectors map all Rostam, Rakhsh, Ram Guardian, and Projectile states', () => {
  const engine = new GameEngine();
  engine.startNewRun(2, 123456);
  const p = engine.player;

  assert.equal(selectRostamAnimFrame(p, 0).row, 0);
  p.vx = 100;
  assert.equal(selectRostamAnimFrame(p, 0.2).row, 1);
  p.grounded = false;
  assert.equal(selectRostamAnimFrame(p, 0.2).row, 2);
  p.grounded = true;
  p.attackCombo = 1;
  p.attackPhase = 'active';
  assert.deepEqual(selectRostamAnimFrame(p, 0.2), { row: 3, col: 1 });
  p.attackCombo = 2;
  assert.deepEqual(selectRostamAnimFrame(p, 0.2), { row: 3, col: 4 });
  p.attackCombo = 0;
  assert.deepEqual(selectRostamAnimFrame(p, 0.2), { row: 3, col: 7 });
  p.attackPhase = 'none';
  p.vx = 0;
  p.mythicCastTimer = 0.25;
  assert.deepEqual(selectRostamAnimFrame(p, 0.2), { row: 4, col: 2 });
  p.mythicCastTimer = 0;
  p.hitFlashTimer = 0.05;
  assert.deepEqual(selectRostamAnimFrame(p, 0.2), { row: 5, col: 0 });
  p.hitFlashTimer = 0;

  // Mounted Rostam on Rakhsh atlas selector
  assert.equal(selectMountedRostamAnimFrame(p, 0).row, 0);
  p.vx = 140;
  assert.equal(selectMountedRostamAnimFrame(p, 0.2).row, 1);
  p.grounded = false;
  p.vy = -120;
  assert.deepEqual(selectMountedRostamAnimFrame(p, 0.2), { row: 1, col: 4 });
  p.grounded = true;
  p.attackPhase = 'active';
  p.attackCombo = 0;
  assert.deepEqual(selectMountedRostamAnimFrame(p, 0.2), { row: 2, col: 3 });
  p.attackPhase = 'none';
  p.mythicCastTimer = 0.1;
  assert.deepEqual(selectMountedRostamAnimFrame(p, 0.2), { row: 3, col: 2 });
  p.mythicCastTimer = 0;
  p.hp = 0;
  assert.deepEqual(selectMountedRostamAnimFrame(p, 0.2), { row: 3, col: 4 });
  p.hp = p.maxHp;

  assert.equal(selectRakhshAnimFrame(0.1, false).row, 0);
  assert.equal(selectRakhshAnimFrame(0.1, true).row, 1);

  p.attackPhase = 'windup';
  p.attackTimer = 0.04;
  assert.deepEqual(selectRakhshAnimFrame(0.1, false, p), { row: 2, col: 1 });
  p.attackPhase = 'active';
  assert.deepEqual(selectRakhshAnimFrame(0.1, false, p), { row: 2, col: 2 });
  p.attackPhase = 'none';
  p.dodgeTimer = 0.2;
  assert.deepEqual(selectRakhshAnimFrame(0.1, false, p), { row: 3, col: 0 });
  p.dodgeTimer = 0;
  p.bitePhase = 'active';
  assert.deepEqual(selectRakhshAnimFrame(0.1, false, p), { row: 3, col: 2 });
  p.bitePhase = 'none';

  assert.equal(selectRostamSleepCol('sleep'), 0);
  assert.equal(selectRostamSleepCol('stir'), 1);
  assert.equal(selectRostamSleepCol('reproach'), 2);
  assert.equal(selectRostamSleepCol('groom'), 3);

  assert.deepEqual(selectRostamThirstFrame('prayer'), { row: 0, col: 0 });
  assert.deepEqual(selectRostamThirstFrame('collapsed'), { row: 0, col: 1 });
  assert.deepEqual(selectRostamThirstFrame('wash_a'), { row: 0, col: 2 });
  assert.deepEqual(selectRostamThirstFrame('wash_b'), { row: 0, col: 3 });
  assert.deepEqual(selectRostamThirstFrame('bow_nock'), { row: 1, col: 0 });
  assert.deepEqual(selectRostamThirstFrame('bow_draw'), { row: 1, col: 1 });
  assert.deepEqual(selectRostamThirstFrame('bow_release'), { row: 1, col: 2 });
  assert.deepEqual(selectRostamThirstFrame('bow_follow'), { row: 1, col: 3 });

  const ram = engine.ram;
  ram.state = 'idle';
  assert.equal(selectRamAnimFrame(ram, 0.1).row, 0);
  ram.state = 'walk';
  assert.equal(selectRamAnimFrame(ram, 0.1).row, 1);
  ram.state = 'look_back';
  assert.equal(selectRamAnimFrame(ram, 0.1).row, 2);
  ram.state = 'leap';
  assert.equal(selectRamAnimFrame(ram, 0.1).row, 3);
  ram.state = 'cry';
  assert.equal(selectRamAnimFrame(ram, 0.1).row, 4);
  ram.state = 'charge';
  assert.equal(selectRamAnimFrame(ram, 0.1).row, 5);

  const kinds = ['arrow', 'sun_orb', 'dragon_flame', 'hex_goblet', 'millstone', 'shockwave', 'kamand_rope'] as const;
  kinds.forEach((k, idx) => {
    assert.deepEqual(selectProjectileAtlasCell(k, 0.15), { row: idx, col: 1 });
  });
  assert.equal(selectProjectileAtlasCell('rakhsh_summon', 0), null);
});

test('shield_guard enemy can be flanked, counter-hit in recovery, and guard-broken by repeated strikes', () => {
  const engine = new GameEngine();
  engine.startNewRun(3, 123456);
  drainDialogues(engine);
  const guard = engine.enemies.find((e) => e.archetype === 'shield_guard');
  assert.ok(guard, 'Khan III should include a shield_guard enemy');
  engine.enemies = [guard];
  guard.x = 780;
  guard.spawnX = 780;
  guard.minX = 700;
  guard.maxX = 880;
  guard.facing = -1;
  guard.state = 'patrol';
  guard.shieldBroken = false;
  guard.shieldHits = 0;

  // 1. Flanking behind shield_guard does not immediately snap his facing around; backstab deals damage
  const startHp = guard.hp;
  engine.player.x = 805;
  engine.player.facing = -1;
  const atk = emptyInput();
  atk.attackJustPressed = true;
  engine.step(0.016, atk);
  for (let i = 0; i < 6; i++) engine.step(0.016, emptyInput());
  assert.ok(guard.hp < startHp, 'Jumping behind shield_guard should allow landing a backstab before he pivots');

  // 2. Front strike hits while guard is lowered in recovery
  guard.facing = -1;
  guard.state = 'recovery';
  guard.stateTimer = 0.8;
  const hpBeforeRecoveryHit = guard.hp;
  engine.player.x = 755;
  engine.player.facing = 1;
  engine.player.attackPhase = 'none';
  engine.step(0.016, atk);
  for (let i = 0; i < 6; i++) engine.step(0.016, emptyInput());
  assert.ok(guard.hp < hpBeforeRecoveryHit, 'Attacking shield_guard during recovery should pierce lowered guard');

  // 3. Repeated front hits against raised shield shatter it on the 3rd strike
  guard.hp = 38;
  guard.facing = -1;
  guard.state = 'patrol';
  guard.stateTimer = 2.0;
  guard.shieldBroken = false;
  guard.shieldHits = 0;
  for (let hit = 0; hit < 3; hit++) {
    engine.player.x = 755;
    engine.player.vx = 0;
    engine.player.facing = 1;
    engine.player.attackPhase = 'none';
    engine.step(0.016, atk);
    for (let i = 0; i < 18; i++) engine.step(0.016, emptyInput());
  }
  assert.equal(guard.shieldBroken, true, '3 frontal hits should shatter the bronze shield');
});

test('Melee swing completes rapidly without stall, fury activates, and Khan difficulty escalates I -> VII', () => {
  const khan1 = new GameEngine();
  khan1.startNewRun(1, 777777);
  const khan3 = new GameEngine();
  khan3.startNewRun(3, 777777);
  drainDialogues(khan3);
  assert.equal(khan3.player.maxHp, 5);

  // Trigger swing on Rostam (Khan III) and step ~0.35s total -> enters active cleanly AND completes to 'none'
  const atk = emptyInput();
  atk.attackJustPressed = true;
  khan3.step(0.016, atk);
  assert.equal(khan3.player.attackPhase, 'windup');
  const seenPhases = new Set<string>();
  for (let i = 0; i < 20; i++) {
    khan3.step(0.016, emptyInput());
    seenPhases.add(khan3.player.attackPhase);
  }
  assert.equal(seenPhases.has('active'), true, 'Melee swing should cleanly enter active phase');
  assert.equal(khan3.player.attackPhase, 'none', 'Melee swing must complete well inside ~0.34s');

  // Short-tempered fury ignites when taking a hit
  khan3.damagePlayer(1, -80);
  assert.ok(khan3.player.furyTimer > 0, 'Damaged Rostam should enter short-tempered fury');

  // Escalation from Khan I/III -> Khan V -> Khan VII
  const khan5 = new GameEngine();
  khan5.startNewRun(5, 777777);
  const khan7 = new GameEngine();
  khan7.startNewRun(7, 777777);

  const avgEnemyHp = (eng: GameEngine) =>
    eng.enemies.reduce((s, e) => s + e.maxHp, 0) / Math.max(1, eng.enemies.length);

  assert.ok(khan5.boss.maxHp > khan1.boss.maxHp);
  assert.ok(khan7.boss.maxHp > khan5.boss.maxHp);
  assert.ok(avgEnemyHp(khan5) > avgEnemyHp(khan3));
  assert.ok(avgEnemyHp(khan7) > avgEnemyHp(khan5));
});

test('Expanded 14 relics, Blessing of Rudabeh revive, and Gorz of Fereydun 1-hit shield break work', () => {
  assert.equal(RELICS.length, 14);
  const engine = new GameEngine();
  engine.startNewRun(3, 123456);
  engine.selectRelic('tears_of_rudabeh');
  engine.selectRelic('gorz_of_fereydun');
  engine.loadStage(3, true, true);

  // Blessing of Rudabeh saves Rostam from lethal damage once per Khan
  engine.player.hp = 1;
  engine.damagePlayer(2, -80);
  assert.equal(engine.player.hp, 1);
  assert.equal(engine.player.usedRevive, true);
  assert.equal(engine.outcome, 'none');

  // Gorz of Fereydun shatters bronze shield in 1 hit
  drainDialogues(engine); // the reload queued a fresh opening couplet
  const guard = engine.enemies.find((e) => e.archetype === 'shield_guard');
  assert.ok(guard);
  guard.facing = -1;
  guard.state = 'patrol';
  guard.shieldBroken = false;
  guard.shieldHits = 0;
  engine.player.x = guard.x - 25;
  engine.player.facing = 1;
  engine.player.attackPhase = 'none';
  const atk = emptyInput();
  atk.attackJustPressed = true;
  engine.step(0.016, atk);
  for (let i = 0; i < 6; i++) engine.step(0.016, emptyInput());
  assert.equal(guard.shieldBroken, true);
});

test('Khan V Olad capture with Kamand, Khan VI tall barricade, and Khan VII Div-e Sepid Phase 2', () => {
  // Khan V: Olad capture when <= 35% HP
  const k5 = new GameEngine();
  k5.startNewRun(5, 123456);
  drainDialogues(k5);
  k5.bossArenaLocked = true;
  k5.boss.hp = Math.floor(k5.boss.maxHp * 0.3);
  k5.player.x = k5.boss.x - 45;
  k5.player.facing = 1;
  k5.player.spirit = 100;
  k5.triggerMythicMechanic();
  for (let i = 0; i < 20; i++) k5.step(0.02, emptyInput());
  assert.equal(k5.boss.state, 'ko');

  // Khan VI: tall barricade cannot be casually jumped over
  const k6 = new GameEngine();
  k6.startNewRun(6, 123456);
  const barricade = k6.platforms.find((p) => p.kind === 'barricade');
  assert.ok(barricade && barricade.h >= 120);

  // Khan VII: Div-e Sepid enters Phase 2 when the killing blow path drops HP to <= 50%
  const k7 = new GameEngine();
  k7.startNewRun(7, 123456);
  drainDialogues(k7);
  k7.bossArenaLocked = true;
  k7.boss.state = 'windup';
  k7.boss.stateTimer = 0.01;
  k7.damageBoss(Math.ceil(k7.boss.maxHp * 0.55), false, true);
  assert.equal(k7.boss.phase, 2);
  k7.step(0.02, emptyInput());
  assert.equal(k7.boss.phase, 2);
});

test('3-hit Gorz combo, mid-air Plunge shockwave, and Arzhang Iron Guard work', () => {
  const engine = new GameEngine();
  engine.startNewRun(6, 123456);
  drainDialogues(engine);
  engine.bossArenaLocked = true;
  assert.equal(engine.boss.id, 'arzhang');
  assert.equal(engine.boss.shielded, true);

  // Mid-air Down + Attack triggers plunge and spawns shockwaves on landing
  engine.player.grounded = false;
  engine.player.y = 140;
  const plungeIn = emptyInput();
  plungeIn.down = true;
  plungeIn.attackJustPressed = true;
  engine.step(0.016, plungeIn);
  assert.equal(engine.player.plunging, true);
  for (let i = 0; i < 30 && !engine.player.grounded; i++) engine.step(0.02, emptyInput());
  assert.equal(engine.player.plunging, false);
  const hasShockwave = engine.projectiles.some((pr) => pr.active && pr.fromPlayer && pr.kind === 'shockwave');
  assert.equal(hasShockwave, true);

  // [K] Zor-e Yazdani shatters Arzhang's Iron Guard
  engine.player.x = engine.boss.x - 60;
  engine.player.spirit = 100;
  engine.triggerMythicMechanic();
  assert.equal(engine.boss.shielded, false);
  assert.equal(engine.boss.state, 'stunned');
});

test('Khan II wide-pit Ram charge lands safely beyond quicksand, no bypass plank over the pit, and [K] unveils Div-e Sepid', () => {
  // 1. Khan II & Khan IV do not spawn a solid bypass plank overlapping the wide puzzle pits
  //    (Khan II quicksand 1560..1690 / Khan IV hex brazier 1300..1450)
  const k2 = new GameEngine();
  k2.startNewRun(2, 555555);
  const bypassK2 = k2.platforms.some(
    (pl) => pl.kind === 'oneway' && pl.x >= 1560 && pl.x <= 1690 && pl.y >= 170
  );
  assert.equal(bypassK2, false, 'Khan II wide quicksand pit should not get a solid bypass plank over the mirage gauntlet');

  const k4 = new GameEngine();
  k4.startNewRun(4, 555555);
  const bypassK4 = k4.platforms.some(
    (pl) => pl.kind === 'oneway' && pl.x >= 1300 && pl.x <= 1450 && pl.y >= 170
  );
  assert.equal(bypassK4, false, 'Khan IV third hex-brazier pit should not get a solid bypass plank over the 3rd glamour');

  // 2. Celestial Ram [K] charge carries it across the wide quicksand pit (1560..1690)
  //    and lands safely on the far shore (>= 1690)
  drainDialogues(k2);
  k2.khan2Phase = 'track_ram';
  k2.ram.active = true;
  k2.ram.x = 1550;
  k2.ram.state = 'idle';
  k2.player.x = 1530;
  k2.player.y = 150;
  k2.player.facing = 1;
  k2.player.spirit = 100;
  k2.triggerMythicMechanic(); // [K] Ram Charge
  for (let i = 0; i < 65; i++) k2.step(0.02, emptyInput());
  assert.ok(k2.ram.x >= 1690, `Expected Ram to clear the quicksand pit safely (>=1690), landed at ${k2.ram.x}`);

  // 3. Khan VII [K] Solar Crescent unveils Div-e Sepid reliably even without shockwave collision
  const k7 = new GameEngine();
  k7.startNewRun(7, 555555);
  drainDialogues(k7);
  k7.bossArenaLocked = true;
  k7.boss.veiled = true;
  k7.player.x = k7.level.bossArenaX + 40;
  k7.player.facing = -1;
  k7.player.spirit = 100;
  k7.triggerMythicMechanic();
  assert.equal(k7.boss.veiled, false);
});

test('Boss defeat immediately clears combat poses, plays KHAN1_DAWN_DIALOGUES[0], then transitions to grooming & Altar', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 777777);
  assert.ok(engine.activeDialogue, 'Intro/stage dialogue should be active before boss KO');

  // Simulate a fatal, armor-piercing blow landing mid-bite
  engine.player.bitePhase = 'active';
  engine.player.biteTimer = 0.2;
  engine.damageBoss(engine.boss.hp + 10, false, true);
  assert.equal(engine.outcome, 'stage_clear');
  assert.equal(engine.player.bitePhase, 'none', 'Mid-bite animation clears immediately for calm Dawn Cutscene');
  assert.equal(engine.player.attackPhase, 'none');
  assert.equal(engine.dawnCutscenePhase, 'reproach', 'Rostam wakes for Dawn Reproach');
  assert.ok(engine.activeDialogue?.persianText.includes('چرا مرا با خروش بیدار نکردی'), 'Reproach dialogue should start immediately');

  // Midway (~3.8s) through 6.6s Dawn Cutscene transitions cleanly to Grooming Rakhsh pose
  for (let i = 0; i < 76; i++) engine.step(0.05, emptyInput());
  assert.equal(engine.dawnCutscenePhase, 'groom', 'Awakened Rostam tends Rakhsh at dawn');
  assert.ok(engine.activeDialogue?.persianText.includes('تنِ رخش را پاک کرد'));

  // Finish outcome delay to open Simorgh Relic Altar
  for (let i = 0; i < 65; i++) engine.step(0.05, emptyInput());
  assert.equal(engine.pendingRelicChoices.length, 3);
  assert.equal(engine.dawnCutscenePhase, 'none');
});

test('Khan I: playable Rakhsh protects sleeping Rostam using Fore-Hooves Counter [J], Dodge [Shift], and Back-Bite [K]', () => {
  const engine = new GameEngine();
  engine.startNewRun(1, 777);
  drainDialogues(engine);
  assert.equal(engine.level.playableHero, 'rakhsh');
  assert.equal(engine.slumberHp, 3);
  assert.equal(engine.bossArenaLocked, true);
  assert.equal(engine.enemies.length, 0);

  // 1. Fore-Hooves Counter [J] shatters Shir-e Jiyan's windup lunge & knocks it back rightward
  const lion = engine.boss;
  lion.state = 'windup';
  lion.stateTimer = 0.4;
  lion.x = engine.player.x + 28;
  lion.facing = -1;
  const startLionHp = lion.hp;
  engine.step(0.016, { ...emptyInput(), attackJustPressed: true });
  for (let i = 0; i < 10; i++) engine.step(0.02, emptyInput());
  assert.equal(lion.state, 'stunned', 'Fore-Hooves smash counter-breaks Lion windup');
  assert.equal(lion.hp, startLionHp - 22, 'Counter-break deals bonus 22 damage');
  assert.ok((lion.backExposedTimer ?? 0) > 0, 'Counter-break exposes Lion back');
  // Let the fore-hooves swing finish (hit-stop steals a few sim frames) so the
  // next dodge press isn't dodge-cancel-locked inside the active hit frames.
  for (let i = 0; i < 30 && engine.player.attackPhase !== 'none'; i++) engine.step(0.02, emptyInput());

  // 2. Dodge Dash [Shift] past facing Lion exposes its back & Keen-Teeth Bite [K] lands critical 32 dmg
  lion.state = 'idle';
  lion.backExposedTimer = 0;
  lion.facing = -1;
  lion.x = 340;
  engine.player.x = 310;
  engine.player.facing = 1;
  engine.step(0.016, { ...emptyInput(), right: true, dodgeJustPressed: true });
  for (let i = 0; i < 10; i++) engine.step(0.02, { ...emptyInput(), right: true });
  assert.ok(engine.player.x > lion.x, 'Dodge carries Rakhsh cleanly past Shir-e Jiyan');
  assert.ok((lion.backExposedTimer ?? 0) > 0, 'Dodging behind Shir-e Jiyan exposes its back');

  engine.player.facing = -1;
  const hpBeforeBite = lion.hp;
  engine.step(0.016, { ...emptyInput(), mythicJustPressed: true });
  for (let i = 0; i < 12; i++) engine.step(0.02, emptyInput());
  assert.equal(hpBeforeBite - lion.hp, 32, 'Keen-Teeth Back-Bite renders Lion for 32 critical damage');

  // 3. Unblocked Lion lunge into Sleeping Rostam bed damages Slumber Shield
  lion.state = 'active';
  lion.stateTimer = 0.4;
  lion.x = 150;
  engine.player.x = 450;
  engine.step(0.016, emptyInput());
  assert.equal(engine.slumberHp, 2, 'Lion reaching Sleeping Rostam bed hits Slumber Shield');
});

test('Khan VII: millstone chute lobs a millstone that the Solar Crescent reflects', () => {
  const engine = new GameEngine();
  engine.startNewRun(7, 888);
  drainDialogues(engine);
  const chute = engine.props.find((p) => p.kind === 'millstone_chute')!;
  assert.ok(chute, 'Khan VII has millstone chutes');
  engine.enemies = [];
  engine.player.x = chute.x - 200;
  engine.player.facing = 1;
  const stand = emptyInput();
  let spawned = false;
  for (let i = 0; i < 160 && !spawned; i++) {
    engine.step(0.016, stand);
    spawned = engine.projectiles.some((pr) => pr.active && pr.kind === 'millstone' && !pr.fromPlayer);
  }
  assert.ok(spawned, 'chute lobs a millstone once Rostam is in range');

  engine.player.spirit = engine.player.maxSpirit;
  engine.player.mythicCooldown = 0;
  const mill = engine.projectiles.find((pr) => pr.active && pr.kind === 'millstone')!;
  mill.x = engine.player.x + 60;
  mill.y = engine.player.y + 10;
  engine.step(0.016, { ...emptyInput(), mythicJustPressed: true });
  assert.ok(mill.reflected && mill.fromPlayer, 'Solar Crescent reflects the millstone');
});

test('Khan layouts: every pit is crossable, and no two Khans share a pit rhythm', () => {
  const MAX_FREE_GAP = 100; // single jump ~113px reach, keep a >=30px takeoff window
  const rhythms = new Set<string>();
  const khans = LEVELS.slice(1);
  for (const lvl of khans) {
    const ground = lvl.platforms.filter((p) => p.kind === 'solid' && p.y === 232).sort((a, b) => a.x - b.x);
    const gaps: number[] = [];
    for (let i = 0; i < ground.length - 1; i++) {
      const from = ground[i].x + ground[i].w;
      const to = ground[i + 1].x;
      const gap = to - from;
      gaps.push(gap);
      const bridges = lvl.platforms.filter(
        (p) => (p.kind === 'oneway' || p.kind === 'mirage' || p.kind === 'glamour') && p.x < to && p.x + p.w > from
      );
      const gated = ['oasis_spring', 'tanbur_truth', 'kamand_lasso', 'babr_flame_ward'].includes(lvl.mechanicId);
      assert.ok(
        gap <= MAX_FREE_GAP || bridges.length > 0 || gated,
        `Khan ${lvl.khanNumber}: ${gap}px pit at ${from} has no bridge and no mechanic`
      );
    }
    rhythms.add(`${ground.length}:${gaps.join(',')}`);
  }
  assert.equal(rhythms.size, 7, 'each Khan has its own pit rhythm');
});

test('Enemies cannot spawn in or phase through barricades, and reflected millstones reset life', () => {
  // 1. No procedural seed places an enemy overlapping barricades (Khan VI)
  for (const seed of [101, 202, 777, 9999]) {
    const inst = generateKhanInstance(6, seed);
    const gates = inst.platforms.filter((p) => p.kind === 'reeds' || p.kind === 'barricade');
    for (const e of inst.enemies) {
      const hitGate = gates.some((g) => e.x + 20 > g.x && e.x < g.x + g.w);
      assert.equal(hitGate, false, `Enemy at ${e.x} should not overlap gate in Khan ${inst.khanNumber} seed ${seed}`);
    }
  }

  // 2. Late-caught millstone resets proj.life = 0 when reflected by Solar Crescent
  const k7 = new GameEngine();
  k7.startNewRun(7, 888);
  drainDialogues(k7);
  k7.enemies = [];
  k7.player.x = 700;
  k7.player.spirit = 100;
  k7.player.mythicCooldown = 0;
  k7.spawnProjectile({
    fromPlayer: false,
    kind: 'millstone',
    x: k7.player.x + 50,
    y: k7.player.y + 10,
    vx: -118,
    vy: 0,
    r: 10,
    damage: 1,
    maxLife: 3.2,
    color: '#e11d48',
  });
  const proj = k7.projectiles.find((pr) => pr.active && pr.kind === 'millstone')!;
  proj.life = 2.95; // nearly expired before parry
  k7.step(0.016, { ...emptyInput(), mythicJustPressed: true });
  assert.equal(proj.reflected, true);
  assert.ok(proj.life < 0.1, `Expected reflected millstone life to reset cleanly, got ${proj.life}`);
});

test('Stage 0 Prologue: Zabolestan farewells, Rakhsh gate mount, Kamand Onager hunt, campfire flint & Khan I transition', () => {
  const engine = new GameEngine();
  engine.startNewRun(0, 1389);
  drainDialogues(engine);
  assert.equal(engine.level.khanNumber, 0);
  assert.equal(engine.level.mechanicId, 'zabol_hunt');
  assert.equal(engine.prologuePhase, 'courtyard');
  assert.equal(engine.enemies.length, 0);
  assert.equal(engine.player.mountedTimer, 0);

  // 1. Walk past Zal and Rudabeh to trigger both Shahnameh farewells
  //    (click through each farewell line as a player would, so the march can continue)
  const rightWalk = { ...emptyInput(), right: true };
  for (let i = 0; i < 190; i++) {
    engine.step(0.02, rightWalk);
    if (engine.activeDialogue) engine.dismissDialogue();
  }
  const zal = engine.prologueNpcs.find((n) => n.id === 'zal')!;
  const rudabeh = engine.prologueNpcs.find((n) => n.id === 'rudabeh')!;
  assert.equal(zal.talked, true, 'Zal farewell dialogue triggered');
  assert.equal(rudabeh.talked, true, 'Rudabeh farewell dialogue triggered');
  assert.equal(engine.gateMounted, true, 'Reaching Zabol gate mounts Rakhsh');
  assert.ok((engine.player.mountedTimer ?? 0) > 0);
  assert.equal(engine.prologuePhase, 'hunt');

  // 2. Ride into steppe plain — cannot pass reedbed threshold until snaring an Onager
  for (let i = 0; i < 300; i++) {
    engine.step(0.03, rightWalk);
  }
  assert.ok(engine.player.x <= 1860, 'Zone 3 stays gated until an Onager is snared');

  // Position near an active Onager and cast Kamand with [J] or [K]
  const targetOnager = engine.onagers[0];
  targetOnager.x = 1200;
  targetOnager.state = 'run';
  engine.player.x = 1100;
  engine.player.facing = 1;
  engine.player.mythicCooldown = 0;
  engine.step(0.016, { ...emptyInput(), mythicJustPressed: true });
  for (let i = 0; i < 25; i++) {
    engine.step(0.02, emptyInput());
  }
  assert.equal(engine.onagerHunted, true, 'Kamand lasso snares fleeing Persian Onager');
  assert.equal(
    engine.onagers.some((o) => o.state === 'snared'),
    true,
    'At least one Persian Onager enters snared state'
  );

  // 3. Ride past x >= 1925 -> auto-dismount onto foot in Evening Reedbed Camp
  engine.player.x = 1900;
  for (let i = 0; i < 40; i++) {
    engine.step(0.02, rightWalk);
    if (engine.activeDialogue) engine.dismissDialogue();
  }
  assert.equal(engine.prologuePhase, 'camp');
  assert.equal(engine.player.mountedTimer, 0, 'Rostam dismounts upon entering the evening reedbed camp');

  // 4. Walk near dry brushpile (x=2070), strike flint [J], ignite campfire & transition directly to Khan I
  engine.player.x = 2050;
  engine.player.mythicCooldown = 0;
  engine.step(0.016, { ...emptyInput(), attackJustPressed: true });
  assert.equal(engine.fireLit, true, 'Arrowhead flint sparks the brushpile into a campfire');
  assert.equal(engine.prologuePhase, 'sleep_fade');

  for (let i = 0; i < 70; i++) {
    engine.step(0.05, emptyInput());
    if (engine.activeDialogue) engine.dismissDialogue();
  }
  assert.equal(engine.khanIndex, 1, 'Sleep transition enters Khan I');
  assert.equal(engine.level.khanNumber, 1);
  assert.equal(engine.pendingRelicChoices.length, 0, 'Prologue skips relic screen to sharpen horror contrast');
});

test('Refinements: Stage 0 courtyard stays peaceful, Khan II heat holds before fissure, and Oasis wash faces Rakhsh cleanly', () => {
  // 1. Stage 0 courtyard stays peaceful if player taps [J]
  const prologue = new GameEngine();
  prologue.startNewRun(0, 12345);
  drainDialogues(prologue);
  assert.equal(prologue.prologuePhase, 'courtyard');
  prologue.step(0.016, { ...emptyInput(), attackJustPressed: true });
  assert.equal(prologue.player.attackPhase, 'none', 'Gorz mace must not swing inside Zabolestan Courtyard');

  // 2. Khan II heat does not force collapse before passing crack x >= 460
  const khan2 = new GameEngine();
  khan2.startNewRun(2, 12345);
  drainDialogues(khan2);
  for (let i = 0; i < 400; i++) {
    khan2.step(0.05, emptyInput());
  }
  assert.equal(khan2.khan2Phase, 'march', 'Idle start before desert fissure should not auto-collapse at spawn');
  assert.ok(khan2.player.desertHeat <= 88, 'Early heat caps cleanly at 88 until crossing the canyon fissure');

  // 3. Khan II Oasis wash faces Rakhsh dynamically without mutating spirit
  khan2.khan2Phase = 'oasis_wash';
  khan2.player.x = 3540; // right of Rakhsh (KHAN2_OASIS_RAKHSH_X = 3500), beside the spring
  khan2.player.facing = 1;
  khan2.player.spirit = 50;
  khan2.step(0.016, { ...emptyInput(), mythicJustPressed: true });
  assert.equal(khan2.rakhshWashed, true);
  assert.equal(khan2.player.facing, -1, 'Rostam standing right of Rakhsh turns left to wash Rakhsh cleanly');
  assert.ok(
    khan2.player.spirit >= 50 && khan2.player.spirit < 55,
    'Oasis wash does not consume combat Spirit (-28)'
  );
});
