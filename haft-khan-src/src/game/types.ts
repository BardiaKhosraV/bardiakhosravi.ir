export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type MythicMechanicId =
  | 'zabol_hunt'       // Stage 0: Zabolestan farewell, Rakhsh gallop, Kamand Onager hunt & campfire sleep
  | 'rakhsh_charge'    // Khan I: Summon Rakhsh stampede across reedbeds
  | 'oasis_spring'     // Khan II: Ewe of Yazdan oasis aura — cools desert thirst & solidifies mirages
  | 'babr_flame_ward'  // Khan III: Babr-e Bayan flame-ward — dispels dragon shadow & blocks fire
  | 'tanbur_truth'     // Khan IV: Tanbur Chord of Yazdan — dispels Sorceress illusions & glamour traps
  | 'kamand_lasso'     // Khan V: 60-Coil Golden Kamand — grapples lanterns, pulls shields & snares Olad
  | 'gorz_quake'       // Khan VI: Zor-e Yazdani Earth-Slam — shatters demon barricades & flips shields
  | 'millstone_parry'; // Khan VII: Cavern Cleave & Millstone Parry — reflects boulders & pierces cavern dark

export type EnemyArchetype =
  | 'prowler'       // Ghoul of the Reeds: sinewy hunched stalker
  | 'archer'        // Hex-Acolyte: hooded censer-bowman kiter
  | 'lancer'        // Flagellant Spear-Div: horned line-of-sight charger
  | 'shield_guard'; // Iron-Caged Warden: armored bronze Sipar front-guard

export type BossId =
  | 'shir_e_jiyan'  // Khan 1: The Ferocious Lion
  | 'div_e_sarab'   // Khan 2: The Mirage Sand-Demon
  | 'azhdaha'       // Khan 3: The Great Dragon of Mazandaran
  | 'jadugar'       // Khan 4: The Sorceress of the Banquet
  | 'olad'          // Khan 5: Marzban Olad of the Sunless March
  | 'arzhang'       // Khan 6: Arzhang Div, Demon General
  | 'div_e_sepid';  // Khan 7: The White Demon of the Cavern

export type RelicId =
  | 'simorgh_feather'
  | 'wrath_of_sam'
  | 'hooves_of_rakhsh'
  | 'babr_scales'
  | 'atashkadeh_ember'
  | 'blood_of_div'
  | 'farr_izadi'
  | 'crown_of_kawus'
  | 'chalice_of_jamshid'
  | 'derafsh_kaviani'
  | 'arrow_of_arash'
  | 'tears_of_rudabeh'
  | 'sorush_whisper'
  | 'gorz_of_fereydun';

export interface RelicDef {
  id: RelicId;
  name: string;
  persianName: string;
  description: string;
  persianDescription: string;
  accent: string;
}

export interface DialogueEntry {
  speaker: string;
  persianSpeaker: string;
  isRostam: boolean;
  text: string;
  persianText: string;
  duration: number;
}

export interface FloatingBark {
  id: number;
  x: number;
  y: number;
  text: string;
  persianText: string;
  isRostam: boolean;
  life: number;
  maxLife: number;
}

export interface FloatingNumber {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  color: string;
  stroke: string;
  scale: number;
  life: number;
  maxLife: number;
  kind: 'damage' | 'crit' | 'heal' | 'break' | 'player_hurt';
}

export interface AfterimageGhost {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dodge' | 'mythic' | 'rakhsh' | 'lunge';
}

export interface PersianPalette {
  skyTop: string;
  skyBottom: string;
  cloudGold: string;
  rockPrimary: string;
  rockSecondary: string;
  rockHighlight: string;
  tileFill: string;
  tileTrim: string;
  tilePattern: string;
  foliage: string;
  accent: string;
  hazard: string;
}

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: 'solid' | 'oneway' | 'mirage' | 'glamour' | 'barricade' | 'reeds';
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'thorns' | 'quicksand' | 'lava_vent' | 'hex_brazier' | 'dark_spikes';
}

export interface StagePropDef {
  x: number;
  y: number;
  kind:
    | 'oasis_fountain'
    | 'grapple_lantern'
    | 'cypress'
    | 'archway'
    | 'campfire'
    | 'brushpile'
    | 'zabol_gate'
    | 'oasis_spring_pool'
    | 'desert_cairn'
    | 'pomegranate_pickup'
    | 'atashkadeh_shrine'
    | 'censer_brazier'
    | 'millstone_chute'; // Khan VII: lobs a bouncing millstone at the player (jump it or [K] reflect it)
  used?: boolean;
  timer?: number;
}

export interface EnemySpawnDef {
  x: number;
  y: number;
  archetype: EnemyArchetype;
  name: string;
  elite?: boolean;
}

export interface LevelDef {
  khanNumber: number; // 0 = Prologue, 1..7 = Khans I..VII
  playableHero?: 'rostam' | 'rakhsh';
  noBoss?: boolean;
  persianNumberLabel: string;
  title: string;
  persianTitle: string;
  persianSubtitle: string;
  couplet: string;
  persianMesra1: string;
  persianMesra2: string;
  persianVictoryMesra1: string;
  persianVictoryMesra2: string;
  mechanicId: MythicMechanicId;
  mechanicName: string;
  persianMechanicName: string;
  mechanicClue: string;
  persianMechanicClue: string;
  palette: PersianPalette;
  levelWidth: number;
  bossArenaX: number;
  /** Teaching beat: no enemy spawns left of this x, so the first mechanic gate is met safely. */
  enemyFreeUntilX?: number;
  /** Extra enemy-free x-ranges [from, to] (e.g. the approach to a signature obstacle). */
  enemyFreeZones?: Array<[number, number]>;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  props: StagePropDef[];
  enemies: EnemySpawnDef[];
  boss: {
    id: BossId;
    name: string;
    persianName: string;
    title: string;
    persianTitle: string;
    maxHp: number;
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  attackJustPressed: boolean;
  mythicJustPressed: boolean;
  dodgeJustPressed?: boolean;
  flaskJustPressed: boolean;
  pauseJustPressed: boolean;
}

export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  airJumpsLeft: number;
  maxAirJumps: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  attackBufferTimer: number;
  hp: number;
  maxHp: number;
  flasks: number;
  maxFlasks: number;
  spirit: number;
  maxSpirit: number;
  desertHeat: number;
  invulnTimer: number;
  hitFlashTimer: number;
  scaleX: number;
  scaleY: number;
  walkDist: number;
  attackPhase: 'none' | 'windup' | 'active' | 'recovery';
  attackTimer: number;
  attackCombo: number;
  attackCount?: number;
  plunging?: boolean;
  mythicActiveTimer: number;
  mythicCastTimer: number;
  mythicCooldown: number;
  furyTimer: number;
  mountedTimer?: number;
  bitePhase?: 'none' | 'windup' | 'active' | 'recovery';
  biteTimer?: number;
  dodgeTimer?: number;
  dodgeCooldown?: number;
  lassoTarget: { x: number; y: number } | null;
  usedRevive?: boolean;
}

export interface EnemyEntity {
  id: number;
  archetype: EnemyArchetype;
  name: string;
  elite: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  burnTimer: number;
  state: 'patrol' | 'windup' | 'active' | 'recovery' | 'stunned' | 'ko';
  stateTimer: number;
  hitFlashTimer: number;
  shieldBroken: boolean;
  shieldHits?: number;
  turnTimer?: number;
  barked: boolean;
  koAngle: number;
  spawnX: number;
  /** Patrol bounds: the solid ledge the enemy spawned on (enemies never cross pits). */
  minX?: number;
  maxX?: number;
  /** 0.5s flinch lockout after being struck — cancels & blocks basic enemy attacks. */
  lastHitTimer?: number;
}

export interface BossEntity {
  id: BossId;
  name: string;
  persianName: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  ghostHp: number;
  maxHp: number;
  burnTimer: number;
  state: 'idle' | 'windup' | 'active' | 'recovery' | 'stunned' | 'ko';
  attackPattern: number;
  stateTimer: number;
  hitFlashTimer: number;
  hitReactTimer: number;
  animTime: number;
  veiled: boolean;
  targetX: number;
  targetY: number;
  cloneX: number | null;
  phase?: 1 | 2;
  vanishCount?: number;
  shielded?: boolean;
  addSpawned?: boolean;
  backExposedTimer?: number;
  stalkTimer?: number;
  stalkPhase?: boolean;
  windupMaxTimer?: number;
  phaseShiftTimer?: number;
  /** Battle armor mitigation (0..0.45) active outside stunned/recovery/backExposed punish windows. */
  armor?: number;
  /** Chained follow-up lunge count (used by Shir-e Jiyan Phase 2 double-pounce). */
  comboChainLeft?: number;
  /** Smart AI history to avoid predictable loops. */
  lastAttackPattern?: number;
  samePatternStreak?: number;
}

export interface RamGuardianEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  state: 'idle' | 'walk' | 'look_back' | 'leap' | 'cry' | 'charge';
  animTime: number;
  stateTimer: number;
  chargeTargetX: number;
  waypointIndex: number;
  auraRadius: number;
  barkCooldown: number;
  blessedFountains: number;
  anchored?: boolean;
}

export interface ProjectileEntity {
  active: boolean;
  fromPlayer: boolean;
  kind: 'arrow' | 'sun_orb' | 'dragon_flame' | 'hex_goblet' | 'millstone' | 'shockwave' | 'rakhsh_summon' | 'kamand_rope';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  reflected?: boolean;
  hideHorse?: boolean;
  /** Prevents piercing moves like Rakhsh Rush from multi-hitting the same target every frame. */
  hitBoss?: boolean;
  hitEnemyIds?: number[];
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface PrologueNpcEntity {
  id: 'zal' | 'rudabeh';
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  state: 'idle' | 'blessing' | 'weeping';
  talked: boolean;
}

export interface OnagerEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  state: 'idle' | 'run' | 'snared';
  animTime: number;
  snareTimer: number;
}

export type Khan2Phase = 'march' | 'collapse' | 'track_ram' | 'oasis_wash' | 'oasis_hunt' | 'oasis_oath';

export interface RamTrackPoint {
  x: number;
  y: number;
  life: number;
}

export interface HudSnapshot {
  state: GameState;
  khanIndex: number; // 0..7 (0 = Prologue, 1..7 = Khans I..VII)
  khanNumber: number; // 0..7
  playableHero?: 'rostam' | 'rakhsh';
  noBoss?: boolean;
  khan2Phase?: Khan2Phase;
  thirstMode?: boolean;
  slumberHp?: number;
  maxSlumberHp?: number;
  dawnCutscene?: boolean;
  backExposed?: boolean;
  prologuePhase?: 'courtyard' | 'hunt' | 'camp' | 'sleep_fade';
  onagerHunted?: boolean;
  fireLit?: boolean;
  gateMounted?: boolean;
  highestReachedStage: number;
  runSeed: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  flasks: number;
  maxFlasks: number;
  spirit: number;
  maxSpirit: number;
  desertHeat: number;
  ramActive: boolean;
  ramInSanctuary: boolean;
  ramAnchored?: boolean;
  score: number;
  bestScore: number;
  kills: number;
  elapsedTime: number;
  damageTaken: number;
  relics: RelicDef[];
  pendingRelicChoices: RelicDef[];
  activeDialogue: DialogueEntry | null;
  dialogueDuration: number;
  dialogueRemaining: number;
  dodgeCooldownRatio: number;
  dodgeReady: boolean;
  comboCount: number;
  bossActive: boolean;
  bossId: BossId;
  bossPhase: 1 | 2;
  bossTelegraphing: boolean;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossGhostHp: number;
  bossMaxHp: number;
  bossVeiled: boolean;
  outcome: 'none' | 'stage_clear' | 'campaign_victory' | 'defeat';
  mechanicBanner: string | null;
  mechanicBannerTimer: number;
}
