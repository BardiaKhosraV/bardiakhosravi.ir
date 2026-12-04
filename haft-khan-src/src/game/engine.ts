import {
  BossEntity,
  DialogueEntry,
  EnemyEntity,
  AfterimageGhost,
  FloatingBark,
  FloatingNumber,
  GameState,
  HazardDef,
  HudSnapshot,
  InputState,
  Khan2Phase,
  LevelDef,
  OnagerEntity,
  Particle,
  PlatformDef,
  PlayerEntity,
  ProjectileEntity,
  PrologueNpcEntity,
  RamGuardianEntity,
  RamTrackPoint,
  RelicDef,
  RelicId,
  StagePropDef,
} from './types';
import { generateKhanInstance, GROUND_Y, LEVELS } from './levels';
import { RELICS, rollRelicChoices } from './relics';
import { BOSS_INTRO_DIALOGUES, BOSS_VICTORY_DIALOGUES, ENEMY_BARKS, KHAN1_COMBAT_BARKS, KHAN1_DAWN_DIALOGUES, KHAN2_DIALOGUES, PROLOGUE_DIALOGUES, ROSTAM_BARKS } from './dialogues';
import { soundEngine } from './audio';
import { hapticsEngine } from './haptics';
import { loadSaveData } from './storage';

export const VIRTUAL_WIDTH = 480;
export const VIRTUAL_HEIGHT = 270;
export const SLEEPING_ROSTAM_X = 128;
const GRAVITY = 780;
const BASE_PLAYER_SPEED = 138;
const JUMP_VELOCITY = -320;
const COYOTE_DURATION = 0.14;
const JUMP_BUFFER_DURATION = 0.16;
const ATTACK_BUFFER_DURATION = 0.16;
const MAX_PARTICLES = 140;
const MAX_PROJECTILES = 36;
const MAX_FLOATING_NUMBERS = 24;
const MAX_AFTERIMAGES = 16;
const ROSTAM_DODGE_COOLDOWN = 0.68;
const MYTHIC_SPIRIT_COST = 50;
const KHAN2_RAM_CHARGE_COST = 15;
export const KHAN2_LEVEL_WIDTH = 3860;
export const KHAN2_OASIS_START_X = 3240;
export const KHAN2_OASIS_TRIGGER_X = 3260;
export const KHAN2_OASIS_SPRING_X = 3420;
export const KHAN2_OASIS_RAKHSH_X = 3500;
export const KHAN2_OASIS_RAM_X = 3340;
export const KHAN2_FOUNTAIN_XS = [1105, 1515, 2365, 2875] as const;

export class GameEngine {
  public state: GameState = 'title';
  public khanIndex: number = 0;
  public highestReachedStage: number = 0;
  public runSeed: number = 1389;
  public level: LevelDef = LEVELS[0];
  public platforms: PlatformDef[] = [];
  public props: StagePropDef[] = [];

  public player: PlayerEntity;
  public playerGhostHp: number = 5;
  public lastSafeX: number = 56;
  public enemies: EnemyEntity[] = [];
  public boss: BossEntity;
  public bossArenaLocked: boolean = false;
  public ram: RamGuardianEntity;

  // Stage 0 Prologue State (Zabolestan Farewell -> Mounted Steppe Hunt -> Reedbed Camp)
  public prologuePhase: 'courtyard' | 'hunt' | 'camp' | 'sleep_fade' = 'courtyard';
  public prologueTimer: number = 0;
  public prologueNpcs: PrologueNpcEntity[] = [];
  public onagers: OnagerEntity[] = [];
  public onagerHunted: boolean = false;
  public fireLit: boolean = false;
  public gateMounted: boolean = false;

  // Stage 1 (Khan I): Playable Rakhsh Defense & Dawn Cutscene State
  public slumberHp: number = 3;
  public maxSlumberHp: number = 3;
  public slumberFlashTimer: number = 0;
  public dawnCutsceneTimer: number = 0;
  public dawnCutscenePhase: 'none' | 'reproach' | 'groom' = 'none';

  // Stage 2 (Khan II): Thirst Survival, Scripted Prayer/Collapse, Ram Tracking & Oasis Camp
  public khan2Phase: Khan2Phase = 'march';
  public khan2Timer: number = 0;
  public ramTracks: RamTrackPoint[] = [];
  public rakhshWashed: boolean = false;
  private ramCommandCooldown: number = 0;
  private updraftCooldown: number = 0;

  // Roguelike Progression & Relics
  public relics: RelicDef[] = [];
  public pendingRelicChoices: RelicDef[] = [];
  public kills: number = 0;

  // Lore-Accurate Shahnameh Dialogues & Diegetic Battle Barks
  public dialogueQueue: DialogueEntry[] = [];
  public activeDialogue: DialogueEntry | null = null;
  public dialogueTimer: number = 0;
  public activeDialogueDuration: number = 0;
  public floatingBarks: FloatingBark[] = [];
  private barkIdCounter: number = 1;

  // Pre-allocated Zero-GC pools
  public particles: Particle[] = [];
  public particleCursor: number = 0;
  public projectiles: ProjectileEntity[] = [];
  public projectileCursor: number = 0;
  public floatingNumbers: FloatingNumber[] = [];
  private floatingNumberCursor: number = 0;
  public afterimages: AfterimageGhost[] = [];
  private afterimageCursor: number = 0;
  private afterimageSpawnAccum: number = 0;

  // Camera & Juice
  public cameraX: number = 0;
  public cameraLookAhead: number = 0;
  public cameraKickX: number = 0;
  public cameraTrauma: number = 0;
  public comboCount: number = 0;
  public comboDecayTimer: number = 0;
  public hitstopTimer: number = 0;
  public slowmoTimer: number = 0;
  public slowmoScale: number = 1;
  public bossKoFlashTimer: number = 0;
  public bossKoX: number = 0;
  public bossKoY: number = 0;
  public bossPhaseWaveTimer: number = 0;
  public bossPhaseWaveX: number = 0;
  public bossPhaseWaveY: number = 0;
  private bossGhostHoldTimer: number = 0;
  public worldTime: number = 0;
  public stageTime: number = 0;
  public score: number = 0;
  public bestScore: number = 0;
  public damageTaken: number = 0;
  public outcome: 'none' | 'stage_clear' | 'campaign_victory' | 'defeat' = 'none';
  public outcomeDelayTimer: number = 0;
  public mechanicBanner: string | null = null;
  public mechanicBannerTimer: number = 0;

  public frozenSnapshot: HudSnapshot | null = null;

  constructor() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        color: '#d4a243',
        life: 0,
        maxLife: 1,
        gravity: 0,
      });
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles.push({
        active: false,
        fromPlayer: false,
        kind: 'arrow',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 4,
        damage: 1,
        life: 0,
        maxLife: 1,
        color: '#d4a243',
      });
    }
    for (let i = 0; i < MAX_FLOATING_NUMBERS; i++) {
      this.floatingNumbers.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        text: '',
        color: '#fef08a',
        stroke: '#090b12',
        scale: 1,
        life: 0,
        maxLife: 0.7,
        kind: 'damage',
      });
    }
    for (let i = 0; i < MAX_AFTERIMAGES; i++) {
      this.afterimages.push({
        active: false,
        x: 0,
        y: 0,
        w: 22,
        h: 36,
        facing: 1,
        life: 0,
        maxLife: 0.22,
        color: '#d4a243',
        kind: 'dodge',
      });
    }
    this.player = this.createInitialPlayer();
    this.boss = this.createBoss(LEVELS[0]);
    const saved = loadSaveData();
    this.highestReachedStage = saved.highestKhan;
    this.bestScore = saved.bestScore;
    this.ram = this.createInitialRam(false);
    this.loadStage(0, false, false);
  }

  public hasRelic(id: RelicId): boolean {
    return this.relics.some((r) => r.id === id);
  }

  private get khanDepth(): number {
    return Math.max(0, this.level.khanNumber - 1);
  }

  /** Patrol bounds for an enemy: the solid ground segment under x (minus a small edge margin). */
  private ledgeBoundsFor(x: number): { minX?: number; maxX?: number } {
    const seg = this.level.platforms.find(
      (pl) => pl.kind === 'solid' && pl.y === GROUND_Y && x >= pl.x && x <= pl.x + pl.w
    );
    if (!seg) return {};
    const maxEdge = seg.x + seg.w >= this.level.levelWidth ? this.level.levelWidth - 20 : seg.x + seg.w - 6;
    return { minX: seg.x + 6, maxX: maxEdge - 20 };
  }

  private createInitialPlayer(): PlayerEntity {
    return {
      x: 56,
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
      scaleY: 1,
      walkDist: 0,
      attackPhase: 'none',
      attackTimer: 0,
      attackCombo: 0,
      attackCount: 0,
      plunging: false,
      mythicActiveTimer: 0,
      mythicCastTimer: 0,
      mythicCooldown: 0,
      furyTimer: 0,
      mountedTimer: 0,
      lassoTarget: null,
      usedRevive: false,
    };
  }

  private createInitialRam(active: boolean): RamGuardianEntity {
    return {
      active,
      x: 118,
      y: GROUND_Y - 26,
      vx: 0,
      vy: 0,
      w: 28,
      h: 26,
      facing: 1,
      state: 'idle',
      animTime: 0,
      stateTimer: 0.4,
      chargeTargetX: 118,
      waypointIndex: 0,
      auraRadius: 96,
      barkCooldown: 0,
      blessedFountains: 0,
      anchored: false,
    };
  }

  public isPlayerInRamSanctuary(): boolean {
    if (!this.ram.active) return false;
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    const rx = this.ram.x + this.ram.w / 2;
    const ry = this.ram.y + this.ram.h / 2;
    return Math.hypot(px - rx, py - ry) <= this.ram.auraRadius;
  }

  private createBoss(level: LevelDef): BossEntity {
    const b = level.boss;
    const initiallyVeiled = b.id === 'div_e_sarab' || b.id === 'azhdaha' || b.id === 'jadugar';
    // Longer, weightier boss duels: +25% HP + battle armor (bypassed during punish windows)
    const scaledMaxHp = Math.round(b.maxHp * 1.25 * (1 + (level.khanNumber - 1) * 0.1));
    const baseArmor =
      b.id === 'shir_e_jiyan'
        ? 0.28
        : b.id === 'arzhang' || b.id === 'div_e_sepid'
        ? 0.40
        : 0.34;
    return {
      id: b.id,
      name: b.name,
      persianName: b.persianName,
      title: b.title,
      x: b.x,
      y: b.y,
      vx: 0,
      vy: 0,
      w: b.w,
      h: b.h,
      facing: -1,
      hp: scaledMaxHp,
      ghostHp: scaledMaxHp,
      maxHp: scaledMaxHp,
      burnTimer: 0,
      state: 'idle',
      attackPattern: 0,
      stateTimer: 1.0,
      hitFlashTimer: 0,
      hitReactTimer: 0,
      animTime: 0,
      veiled: initiallyVeiled,
      targetX: b.x - 100,
      targetY: GROUND_Y,
      cloneX: null,
      phase: 1,
      vanishCount: 0,
      shielded: b.id === 'arzhang',
      addSpawned: false,
      armor: baseArmor,
      comboChainLeft: 0,
      lastAttackPattern: -1,
      samePatternStreak: 0,
    };
  }

  /** Begin a fresh Roguelike Pilgrimage from Khan I (or explicit stage for testing) with a new seed */
  public startNewRun(startStageIdx: number = 0, explicitSeed?: number): void {
    this.runSeed = explicitSeed ?? (Math.floor(Math.random() * 899999) + 100000);
    this.relics = [];
    this.pendingRelicChoices = [];
    this.kills = 0;
    this.score = 0;
    this.damageTaken = 0;
    this.stageTime = 0;
    this.loadStage(startStageIdx, true, false);
  }

  public loadStage(stageIdx: number, startPlaying: boolean = true, preserveRunState: boolean = false): void {
    const clampedIdx = Math.max(0, Math.min(LEVELS.length - 1, stageIdx));
    this.khanIndex = clampedIdx;
    this.level = generateKhanInstance(clampedIdx, this.runSeed);
    this.platforms = this.level.platforms.map((p) => ({ ...p }));
    this.props = this.level.props.map((p) => ({ ...p }));

    const prevHp = preserveRunState ? Math.min(this.player.maxHp, Math.max(2, this.player.hp + 1)) : 5;
    const prevMaxHp = preserveRunState ? this.player.maxHp : 5;
    const prevFlasks = preserveRunState ? Math.min(this.player.maxFlasks, this.player.flasks + 1) : 2;
    const prevMaxFlasks = preserveRunState ? this.player.maxFlasks : 2;
    const prevMaxAirJumps = preserveRunState ? this.player.maxAirJumps : 0;

    this.player = this.createInitialPlayer();
    this.player.hp = prevHp;
    this.player.maxHp = prevMaxHp;
    this.player.flasks = prevFlasks;
    this.player.maxFlasks = prevMaxFlasks;
    this.player.maxAirJumps = prevMaxAirJumps;
    this.player.airJumpsLeft = prevMaxAirJumps;
    this.player.usedRevive = false;
    this.playerGhostHp = this.player.hp;
    this.lastSafeX = this.player.x;

    this.boss = this.createBoss(this.level);
    this.bossArenaLocked = false;
    this.ram = this.createInitialRam(false);
    this.pendingRelicChoices = [];

    this.khan2Phase = 'march';
    this.khan2Timer = 0;
    this.ramTracks = [];
    this.rakhshWashed = false;

    this.slumberHp = 3;
    this.maxSlumberHp = 3;
    this.slumberFlashTimer = 0;
    this.dawnCutsceneTimer = 0;
    this.dawnCutscenePhase = 'none';
    if (this.level.playableHero === 'rakhsh') {
      this.player.w = 40;
      this.player.h = 38;
      this.player.x = 260;
      this.player.y = GROUND_Y - 38;
      this.player.facing = 1;
      this.player.mountedTimer = 0;
      this.player.bitePhase = 'none';
      this.player.biteTimer = 0;
      this.player.dodgeTimer = 0;
      this.player.dodgeCooldown = 0;
      this.lastSafeX = this.player.x;
      this.boss.backExposedTimer = 0;
      this.boss.stalkTimer = 0;
      this.boss.stalkPhase = false;
      this.boss.vanishCount = 0;
      if (startPlaying) {
        this.bossArenaLocked = true;
      }
    }

    const enemyDiffScale = 1 + this.khanDepth * 0.15;
    this.enemies = this.level.enemies.map((e, idx) => {
      const baseHp = e.archetype === 'shield_guard' ? 52 : e.archetype === 'lancer' ? 42 : 34;
      const hp = Math.round(baseHp * enemyDiffScale * (e.elite ? 1.45 : 1));
      return {
        id: idx + 1,
        archetype: e.archetype,
        name: e.name,
        elite: Boolean(e.elite),
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        w: 20,
        h: 30,
        facing: -1,
        hp,
        maxHp: hp,
        burnTimer: 0,
        state: 'patrol',
        stateTimer: 0.65 + idx * 0.2,
        hitFlashTimer: 0,
        shieldBroken: false,
        shieldHits: 0,
        turnTimer: 0,
        barked: false,
        koAngle: 0,
        spawnX: e.x,
        ...this.ledgeBoundsFor(e.x),
      };
    });

    for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].active = false;
    for (let i = 0; i < MAX_PROJECTILES; i++) this.projectiles[i].active = false;
    for (let i = 0; i < MAX_FLOATING_NUMBERS; i++) this.floatingNumbers[i].active = false;
    for (let i = 0; i < MAX_AFTERIMAGES; i++) this.afterimages[i].active = false;
    this.floatingBarks = [];
    this.cameraLookAhead = 0;
    this.cameraKickX = 0;
    this.comboCount = 0;
    this.comboDecayTimer = 0;
    this.dialogueQueue = [];
    this.activeDialogue = null;
    this.dialogueTimer = 0;
    this.activeDialogueDuration = 0;

    this.cameraX =
      this.level.playableHero === 'rakhsh'
        ? Math.max(
            0,
            Math.min(
              Math.max(0, this.level.levelWidth - VIRTUAL_WIDTH),
              this.player.x + this.player.w / 2 - VIRTUAL_WIDTH * 0.45
            )
          )
        : 0;
    this.cameraTrauma = 0;
    this.hitstopTimer = 0;
    this.slowmoTimer = 0;
    this.slowmoScale = 1;
    this.bossKoFlashTimer = 0;
    this.bossPhaseWaveTimer = 0;
    this.bossGhostHoldTimer = 0;
    this.outcome = 'none';
    this.outcomeDelayTimer = 0;
    this.frozenSnapshot = null;
    this.prologuePhase = 'courtyard';
    this.prologueTimer = 0;
    this.prologueNpcs = [];
    this.onagers = [];
    this.onagerHunted = false;
    this.fireLit = false;
    this.gateMounted = false;
    if (this.level.mechanicId === 'zabol_hunt') {
      this.prologueNpcs = [
        { id: 'zal', x: 185, y: GROUND_Y - 58, w: 30, h: 58, facing: -1, state: 'idle', talked: false },
        { id: 'rudabeh', x: 350, y: GROUND_Y - 56, w: 28, h: 56, facing: -1, state: 'idle', talked: false },
      ];
      this.onagers = [
        { id: 1, x: 960, y: GROUND_Y - 38, vx: 0, vy: 0, w: 48, h: 38, facing: 1, state: 'idle', animTime: 0, snareTimer: 0 },
        { id: 2, x: 1280, y: GROUND_Y - 38, vx: 0, vy: 0, w: 48, h: 38, facing: -1, state: 'idle', animTime: 0.25, snareTimer: 0 },
        { id: 3, x: 1580, y: GROUND_Y - 38, vx: 0, vy: 0, w: 48, h: 38, facing: 1, state: 'idle', animTime: 0.5, snareTimer: 0 },
      ];
    } else if (this.level.mechanicId === 'oasis_spring') {
      this.buildKhan2Course();
      this.player.desertHeat = 20;
      this.ramCommandCooldown = 0;
      this.updraftCooldown = 0;
      this.onagers = [
        { id: 1, x: KHAN2_OASIS_RAKHSH_X + 180, y: GROUND_Y - 38, vx: 0, vy: 0, w: 48, h: 38, facing: -1, state: 'idle', animTime: 0, snareTimer: 0 },
      ];
    }
    this.mechanicBanner =
      this.level.khanNumber === 0
        ? 'PROLOGUE: FAREWELL AT ZABOLESTAN'
        : `KHAN ${this.level.khanNumber}: ${this.level.mechanicName.toUpperCase()}`;
    this.mechanicBannerTimer = 3.0;

    if (startPlaying) {
      this.state = 'playing';
      if (this.level.mechanicId === 'zabol_hunt') {
        this.queueDialogue([PROLOGUE_DIALOGUES.intro]);
      } else if (this.level.mechanicId === 'oasis_spring') {
        this.queueDialogue([KHAN2_DIALOGUES.march]);
      } else if (this.level.playableHero === 'rakhsh') {
        this.queueDialogue(BOSS_INTRO_DIALOGUES.shir_e_jiyan);
      } else {
        // Opening Shahnameh line from Rostam as he enters the Khan
        this.queueDialogue([
          {
            speaker: 'Rostam',
            persianSpeaker: 'رستمِ دستان',
            isRostam: true,
            text: `${this.level.title} — ${this.level.couplet}`,
            persianText: `${this.level.persianMesra1} ❖ ${this.level.persianMesra2}`,
            duration: 3.6,
          },
        ]);
      }
    }
  }

  /** Apply chosen Simorgh Relic after defeating a Boss and advance to the next Khan */
  public selectRelic(relicId: RelicId): void {
    const chosen = RELICS.find((r) => r.id === relicId);
    if (!chosen) return;

    if (!this.hasRelic(relicId)) {
      this.relics.push(chosen);
    }

    // Immediate relic stat hooks
    if (relicId === 'simorgh_feather') {
      this.player.maxHp += 2;
      this.player.hp = this.player.maxHp;
      this.player.maxFlasks += 1;
      this.player.flasks = this.player.maxFlasks;
    } else if (relicId === 'hooves_of_rakhsh') {
      this.player.maxAirJumps = 1;
      this.player.airJumpsLeft = 1;
    } else if (relicId === 'chalice_of_jamshid') {
      this.player.maxFlasks += 1;
      this.player.flasks = this.player.maxFlasks;
    } else if (relicId === 'derafsh_kaviani') {
      this.player.maxHp += 1;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    }

    soundEngine.playRelicForge();
    this.pendingRelicChoices = [];

    if (this.khanIndex + 1 < LEVELS.length) {
      this.loadStage(this.khanIndex + 1, true, true);
    }
  }

  private computeDialogueDuration(entry: DialogueEntry | null): number {
    if (!entry) return 0;
    const len = Math.max(entry.persianText.length, entry.text.length);
    // Comfortable reading pace: slower typewriter + calm lingering time (~5.2s to 8.2s)
    const lengthBased = 2.6 + len * 0.048;
    return Math.min(8.6, Math.max(5.0, entry.duration * 1.55, lengthBased));
  }

  public queueDialogue(entries: DialogueEntry[]): void {
    if (entries.length > 0) {
      this.player.vx = 0;
      this.player.attackBufferTimer = 0;
      this.player.jumpBufferTimer = 0;
      this.floatingBarks = [];
    }
    this.dialogueQueue.push(...entries);
    if (!this.activeDialogue && this.dialogueQueue.length > 0) {
      this.activeDialogue = this.dialogueQueue.shift() || null;
      this.activeDialogueDuration = this.computeDialogueDuration(this.activeDialogue);
      this.dialogueTimer = this.activeDialogueDuration;
    }
  }

  public dismissDialogue(): void {
    this.player.vx = 0;
    this.player.attackBufferTimer = 0;
    this.player.jumpBufferTimer = 0;
    if (this.dialogueQueue.length > 0) {
      this.activeDialogue = this.dialogueQueue.shift() || null;
      this.activeDialogueDuration = this.computeDialogueDuration(this.activeDialogue);
      this.dialogueTimer = this.activeDialogueDuration;
    } else {
      this.activeDialogue = null;
      this.activeDialogueDuration = 0;
      this.dialogueTimer = 0;
    }
  }

  public spawnBark(x: number, y: number, text: string, persianText: string, isRostam: boolean): void {
    if (this.floatingBarks.length >= 4) {
      this.floatingBarks.shift();
    }
    let spacedY = y;
    for (const existing of this.floatingBarks) {
      if (Math.abs(existing.x - x) < 70 && Math.abs(existing.y - spacedY) < 15) {
        spacedY = existing.y - 15;
      }
    }
    this.floatingBarks.push({
      id: this.barkIdCounter++,
      x,
      y: spacedY,
      text,
      persianText,
      isRostam,
      life: 0,
      maxLife: 1.85,
    });
  }

  public spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed: number = 90,
    gravity: number = 180,
    size: number = 2
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 25;
      p.size = size;
      p.color = color;
      p.life = 0;
      p.maxLife = 0.25 + Math.random() * 0.35;
      p.gravity = gravity;
    }
  }

  public spawnProjectile(proj: Omit<ProjectileEntity, 'active' | 'life'>): void {
    const slot = this.projectiles[this.projectileCursor];
    this.projectileCursor = (this.projectileCursor + 1) % MAX_PROJECTILES;
    slot.active = true;
    slot.fromPlayer = proj.fromPlayer;
    slot.kind = proj.kind;
    slot.x = proj.x;
    slot.y = proj.y;
    slot.vx = proj.vx;
    slot.vy = proj.vy;
    slot.r = proj.r;
    slot.damage = proj.damage;
    slot.life = 0;
    slot.maxLife = proj.maxLife;
    slot.color = proj.color;
    slot.reflected = proj.reflected ?? false;
    slot.hideHorse = proj.hideHorse ?? false;
    slot.hitBoss = false;
    slot.hitEnemyIds = [];
  }

  public addTrauma(amount: number): void {
    this.cameraTrauma = Math.min(1, this.cameraTrauma + amount);
  }

  public step(rawDt: number, input: InputState): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.worldTime += dt;

    if (input.pauseJustPressed && this.pendingRelicChoices.length === 0) {
      if (this.state === 'playing') {
        this.state = 'paused';
        return;
      } else if (this.state === 'paused') {
        this.state = 'playing';
        return;
      }
    }

    if (this.state === 'title') {
      // Drifting dark-fantasy embers & ash across the miniature ruins
      if (Math.random() < dt * 11) {
        this.spawnParticles(
          40 + Math.random() * 400,
          GROUND_Y - 4 - Math.random() * 160,
          1,
          Math.random() < 0.65 ? '#d4a243' : '#991b1b',
          14,
          -14,
          Math.random() < 0.5 ? 1 : 2
        );
      }
      this.updateParticles(dt);
      return;
    }

    if (this.state !== 'playing') {
      return;
    }

    // Pause simulation while player selects a Simorgh Relic at the altar
    if (this.pendingRelicChoices.length > 0) {
      this.updateParticles(dt);
      return;
    }

    // Real-dt visual timers
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.4);
    this.cameraKickX = Math.max(-7, Math.min(7, this.cameraKickX * Math.exp(-16 * dt)));
    if (Math.abs(this.cameraKickX) < 0.08) this.cameraKickX = 0;
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer = Math.max(0, this.comboDecayTimer - dt);
      if (this.comboDecayTimer === 0) this.comboCount = 0;
    }
    const vfxScale =
      this.slowmoTimer > 0 && this.hitstopTimer <= 0
        ? this.slowmoScale + (1 - this.slowmoScale) * (this.slowmoTimer < 0.28 ? 1 - this.slowmoTimer / 0.28 : 0)
        : 1;
    const vfxDt = dt * vfxScale;
    this.updateFloatingNumbersAndGhosts(vfxDt);
    this.boss.animTime += vfxDt;
    if (this.player.hitFlashTimer > 0) this.player.hitFlashTimer = Math.max(0, this.player.hitFlashTimer - dt);
    if (this.boss.hitFlashTimer > 0) this.boss.hitFlashTimer = Math.max(0, this.boss.hitFlashTimer - dt);
    if (this.boss.hitReactTimer > 0) this.boss.hitReactTimer = Math.max(0, this.boss.hitReactTimer - dt);
    for (const e of this.enemies) {
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    }
    this.updateParticles(vfxDt);
    this.updateDialoguesAndBarks(dt);

    // Ambient ash & ember motes in every Khan
    if (Math.random() < dt * 7) {
      this.spawnParticles(
        this.cameraX + Math.random() * VIRTUAL_WIDTH,
        GROUND_Y - Math.random() * 140,
        1,
        this.level.palette.cloudGold,
        12,
        -12,
        1
      );
    }

    // Trailing ghost bars
    if (this.playerGhostHp > this.player.hp) {
      this.playerGhostHp = Math.max(this.player.hp, this.playerGhostHp - dt * 2.2);
    } else {
      this.playerGhostHp = this.player.hp;
    }
    if (this.bossGhostHoldTimer > 0) {
      this.bossGhostHoldTimer = Math.max(0, this.bossGhostHoldTimer - dt);
    } else if (this.boss.ghostHp > this.boss.hp) {
      const drainRate = Math.max(38, this.boss.maxHp * 0.28);
      this.boss.ghostHp = Math.max(this.boss.hp, this.boss.ghostHp - dt * drainRate);
    } else {
      this.boss.ghostHp = this.boss.hp;
    }
    if (this.bossKoFlashTimer > 0) {
      this.bossKoFlashTimer = Math.max(0, this.bossKoFlashTimer - dt);
    }
    if (this.bossPhaseWaveTimer > 0) {
      this.bossPhaseWaveTimer = Math.max(0, this.bossPhaseWaveTimer - dt);
    }
    if ((this.boss.phaseShiftTimer ?? 0) > 0) {
      this.boss.phaseShiftTimer = Math.max(0, (this.boss.phaseShiftTimer ?? 0) - dt);
    }

    if (this.mechanicBannerTimer > 0) {
      this.mechanicBannerTimer = Math.max(0, this.mechanicBannerTimer - dt);
      if (this.mechanicBannerTimer === 0) {
        this.mechanicBanner = null;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    let timeScale = 1;
    if (this.slowmoTimer > 0) {
      this.slowmoTimer = Math.max(0, this.slowmoTimer - dt);
      const easeOut = this.slowmoTimer < 0.28 ? 1 - this.slowmoTimer / 0.28 : 0;
      timeScale = this.slowmoScale + (1 - this.slowmoScale) * easeOut;
    }

    if (this.outcome !== 'none') {
      const fxDt = dt * timeScale;
      if (this.boss.state === 'ko') {
        this.boss.stateTimer = Math.max(0, this.boss.stateTimer - fxDt);
      }
      if (this.level.playableHero === 'rakhsh' && this.outcome === 'stage_clear' && this.dawnCutscenePhase !== 'none') {
        this.dawnCutsceneTimer = Math.max(0, this.dawnCutsceneTimer - dt);
        this.player.vx = 0;
        this.player.attackPhase = 'none';
        this.player.bitePhase = 'none';
        if (Math.random() < dt * 10) {
          this.spawnParticles(140 + Math.random() * 140, GROUND_Y - 12 - Math.random() * 60, 1, '#fde047', 18, -22, 2);
        }
        if (this.dawnCutscenePhase === 'reproach' && this.outcomeDelayTimer <= 3.1) {
          this.dawnCutscenePhase = 'groom';
          this.dialogueQueue = [];
          this.activeDialogue = null;
          this.queueDialogue([KHAN1_DAWN_DIALOGUES[1]]);
          this.showBanner('ROSTAM GROOMS RAKHSH AT DAWN');
        }
      }
      this.outcomeDelayTimer -= dt;
      if (this.outcomeDelayTimer <= 0) {
        this.dawnCutscenePhase = 'none';
        if (this.outcome === 'stage_clear' && this.khanIndex + 1 < LEVELS.length) {
          // Roguelike Simorgh Relic Altar between Khans!
          const ownedIds = this.relics.map((r) => r.id);
          this.pendingRelicChoices = rollRelicChoices(ownedIds, this.runSeed, this.khanDepth);
          this.outcome = 'none';
        } else {
          this.frozenSnapshot = this.getHudSnapshot();
          this.state = 'gameover';
        }
      }
      return;
    }

    // When a story or boss confrontation dialogue is open, hold the battlefield still
    // so the player can read/listen without getting hit or losing ground mid-line.
    if (this.activeDialogue) {
      this.player.vx = 0;
      return;
    }

    const simDt = dt * timeScale;
    this.stageTime += simDt;

    this.updatePlayer(simDt, input);
    if (this.level.mechanicId === 'zabol_hunt') {
      this.updatePrologue(simDt);
      if (this.level.mechanicId !== 'zabol_hunt') {
        return;
      }
    }
    if (this.level.mechanicId === 'oasis_spring') {
      this.updateKhan2(simDt, input);
    }
    if (this.ram.active) {
      this.updateRamGuardian(simDt);
    }
    this.updatePropsAndHazards(simDt);
    this.updateEnemies(simDt);
    if (this.bossArenaLocked) {
      this.updateBoss(simDt);
    }
    this.updateProjectiles(simDt);
    this.updateCamera(simDt);
  }

  private updateDialoguesAndBarks(dt: number): void {
    if (this.activeDialogue) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) {
        this.dismissDialogue();
      }
    }
    for (let i = this.floatingBarks.length - 1; i >= 0; i--) {
      const b = this.floatingBarks[i];
      b.life += dt;
      b.y -= dt * 10;
      if (b.life >= b.maxLife) {
        this.floatingBarks.splice(i, 1);
      }
    }
  }

  public usePomegranateFlask(): boolean {
    const p = this.player;
    const coolsDesert = this.level.mechanicId === 'oasis_spring' && p.desertHeat >= 30;
    if (p.flasks <= 0 || (p.hp >= p.maxHp && !coolsDesert)) return false;
    p.flasks -= 1;
    const healAmount = this.hasRelic('chalice_of_jamshid') ? 3 : 2;
    p.hp = Math.min(p.maxHp, p.hp + healAmount);
    if (coolsDesert) {
      p.desertHeat = Math.max(0, p.desertHeat - 38);
    }
    if (this.hasRelic('chalice_of_jamshid')) {
      p.invulnTimer = Math.max(p.invulnTimer, 1.4);
    }
    soundEngine.playPickup();
    hapticsEngine.trigger('heal');
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 18, '#be123c', 110, 80, 2);
    this.spawnFloatingNumber(p.x + p.w / 2, p.y - 6, `+${healAmount}`, 'heal');
    const line = ROSTAM_BARKS.flask[Math.floor(Math.random() * ROSTAM_BARKS.flask.length)];
    this.spawnBark(p.x + p.w / 2, p.y - 10, line.text, line.persianText, true);
    return true;
  }

  private updatePlayer(dt: number, input: InputState): void {
    const p = this.player;

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if ((p.dodgeTimer ?? 0) > 0) p.dodgeTimer = Math.max(0, (p.dodgeTimer ?? 0) - dt);
    if ((p.dodgeCooldown ?? 0) > 0) p.dodgeCooldown = Math.max(0, (p.dodgeCooldown ?? 0) - dt);
    if (this.slumberFlashTimer > 0) this.slumberFlashTimer = Math.max(0, this.slumberFlashTimer - dt);
    if (p.mythicActiveTimer > 0) p.mythicActiveTimer = Math.max(0, p.mythicActiveTimer - dt);
    if (p.mythicCastTimer > 0) p.mythicCastTimer = Math.max(0, p.mythicCastTimer - dt);
    if (p.mythicCooldown > 0) p.mythicCooldown = Math.max(0, p.mythicCooldown - dt);
    if (p.furyTimer > 0) {
      p.furyTimer = Math.max(0, p.furyTimer - dt);
      if (Math.random() < dt * 16) {
        this.spawnParticles(p.x + p.w / 2, p.y + 8, 1, Math.random() < 0.5 ? '#ef4444' : '#facc15', 32, -28, 2);
      }
    }
    if (p.mountedTimer && p.mountedTimer > 0) {
      p.mountedTimer = Math.max(0, p.mountedTimer - dt);
      if (p.grounded && Math.abs(p.vx) > 40 && Math.random() < dt * 14) {
        this.spawnParticles(p.x + p.w / 2 - p.facing * 12, p.y + p.h, 1, '#eab64d', 45, 90, 2);
      }
    }

    // Pomegranate Blood Flask [Q]
    if (input.flaskJustPressed) {
      this.usePomegranateFlask();
    }

    // Passive spirit regeneration (boosted by Farr-e Izadi relic & Ram Sanctuary)
    const inRamShelter = this.isPlayerInRamSanctuary();
    if (this.ramCommandCooldown > 0) this.ramCommandCooldown = Math.max(0, this.ramCommandCooldown - dt);
    if (this.updraftCooldown > 0) this.updraftCooldown = Math.max(0, this.updraftCooldown - dt);
    const khan2PuzzleRegen =
      this.level.mechanicId === 'oasis_spring' && this.khan2Phase === 'track_ram'
        ? inRamShelter
          ? 14
          : 7.5
        : 0;
    const spiritRegen =
      khan2PuzzleRegen > 0
        ? khan2PuzzleRegen
        : (this.hasRelic('farr_izadi') ? 5.2 : 3.2) + (inRamShelter ? 3.5 : 0);
    p.spirit = Math.min(p.maxSpirit, p.spirit + dt * spiritRegen);

    // Khan II Thirst Survival vs standard cooling
    if (this.level.mechanicId !== 'oasis_spring') {
      p.desertHeat = 0;
    }

    const damp = Math.exp(-14 * dt);
    p.scaleX = 1 + (p.scaleX - 1) * damp;
    p.scaleY = 1 + (p.scaleY - 1) * damp;

    if (input.jumpJustPressed) p.jumpBufferTimer = JUMP_BUFFER_DURATION;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    if (input.attackJustPressed) p.attackBufferTimer = ATTACK_BUFFER_DURATION;
    else p.attackBufferTimer = Math.max(0, p.attackBufferTimer - dt);

    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0 && p.attackPhase !== 'active' && (p.bitePhase ?? 'none') !== 'active') {
      p.facing = moveDir as 1 | -1;
    }

    const heatPenalty =
      this.level.mechanicId === 'oasis_spring'
        ? this.khan2Phase === 'collapse' || this.khan2Phase === 'oasis_oath'
          ? 0
          : this.khan2Phase === 'march'
          ? p.desertHeat >= 70
            ? 0.56
            : p.desertHeat >= 40
            ? 0.74
            : 0.88
          : p.desertHeat >= 75
          ? 0.78
          : 1
        : 1;
    const mountBoost = (p.mountedTimer ?? 0) > 0 ? 1.32 : 1;
    const rakhshBoost = this.level.playableHero === 'rakhsh' ? 1.24 : 1;
    const baseSpeed = (this.hasRelic('hooves_of_rakhsh') ? BASE_PLAYER_SPEED * 1.18 : BASE_PLAYER_SPEED) * mountBoost * rakhshBoost;
    const moveSpeed = baseSpeed * heatPenalty;
    const targetVx = moveDir * moveSpeed;
    const accel = p.grounded ? 1650 : 1080;
    if ((p.dodgeTimer ?? 0) <= 0 && (p.bitePhase ?? 'none') !== 'active') {
      if (Math.abs(targetVx - p.vx) <= accel * dt) {
        p.vx = targetVx;
      } else {
        p.vx += Math.sign(targetVx - p.vx) * accel * dt;
      }
    }

    // Spawn crisp ghost afterimages during dodge dashes & mythic bursts
    if ((p.dodgeTimer ?? 0) > 0 || p.mythicCastTimer > 0) {
      this.afterimageSpawnAccum += dt;
      if (this.afterimageSpawnAccum >= 0.036) {
        this.afterimageSpawnAccum = 0;
        const isRakhsh = this.level.playableHero === 'rakhsh';
        this.spawnAfterimage(
          p.x,
          p.y,
          p.w,
          p.h,
          p.facing,
          p.mythicCastTimer > 0 ? '#2dd4bf' : isRakhsh ? '#67e8f9' : '#d4a243',
          p.mythicCastTimer > 0 ? 'mythic' : isRakhsh ? 'rakhsh' : 'dodge'
        );
      }
    } else {
      this.afterimageSpawnAccum = 0;
    }

    // Unified Agile Dodge Dash ([Shift] / [C] / Mobile Dodge) — works for BOTH Rakhsh & Rostam!
    // Allows canceling out of attack windup or recovery for responsive Souls-like combat feel.
    const canDodgeCancel = p.attackPhase === 'none' || p.attackPhase === 'recovery' || p.attackPhase === 'windup';
    const dodgeLockedByCutscene =
      this.level.mechanicId === 'oasis_spring' &&
      (this.khan2Phase === 'collapse' || this.khan2Phase === 'oasis_oath');
    if (
      input.dodgeJustPressed &&
      (p.dodgeCooldown ?? 0) <= 0 &&
      (p.bitePhase ?? 'none') === 'none' &&
      canDodgeCancel &&
      !dodgeLockedByCutscene
    ) {
      const dir = moveDir !== 0 ? (moveDir as 1 | -1) : p.facing;
      p.facing = dir;
      if (p.attackPhase !== 'none') {
        p.attackPhase = 'none';
        p.attackTimer = 0;
      }
      if (this.level.playableHero === 'rakhsh') {
        p.dodgeCooldown = 0.46;
        p.dodgeTimer = 0.28;
        p.invulnTimer = Math.max(p.invulnTimer, 0.30);
        p.vx = dir * 355;
        if (p.grounded) {
          p.vy = -78;
          p.grounded = false;
        }
        this.spawnParticles(p.x + p.w / 2, p.y + p.h * 0.7, 10, '#67e8f9', 95, 95, 2);
      } else {
        p.dodgeCooldown = ROSTAM_DODGE_COOLDOWN;
        p.dodgeTimer = 0.22;
        p.invulnTimer = Math.max(p.invulnTimer, 0.26);
        p.vx = dir * 295;
        p.scaleX = 1.18;
        p.scaleY = 0.86;
        this.spawnParticles(p.x + p.w / 2 - dir * 8, p.y + p.h - 2, 10, '#d4a243', 85, 70, 2);
      }
      this.spawnAfterimage(p.x, p.y, p.w, p.h, dir, this.level.playableHero === 'rakhsh' ? '#67e8f9' : '#d4a243', 'dodge');
      soundEngine.playDodge();
      hapticsEngine.trigger('dodge');
    }

    const prevWalkIdx = Math.floor(p.walkDist) % 6;
    if (p.grounded && Math.abs(p.vx) > 8) {
      p.walkDist += Math.abs(p.vx) * dt * 0.088;
      const newWalkIdx = Math.floor(p.walkDist) % 6;
      // Heavy heel-plant earth dust on col 0 & col 3 of Rostam's titan stride
      if (newWalkIdx !== prevWalkIdx && (newWalkIdx === 0 || newWalkIdx === 3)) {
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 3, this.level.palette.tileTrim, 35, 65, 1);
      }
    } else if (p.grounded) {
      p.walkDist = 0;
    }

    if (p.grounded) {
      p.coyoteTimer = COYOTE_DURATION;
      p.airJumpsLeft = p.maxAirJumps;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    // Jump execution (Coyote Time + Double Jump if Hooves of Rakhsh owned; Vault-Evade on Rakhsh)
    if (p.jumpBufferTimer > 0) {
      if (p.coyoteTimer > 0) {
        p.vy = this.level.playableHero === 'rakhsh' ? -345 : JUMP_VELOCITY;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.scaleX = 0.85;
        p.scaleY = 1.18;
        if (this.level.playableHero === 'rakhsh' && moveDir !== 0 && (p.dodgeCooldown ?? 0) <= 0) {
          p.dodgeTimer = Math.max(p.dodgeTimer ?? 0, 0.24);
          p.invulnTimer = Math.max(p.invulnTimer, 0.22);
        }
        soundEngine.playJump();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 5, this.level.palette.cloudGold, 55, 120, 2);
      } else if (p.airJumpsLeft > 0) {
        p.vy = JUMP_VELOCITY * 0.92;
        p.airJumpsLeft -= 1;
        p.jumpBufferTimer = 0;
        p.scaleX = 0.84;
        p.scaleY = 1.2;
        soundEngine.playJump();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 10, '#f59e0b', 80, 90, 2);
      }
    }

    if (input.jumpJustReleased && p.vy < -75) {
      p.vy *= 0.62;
    }

    // Subtle apex hang-time near peak of jump (|vy| < 48) for crisp aerial control
    const apexFactor = !p.grounded && Math.abs(p.vy) < 48 ? 0.68 : 1;
    p.vy = Math.min(440, p.vy + GRAVITY * apexFactor * dt);

    p.x += p.vx * dt;
    let minX = 4;
    let maxX = this.level.levelWidth - p.w - 8;
    if (this.level.playableHero === 'rakhsh') {
      // Khan I: allow defending right beside Sleeping Rostam without ever walking off-camera
      minX = Math.max(16, SLEEPING_ROSTAM_X - 52);
      maxX = this.level.levelWidth - p.w - 14;
    } else if (this.bossArenaLocked) {
      const arenaCamX = Math.max(0, Math.min(Math.max(0, this.level.levelWidth - VIRTUAL_WIDTH), this.level.bossArenaX));
      minX = arenaCamX + 8;
      maxX = arenaCamX + VIRTUAL_WIDTH - p.w - 8;
    }
    if (p.x < minX) {
      p.x = minX;
      p.vx = 0;
    }
    if (p.x > maxX) {
      p.x = maxX;
      p.vx = 0;
    }

    if ((p.mountedTimer ?? 0) > 0) {
      this.platforms = this.platforms.filter((plat) => {
        if (plat.kind !== 'reeds') return true;
        if (!this.overlaps(p.x - 10, p.y, p.w + 20, p.h, plat.x, plat.y, plat.w, plat.h)) return true;
        this.spawnParticles(plat.x + plat.w / 2, plat.y + plat.h * 0.6, 20, '#4d7c3a', 130, 90, 3);
        this.addTrauma(0.2);
        return false;
      });
    }

    this.resolveHorizontalWallOverlap(p);

    const prevBottom = p.y + p.h;
    const wasGrounded = p.grounded;
    p.y += p.vy * dt;
    p.grounded = false;

    for (const plat of this.platforms) {
      if (!this.isPlatformSolid(plat)) continue;
      if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2) {
        if (p.vy >= 0 && prevBottom <= plat.y + 8 && p.y + p.h >= plat.y) {
          if (plat.kind === 'oneway' && input.down) continue;
          p.y = plat.y - p.h;
          p.vy = 0;
          p.grounded = true;
          if (plat.kind === 'solid' && p.x > plat.x + 8 && p.x + p.w < plat.x + plat.w - 8) {
            this.lastSafeX =
              plat.w >= p.w + 28
                ? Math.max(plat.x + 14, Math.min(plat.x + plat.w - p.w - 14, p.x))
                : p.x;
          }
          if (!wasGrounded) {
            p.scaleX = 1.22;
            p.scaleY = 0.78;
            soundEngine.playLand();
            this.spawnParticles(p.x + p.w / 2, p.y + p.h, 4, this.level.palette.tileTrim, 45, 140, 2);
            if (p.plunging) {
              p.plunging = false;
              this.addTrauma(0.32);
              soundEngine.playHeavyHit();
              [-1, 1].forEach((dir) => {
                this.spawnProjectile({
                  fromPlayer: true,
                  kind: 'shockwave',
                  x: p.x + p.w / 2 + dir * 10,
                  y: p.y + p.h - 6,
                  vx: dir * 220,
                  vy: 0,
                  r: 10,
                  damage: 18,
                  maxLife: 0.45,
                  color: '#eab64d',
                });
              });
            }
          }
        }
      }
    }

    if (p.y + p.h > GROUND_Y + 14) {
      if (this.level.mechanicId === 'babr_flame_ward' && p.mythicActiveTimer > 0) {
        p.y = GROUND_Y - p.h;
        p.vy = -265;
        p.grounded = false;
        this.spawnParticles(p.x + p.w / 2, GROUND_Y, 8, '#f4b942', 80, 120, 2);
      } else {
        this.damagePlayer(1, 0);
        p.x = this.lastSafeX;
        p.y = GROUND_Y - p.h - 4;
        p.vx = 0;
        p.vy = -180;
        p.grounded = false;
      }
    }

    // Lock Boss Arena & trigger Lore-Accurate Boss Confrontation Dialogue
    if (
      this.level.mechanicId !== 'zabol_hunt' &&
      !this.level.noBoss &&
      !this.bossArenaLocked &&
      p.x >= this.level.bossArenaX + 36
    ) {
      this.bossArenaLocked = true;
      this.boss.state = 'idle';
      this.boss.stateTimer = Math.max(this.boss.stateTimer, 1.1);
      this.showBanner(`${this.boss.name.toUpperCase()} — ${this.boss.title.toUpperCase()}`);
      soundEngine.playBossTelegraph();
      hapticsEngine.trigger('bossPhase');
      this.dialogueQueue = [];
      this.activeDialogue = null;
      this.queueDialogue(BOSS_INTRO_DIALOGUES[this.boss.id]);
    }

    if (
      this.level.mechanicId === 'zabol_hunt' &&
      p.attackBufferTimer > 0 &&
      p.mythicCooldown <= 0 &&
      (this.prologuePhase === 'hunt' || (this.prologuePhase === 'camp' && Math.abs(p.x + p.w / 2 - 2070) <= 84))
    ) {
      p.attackBufferTimer = 0;
      if (moveDir !== 0) p.facing = moveDir as 1 | -1;
      this.triggerMythicMechanic();
    }

    if (
      this.level.mechanicId === 'oasis_spring' &&
      p.attackBufferTimer > 0 &&
      (this.khan2Phase === 'track_ram' || this.khan2Phase === 'oasis_wash' || this.khan2Phase === 'oasis_hunt')
    ) {
      p.attackBufferTimer = 0;
      if (moveDir !== 0) p.facing = moveDir as 1 | -1;
      if (this.khan2Phase === 'track_ram') {
        this.commandRamRecallOrAnchor();
      } else if (this.khan2Phase === 'oasis_wash') {
        this.washRakhshAtOasis();
      } else if (p.mythicCooldown <= 0) {
        this.fireOasisBowArrow();
      }
    }

    if (this.level.playableHero === 'rakhsh') {
      // Check dodge-flank behind Shir-e Jiyan to expose its back for Keen-Teeth Bite [K]
      const b = this.boss;
      if (b.state !== 'ko' && !b.stalkPhase && ((p.dodgeTimer ?? 0) > 0 || !p.grounded)) {
        const behindLion =
          (p.x + p.w / 2 < b.x + b.w / 2 && b.facing === 1) ||
          (p.x + p.w / 2 > b.x + b.w / 2 && b.facing === -1);
        if (behindLion && Math.abs(p.x - b.x) < 120) {
          if ((b.backExposedTimer ?? 0) < 0.8) {
            p.spirit = Math.min(p.maxSpirit, p.spirit + 16);
            this.spawnParticles(b.x + b.w / 2, b.y + 8, 8, '#fde047', 85, 70, 2);
          }
          b.backExposedTimer = Math.max(b.backExposedTimer ?? 0, 1.5);
        }
      }

      if ((p.bitePhase ?? 'none') !== 'none') {
        p.biteTimer = (p.biteTimer ?? 0) - dt;
        if (p.bitePhase === 'windup' && (p.biteTimer ?? 0) <= 0) {
          p.bitePhase = 'active';
          p.biteTimer = 0.15;
          p.vx = p.facing * 270;
          this.performRakhshBiteHitbox();
        } else if (p.bitePhase === 'active' && (p.biteTimer ?? 0) <= 0) {
          p.bitePhase = 'recovery';
          p.biteTimer = 0.11;
          p.vx *= 0.55;
        } else if (p.bitePhase === 'recovery' && (p.biteTimer ?? 0) <= 0) {
          p.bitePhase = 'none';
        }
      }
    }

    if (p.attackBufferTimer > 0 && p.attackPhase === 'none' && (p.bitePhase ?? 'none') === 'none') {
      p.attackBufferTimer = 0;
      if (this.level.mechanicId === 'zabol_hunt' && this.prologuePhase === 'courtyard') {
        this.showBanner('MEET ZAL, RUDABEH & MOUNT RAKHSH AT GATE →');
      } else if (this.level.mechanicId === 'oasis_spring' && this.khan2Phase === 'march') {
        this.showBanner('LEAN ON ZUPIN & MARCH EAST THROUGH HEAT →');
      } else {
        p.attackPhase = 'windup';
        p.attackTimer = this.level.playableHero === 'rakhsh' ? 0.11 : 0.055;
        p.attackCombo = (p.attackCombo + 1) % 3;
        if (!p.grounded && input.down) {
          p.plunging = true;
          p.vy = Math.max(p.vy, 290);
        }
        if (moveDir !== 0) p.facing = moveDir as 1 | -1;
        soundEngine.playSwing();
      }
    }

    if (p.attackPhase !== 'none') {
      p.attackTimer -= dt;
      if (p.attackPhase === 'windup' && p.attackTimer <= 0) {
        p.attackPhase = 'active';
        p.attackTimer = this.level.playableHero === 'rakhsh' ? 0.14 : 0.13;
        if (p.grounded) {
          p.vx = p.facing * Math.max(Math.abs(p.vx) * 0.75, 125);
          this.spawnParticles(p.x + p.w / 2 + p.facing * 24, p.y + p.h - 4, 4, '#d4a243', 65, 80, 2);
        }
        this.addTrauma(0.14);
        this.performMeleeHitbox();
      } else if (p.attackPhase === 'active' && p.attackTimer <= 0) {
        p.attackPhase = 'recovery';
        p.attackTimer = this.level.playableHero === 'rakhsh' ? 0.10 : 0.085;
        p.vx *= 0.65;
      } else if (p.attackPhase === 'recovery' && p.attackTimer <= 0) {
        p.attackPhase = 'none';
      }
    }

    const nearLantern = this.level.mechanicId === 'kamand_lasso' && this.props.some(
      (pr) => pr.kind === 'grapple_lantern' && Math.hypot(pr.x - (p.x + p.w / 2), pr.y - (p.y + p.h / 2)) < 190
    );
    if (
      input.mythicJustPressed &&
      p.mythicCooldown <= 0 &&
      (p.spirit >=
        (this.level.mechanicId === 'oasis_spring' && this.khan2Phase === 'track_ram'
          ? KHAN2_RAM_CHARGE_COST
          : MYTHIC_SPIRIT_COST) ||
        nearLantern ||
        this.level.mechanicId === 'zabol_hunt' ||
        this.level.playableHero === 'rakhsh' ||
        (this.level.mechanicId === 'oasis_spring' &&
          (this.khan2Phase === 'oasis_wash' || this.khan2Phase === 'oasis_hunt')))
    ) {
      this.triggerMythicMechanic();
    }
  }

  private castPrologueKamand(): void {
    const p = this.player;
    soundEngine.playMythicSkill();
    this.addTrauma(0.18);
    const spawnX = p.x + (p.facing === 1 ? p.w + 4 : -4);
    this.spawnProjectile({
      fromPlayer: true,
      kind: 'kamand_rope',
      x: spawnX,
      y: p.y + p.h * 0.46,
      vx: p.facing * 430,
      vy: 0,
      r: 14,
      damage: 10,
      maxLife: 0.62,
      color: '#d4a243',
    });
    this.spawnParticles(spawnX, p.y + p.h * 0.42, 8, '#eab64d', 90, 60, 2);
  }

  private ignitePrologueCampfire(): void {
    if (this.fireLit) return;
    const p = this.player;
    const brush = this.props.find((pr) => pr.kind === 'brushpile');
    if (brush) brush.used = true;
    this.fireLit = true;
    this.prologuePhase = 'sleep_fade';
    this.prologueTimer = 2.6;
    p.facing = p.x < 2070 ? 1 : -1;
    p.vx = 0;
    soundEngine.playMythicSkill();
    this.addTrauma(0.2);
    this.spawnParticles(2070, GROUND_Y - 12, 26, '#fb923c', 110, 130, 3);
    this.spawnParticles(2070, GROUND_Y - 14, 16, '#fef08a', 80, 110, 2);
    this.showBanner('CAMPFIRE KINDLED — ENTERING KHAN I');
    this.dialogueQueue = [];
    this.activeDialogue = null;
    this.queueDialogue([PROLOGUE_DIALOGUES.campSleep]);
  }

  private updatePrologue(dt: number): void {
    const p = this.player;

    if (this.prologuePhase === 'courtyard') {
      for (const npc of this.prologueNpcs) {
        npc.facing = p.x + p.w / 2 < npc.x + npc.w / 2 ? -1 : 1;
        if (!npc.talked && Math.abs(p.x + p.w / 2 - (npc.x + npc.w / 2)) <= 64) {
          npc.talked = true;
          this.dialogueQueue = [];
          this.activeDialogue = null;
          if (npc.id === 'zal') {
            npc.state = 'blessing';
            this.queueDialogue([PROLOGUE_DIALOGUES.zalBlessing]);
            this.showBanner('ZAL BLESSES ROSTAM’S QUEST');
          } else {
            npc.state = 'weeping';
            this.queueDialogue([PROLOGUE_DIALOGUES.rudabehFarewell, PROLOGUE_DIALOGUES.rostamReply]);
            this.showBanner('FAREWELL TO RUDABEH');
          }
        }
      }

      if (p.x >= 530 && !this.gateMounted) {
        this.gateMounted = true;
        p.mountedTimer = 999;
        p.facing = 1;
        this.prologuePhase = 'hunt';
        soundEngine.playMythicSkill();
        this.addTrauma(0.24);
        this.spawnParticles(p.x + p.w / 2, p.y + p.h * 0.6, 18, '#d4a243', 120, 90, 2);
        this.showBanner('MOUNTED RAKHSH — CAST KAMAND [J / K] ON AN ONAGER!');
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue([PROLOGUE_DIALOGUES.mountRakhsh]);
      }
      return;
    }

    if (this.prologuePhase === 'hunt') {
      p.mountedTimer = Math.max(p.mountedTimer ?? 0, 99);
      if (p.x < 580) {
        p.x = 580;
        p.vx = Math.max(0, p.vx);
      }
      if (!this.onagerHunted && p.x > 1855) {
        p.x = 1855;
        p.vx = Math.min(0, p.vx);
        if (!this.mechanicBanner) {
          this.showBanner('SNARE AN ONAGER WITH KAMAND [J / K] FIRST!');
        }
      }

      for (const onager of this.onagers) {
        onager.animTime += dt;
        if (onager.state === 'snared') {
          if (onager.snareTimer > 0) {
            onager.snareTimer = Math.max(0, onager.snareTimer - dt);
            const pullDir = Math.sign(p.x - onager.x) || -1;
            onager.x += pullDir * 72 * dt;
            onager.x = Math.max(860, Math.min(1835, onager.x));
          }
          onager.vx = 0;
          continue;
        }
        const dx = onager.x + onager.w / 2 - (p.x + p.w / 2);
        if (Math.abs(dx) < 230 && onager.state === 'idle') {
          onager.state = 'run';
          onager.facing = dx >= 0 ? 1 : -1;
        }
        if (onager.state === 'run') {
          const speed = 152 + onager.id * 14;
          onager.vx = onager.facing * speed;
          onager.x += onager.vx * dt;
          if (onager.x <= 860) {
            onager.x = 860;
            onager.facing = 1;
          } else if (onager.x >= 1835) {
            onager.x = 1835;
            onager.facing = -1;
          }
        }
      }

      if (this.onagerHunted && p.x >= 1925) {
        this.prologuePhase = 'camp';
        p.mountedTimer = 0;
        this.showBanner('EVENING CAMP — SPARK DRY BRUSH [J / K]');
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue([PROLOGUE_DIALOGUES.campArrived]);
      }
      return;
    }

    if (this.prologuePhase === 'camp') {
      p.mountedTimer = 0;
      if (p.x < 1915) {
        p.x = 1915;
        p.vx = Math.max(0, p.vx);
      }
      return;
    }

    if (this.prologuePhase === 'sleep_fade') {
      p.mountedTimer = 0;
      p.vx = 0;
      this.prologueTimer = Math.max(0, this.prologueTimer - dt);
      if (Math.random() < dt * 8) {
        this.spawnParticles(2070 + (Math.random() - 0.5) * 14, GROUND_Y - 12, 1, '#fbbf24', 25, -45, 2);
      }
      if (this.prologueTimer <= 0) {
        this.highestReachedStage = Math.max(this.highestReachedStage, 1);
        this.score += 300;
        this.bestScore = Math.max(this.bestScore, this.score);
        this.loadStage(1, true, true);
      }
    }
  }

  /**
   * Revamped Level-4 Khan II Desert Gauntlet (3,860px):
   * 4 escalating environmental puzzles built around active Celestial Ram synergy:
   * - Trial 1: Mirage Chasm + Sandstone Monolith smash ([K] Ram Charge)
   * - Trial 2: Split-Level Scorching Sea + Thermal Vent Purification -> Turquoise Wind Updrafts
   * - Trial 3: Anchor-Climb ([J]) + High Sky-Bridge Relay while Ram charges underneath
   * - Trial 4: Rhythmic Solar Geysers + Collapsed Archway Domino Mirage Climax -> Miraculous Oasis
   */
  private buildKhan2Course(): void {
    const platforms: PlatformDef[] = [
      // ACT 0: Scorching March & Prayer Collapse (x=0..755)
      { x: 0, y: GROUND_Y, w: 755, h: 50, kind: 'solid' },
      { x: 265, y: GROUND_Y - 36, w: 76, h: 10, kind: 'oneway' },

      // TRIAL 1 (x=755..1230): Mirage Chasm & First Cracked Sandstone Monolith
      { x: 795, y: GROUND_Y - 38, w: 68, h: 12, kind: 'mirage' },
      { x: 910, y: GROUND_Y - 68, w: 70, h: 12, kind: 'mirage' },
      { x: 1005, y: GROUND_Y, w: 225, h: 50, kind: 'solid' },
      { x: 1052, y: GROUND_Y - 84, w: 22, h: 84, kind: 'barricade' },

      // TRIAL 2 (x=1230..1860): Split-Level Scorching Sea & Purified Thermal Updrafts
      { x: 1295, y: GROUND_Y, w: 92, h: 50, kind: 'solid' },
      { x: 1445, y: GROUND_Y, w: 115, h: 50, kind: 'solid' },
      { x: 1460, y: GROUND_Y - 84, w: 22, h: 84, kind: 'barricade' },
      { x: 1248, y: GROUND_Y - 44, w: 72, h: 10, kind: 'oneway' },
      { x: 1358, y: GROUND_Y - 82, w: 72, h: 12, kind: 'mirage' },
      { x: 1470, y: GROUND_Y - 82, w: 68, h: 10, kind: 'oneway' },
      { x: 1578, y: GROUND_Y - 62, w: 76, h: 12, kind: 'mirage' },
      { x: 1690, y: GROUND_Y, w: 170, h: 50, kind: 'solid' },

      // TRIAL 3 (x=1860..2500): Anchor-Climb & High Sky-Bridge Relay
      { x: 1755, y: GROUND_Y - 44, w: 66, h: 12, kind: 'mirage' },
      { x: 1852, y: GROUND_Y - 86, w: 68, h: 12, kind: 'mirage' },
      { x: 1945, y: GROUND_Y - 86, w: 110, h: 14, kind: 'oneway' },
      { x: 1860, y: GROUND_Y, w: 175, h: 50, kind: 'solid' },
      { x: 1995, y: GROUND_Y - 84, w: 22, h: 84, kind: 'barricade' },
      { x: 2092, y: GROUND_Y - 86, w: 74, h: 12, kind: 'mirage' },
      { x: 2204, y: GROUND_Y - 62, w: 78, h: 12, kind: 'mirage' },
      { x: 2145, y: GROUND_Y, w: 64, h: 50, kind: 'solid' },
      { x: 2325, y: GROUND_Y, w: 175, h: 50, kind: 'solid' },

      // TRIAL 4 (x=2500..3255): Shifting Mirage Gauntlet & Collapsed Archway Finale
      { x: 2545, y: GROUND_Y - 42, w: 68, h: 12, kind: 'mirage' },
      { x: 2630, y: GROUND_Y, w: 78, h: 50, kind: 'solid' },
      { x: 2652, y: GROUND_Y - 78, w: 66, h: 10, kind: 'oneway' },
      { x: 2745, y: GROUND_Y - 46, w: 64, h: 12, kind: 'mirage' },
      { x: 2835, y: GROUND_Y, w: 115, h: 50, kind: 'solid' },
      { x: 2920, y: GROUND_Y - 84, w: 22, h: 84, kind: 'barricade' },
      { x: 2985, y: GROUND_Y - 36, w: 60, h: 12, kind: 'mirage' },
      { x: 3082, y: GROUND_Y - 66, w: 60, h: 12, kind: 'mirage' },
      { x: 3086, y: GROUND_Y, w: 50, h: 50, kind: 'solid' },
      { x: 3168, y: GROUND_Y - 36, w: 56, h: 12, kind: 'mirage' },

      // ACT V: Miraculous Oasis Spring & Lush Meadow (x=3255..3860)
      { x: 3255, y: GROUND_Y, w: 605, h: 50, kind: 'solid' },
    ];

    const hazards: HazardDef[] = [
      // Quicksand chasms between solid islands
      { x: 755, y: GROUND_Y + 6, w: 250, h: 42, kind: 'quicksand' },
      { x: 1230, y: GROUND_Y + 6, w: 65, h: 42, kind: 'quicksand' },
      { x: 1387, y: GROUND_Y + 6, w: 58, h: 42, kind: 'quicksand' },
      { x: 1560, y: GROUND_Y + 6, w: 130, h: 42, kind: 'quicksand' },
      { x: 2035, y: GROUND_Y + 6, w: 110, h: 42, kind: 'quicksand' },
      { x: 2209, y: GROUND_Y + 6, w: 116, h: 42, kind: 'quicksand' },
      { x: 2500, y: GROUND_Y + 6, w: 130, h: 42, kind: 'quicksand' },
      { x: 2708, y: GROUND_Y + 6, w: 127, h: 42, kind: 'quicksand' },
      { x: 2950, y: GROUND_Y + 6, w: 136, h: 42, kind: 'quicksand' },
      { x: 3136, y: GROUND_Y + 6, w: 119, h: 42, kind: 'quicksand' },

      // Desert Thermal Vents (Rhythmic heat geysers — Ram purifies them into Turquoise Wind Updrafts!)
      { x: 1326, y: GROUND_Y - 12, w: 30, h: 14, kind: 'lava_vent' },
      { x: 1894, y: GROUND_Y - 12, w: 30, h: 14, kind: 'lava_vent' },
      { x: 2162, y: GROUND_Y - 12, w: 30, h: 14, kind: 'lava_vent' },
      { x: 2654, y: GROUND_Y - 12, w: 30, h: 14, kind: 'lava_vent' },
      { x: 3096, y: GROUND_Y - 12, w: 30, h: 14, kind: 'lava_vent' },
    ];

    const props: StagePropDef[] = [
      { x: 220, y: GROUND_Y, kind: 'desert_cairn' },
      { x: 540, y: GROUND_Y, kind: 'desert_cairn' },
      { x: KHAN2_FOUNTAIN_XS[0], y: GROUND_Y, kind: 'oasis_fountain' },
      { x: KHAN2_FOUNTAIN_XS[1], y: GROUND_Y, kind: 'oasis_fountain' },
      { x: 1498, y: GROUND_Y - 104, kind: 'pomegranate_pickup' },
      { x: 1730, y: GROUND_Y, kind: 'desert_cairn' },
      { x: 2177, y: GROUND_Y - 122, kind: 'pomegranate_pickup' },
      { x: KHAN2_FOUNTAIN_XS[2], y: GROUND_Y, kind: 'oasis_fountain' },
      { x: KHAN2_FOUNTAIN_XS[3], y: GROUND_Y, kind: 'oasis_fountain' },
      { x: 3290, y: GROUND_Y, kind: 'cypress' },
      { x: KHAN2_OASIS_SPRING_X, y: GROUND_Y, kind: 'oasis_spring_pool' },
      { x: 3580, y: GROUND_Y, kind: 'cypress' },
      { x: 3760, y: GROUND_Y, kind: 'cypress' },
    ];

    this.level = {
      ...this.level,
      levelWidth: KHAN2_LEVEL_WIDTH,
      bossArenaX: KHAN2_LEVEL_WIDTH - 480,
      platforms,
      hazards,
      props,
    };
    this.platforms = platforms.map((pl) => ({ ...pl }));
    this.props = props.map((pr) => ({ ...pr }));
  }

  /**
   * Returns 0..1 stability for Mirage platforms in Khan II so renderer can pulse/flicker
   * cleanly during the last ~1.4s before a crystallized Mirage dissolves back into mist.
   */
  public getMirageStability(plat: PlatformDef): number {
    if (plat.kind !== 'mirage') return 1;
    const platCenter = plat.x + plat.w / 2;
    let best = 0;

    if (this.player.mythicActiveTimer > 0) {
      best = Math.max(best, Math.min(1, this.player.mythicActiveTimer / 1.4));
    }
    if (this.ram.active) {
      const ramCenter = this.ram.x + this.ram.w / 2;
      if (Math.abs(ramCenter - platCenter) <= 130) {
        best = 1;
      }
    }
    for (const tr of this.ramTracks) {
      if (Math.abs(tr.x - platCenter) <= 105) {
        best = Math.max(best, Math.min(1, tr.life / 1.6));
      }
    }
    return best;
  }

  /**
   * Khan II Desert Thermal Vent state:
   * - If the Celestial Ram is within 105px or recently charged across (track within 72px),
   *   its Yazdani aura purifies the vent into a safe, high-launching Turquoise Wind Updraft!
   * - Otherwise cycles rhythmically (2.8s): dormant -> telegraph -> erupting.
   */
  public getThermalVentState(haz: HazardDef): 'dormant' | 'telegraph' | 'erupting' | 'updraft' {
    if (this.level.mechanicId !== 'oasis_spring' || haz.kind !== 'lava_vent') {
      return 'erupting';
    }
    const cx = haz.x + haz.w / 2;
    if (this.ram.active) {
      const ramCenter = this.ram.x + this.ram.w / 2;
      if (Math.abs(ramCenter - cx) <= 105) {
        return 'updraft';
      }
    }
    if (this.ramTracks.some((tr) => Math.abs(tr.x - cx) <= 72 && tr.life > 0.3)) {
      return 'updraft';
    }
    const phase = ((this.worldTime + haz.x * 0.009) % 2.8) / 2.8;
    if (phase < 0.50) return 'dormant';
    if (phase < 0.72) return 'telegraph';
    return 'erupting';
  }

  private commandRamRecallOrAnchor(): void {
    const p = this.player;
    const ram = this.ram;
    if (!ram.active || this.khan2Phase !== 'track_ram' || this.ramCommandCooldown > 0) return;
    if (ram.state === 'charge') return;

    this.ramCommandCooldown = 0.35;
    const pCenter = p.x + p.w / 2;
    const ramCenter = ram.x + ram.w / 2;
    const dist = Math.abs(ramCenter - pCenter);

    if (dist <= 86) {
      ram.anchored = !ram.anchored;
      ram.vx = 0;
      ram.state = 'cry';
      ram.stateTimer = 0.36;
      if (ram.anchored) {
        soundEngine.playPickup();
        this.spawnParticles(ramCenter, GROUND_Y - 12, 16, '#fde047', 95, -55, 2);
        this.showBanner('RAM ANCHORED — MIRAGE & UPDRAFT AURA LOCKED!');
      } else {
        soundEngine.playJump();
        this.spawnParticles(ramCenter, GROUND_Y - 12, 12, '#67e8f9', 80, -45, 2);
        this.showBanner('RAM RELEASED — FOLLOWING ROSTAM');
      }
      return;
    }

    // Recall Ram briskly toward Rostam (leaping over pits if needed, stopping only at unbroken barriers)
    ram.anchored = false;
    const dir = (pCenter >= ramCenter ? 1 : -1) as 1 | -1;
    ram.facing = dir;
    const barrierBetween = this.platforms.find(
      (pl) =>
        pl.kind === 'barricade' &&
        pl.x > Math.min(ramCenter, pCenter) &&
        pl.x < Math.max(ramCenter, pCenter)
    );
    if (barrierBetween) {
      ram.state = 'cry';
      ram.stateTimer = 0.4;
      soundEngine.playBossTelegraph();
      this.showBanner('SANDSTONE MONOLITH BLOCKS RAM! PRESS [K] TO SHATTER IT');
      return;
    }

    ram.state = 'leap';
    ram.vy = -295;
    ram.chargeTargetX = pCenter;
    soundEngine.playJump();
    this.spawnParticles(ramCenter, GROUND_Y - 8, 12, '#22d3ee', 80, -65, 2);
    this.showBanner('CELESTIAL RAM LEAPS TO YOUR SIDE!');
  }

  private washRakhshAtOasis(): void {
    const p = this.player;
    if (this.rakhshWashed || this.khan2Phase !== 'oasis_wash') return;
    const springCenter = KHAN2_OASIS_SPRING_X + 35;
    if (Math.abs(p.x + p.w / 2 - springCenter) > 105) {
      this.showBanner('MOVE BESIDE RAKHSH & OASIS SPRING [J / K]!');
      return;
    }
    const rakhshX = KHAN2_OASIS_RAKHSH_X;
    this.rakhshWashed = true;
    this.khan2Phase = 'oasis_hunt';
    this.khan2Timer = 0.72;
    p.facing = p.x + p.w / 2 <= rakhshX ? 1 : -1;
    if (Math.abs(p.x + p.w / 2 - rakhshX) < 26) {
      p.x = KHAN2_OASIS_RAKHSH_X - 46;
      p.facing = 1;
    }
    p.desertHeat = 0;
    this.score += 250;
    this.bestScore = Math.max(this.bestScore, this.score);
    soundEngine.playPickup();
    this.spawnParticles(rakhshX, GROUND_Y - 18, 28, '#22d3ee', 140, 120, 3);
    this.spawnParticles(rakhshX, GROUND_Y - 22, 18, '#fde047', 110, 95, 2);
    this.dialogueQueue = [];
    this.activeDialogue = null;
    this.queueDialogue([KHAN2_DIALOGUES.washedRakhsh]);
    this.showBanner('RAKHSH RADIANT! HUNT ONAGER WITH BOW [J / K] →');
  }

  private fireOasisBowArrow(): void {
    const p = this.player;
    p.mythicCooldown = 0.48;
    p.mythicCastTimer = 0.44;
    if (p.grounded) {
      p.vx *= 0.2;
    }
    soundEngine.playSwing();
    const spawnX = p.x + (p.facing === 1 ? p.w + 4 : -4);
    this.spawnProjectile({
      fromPlayer: true,
      kind: 'arrow',
      x: spawnX,
      y: p.y + 18,
      vx: p.facing * 440,
      vy: 0,
      r: 10,
      damage: 25,
      maxLife: 0.75,
      color: '#fde047',
    });
    this.spawnParticles(spawnX, p.y + 18, 6, '#fef08a', 70, 50, 2);
  }

  private updateKhan2(dt: number, input: InputState): void {
    const p = this.player;
    for (let i = this.ramTracks.length - 1; i >= 0; i--) {
      this.ramTracks[i].life -= dt;
      if (this.ramTracks[i].life <= 0) {
        this.ramTracks.splice(i, 1);
      }
    }

    if (this.khan2Phase === 'march') {
      const moveHeat = Math.abs(p.vx) > 10 ? 15.5 : 5.5;
      const nextHeat = Math.min(100, p.desertHeat + dt * moveHeat);
      p.desertHeat = p.x < 460 ? Math.min(88, nextHeat) : nextHeat;
      if (p.desertHeat >= 65 && Math.random() < dt * 7) {
        this.spawnParticles(p.x + p.w / 2, p.y + 4, 1, '#f97316', 20, -24, 2);
      }
      if (p.x >= 595 || (p.x >= 460 && p.desertHeat >= 96)) {
        this.khan2Phase = 'collapse';
        this.khan2Timer = 3.2;
        p.vx = 0;
        p.desertHeat = 98;
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue([KHAN2_DIALOGUES.collapse]);
        this.showBanner('EXHAUSTED — ROSTAM PRAYS TO YAZDAN');
      }
      return;
    }

    if (this.khan2Phase === 'collapse') {
      p.vx = 0;
      this.khan2Timer = Math.max(0, this.khan2Timer - dt);
      if (
        this.khan2Timer <= 2.5 &&
        (input.jumpJustPressed || input.attackJustPressed || input.mythicJustPressed)
      ) {
        this.khan2Timer = 0;
      }
      if (this.khan2Timer <= 0) {
        this.khan2Phase = 'track_ram';
        this.ram.active = true;
        this.ram.x = Math.min(730, Math.max(660, p.x + 76));
        this.ram.y = GROUND_Y - this.ram.h;
        this.ram.facing = 1;
        this.ram.waypointIndex = 0;
        this.ram.state = 'look_back';
        this.ram.stateTimer = 0.6;
        this.ramTracks.push({ x: this.ram.x + 14, y: GROUND_Y, life: 9.0 });
        p.desertHeat = 46;
        soundEngine.playMythicSkill();
        this.spawnParticles(this.ram.x + 14, GROUND_Y - 12, 20, '#22d3ee', 120, -80, 2);
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue([KHAN2_DIALOGUES.ramAppear]);
        this.showBanner('COMMAND RAM: [K] CHARGE BARRIERS & MIRAGES · [J] CALL / ANCHOR');
      }
      return;
    }

    if (this.khan2Phase === 'track_ram') {
      const pCenter = p.x + p.w / 2;
      const onTrail =
        this.isPlayerInRamSanctuary() ||
        p.mythicActiveTimer > 0 ||
        this.ramTracks.some((tr) => Math.abs(pCenter - tr.x) <= 75);
      const sorushBonus = this.hasRelic('sorush_whisper') ? 1.45 : 1;

      if (onTrail) {
        p.desertHeat = Math.max(18, p.desertHeat - dt * 26 * sorushBonus);
      } else {
        const lateHeatScale = p.x > 2450 ? 1.2 : 1.0;
        p.desertHeat = Math.min(100, p.desertHeat + dt * (this.hasRelic('sorush_whisper') ? 13 : 18.5) * lateHeatScale);
        if (p.desertHeat >= 75 && Math.random() < dt * 8) {
          this.spawnParticles(pCenter, p.y + 4, 1, '#f97316', 20, -25, 2);
        }
        if (p.desertHeat >= 100) {
          p.desertHeat = 60;
          this.damagePlayer(1, -p.facing * 50);
          this.showBanner('LOST THE RAM TRAIL! PRESS [K] OR FOLLOW TURQUOISE TRACKS');
        }
      }

      if (p.x >= KHAN2_OASIS_TRIGGER_X) {
        this.khan2Phase = 'oasis_wash';
        p.desertHeat = 0;
        p.hp = p.maxHp;
        this.ram.anchored = false;
        this.ram.x = KHAN2_OASIS_RAM_X;
        this.ram.y = GROUND_Y - this.ram.h;
        this.ram.state = 'idle';
        this.ram.facing = 1;
        soundEngine.playFanfare(true);
        this.spawnParticles(KHAN2_OASIS_SPRING_X, GROUND_Y - 28, 36, '#22d3ee', 160, 120, 3);
        this.spawnParticles(KHAN2_OASIS_SPRING_X, GROUND_Y - 20, 24, '#4ade80', 140, 100, 2);
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue([KHAN2_DIALOGUES.oasisReached]);
        this.showBanner('MIRACULOUS OASIS! WASH RAKHSH BY SPRING [J / K]');
      }
      return;
    }

    if (this.khan2Phase === 'oasis_wash' || this.khan2Phase === 'oasis_hunt') {
      p.desertHeat = 0;
      if (p.x < KHAN2_OASIS_START_X) {
        p.x = KHAN2_OASIS_START_X;
        p.vx = Math.max(0, p.vx);
      }
      this.khan2Timer = Math.max(0, this.khan2Timer - dt);

      if (this.khan2Phase === 'oasis_hunt' && this.onagers.length > 0 && !this.onagerHunted) {
        const o = this.onagers[0];
        o.animTime += dt;
        o.state = 'run';
        if (o.vx === 0) o.vx = -125;
        o.x += o.vx * dt;
        if (o.x <= KHAN2_OASIS_RAKHSH_X + 65) {
          o.x = KHAN2_OASIS_RAKHSH_X + 65;
          o.facing = 1;
          o.vx = 125;
        } else if (o.x >= KHAN2_LEVEL_WIDTH - 80) {
          o.x = KHAN2_LEVEL_WIDTH - 80;
          o.facing = -1;
          o.vx = -125;
        }
      }
      return;
    }

    if (this.khan2Phase === 'oasis_oath') {
      p.desertHeat = 0;
      p.vx = 0;
      this.khan2Timer = Math.max(0, this.khan2Timer - dt);
      if (this.khan2Timer <= 0) {
        this.score += 350;
        this.bestScore = Math.max(this.bestScore, this.score);
        this.highestReachedStage = Math.max(this.highestReachedStage, 3);
        this.outcome = 'stage_clear';
        hapticsEngine.trigger('khanClear');
        this.outcomeDelayTimer = 0.25;
      }
    }
  }

  private resolveHorizontalWallOverlap(ent: { x: number; y: number; w: number; h: number; vx: number }): void {
    for (const plat of this.platforms) {
      if (plat.kind === 'barricade' || plat.kind === 'reeds') {
        if (this.overlaps(ent.x, ent.y, ent.w, ent.h, plat.x, plat.y, plat.w, plat.h)) {
          if (ent.vx > 0) ent.x = plat.x - ent.w;
          else if (ent.vx < 0) ent.x = plat.x + plat.w;
          else {
            ent.x = ent.x + ent.w / 2 <= plat.x + plat.w / 2 ? plat.x - ent.w : plat.x + plat.w;
          }
          ent.vx = 0;
        }
      }
    }
  }

  public isPlatformSolid(plat: PlatformDef): boolean {
    if (plat.kind === 'reeds') {
      return false;
    }
    if (plat.kind === 'mirage') {
      return this.getMirageStability(plat) > 0;
    }
    if (plat.kind === 'glamour') {
      return this.player.mythicActiveTimer > 0;
    }
    return true;
  }

  private awakenNearbyKhan2Fountains(ramCenter: number): void {
    for (let idx = 0; idx < KHAN2_FOUNTAIN_XS.length; idx++) {
      if ((this.ram.blessedFountains & (1 << idx)) !== 0) continue;
      const fx = KHAN2_FOUNTAIN_XS[idx];
      if (Math.abs(ramCenter - fx) <= 44) {
        this.ram.blessedFountains |= 1 << idx;
        this.player.desertHeat = Math.max(0, this.player.desertHeat - 45);
        this.player.spirit = Math.min(this.player.maxSpirit, this.player.spirit + 30);
        this.score += 150;
        this.bestScore = Math.max(this.bestScore, this.score);
        soundEngine.playPickup();
        this.spawnParticles(fx, GROUND_Y - 22, 24, '#67e8f9', 120, -90, 2);
        this.spawnParticles(fx, GROUND_Y - 18, 12, '#fde047', 90, -70, 2);
        this.showBanner('SUN-FOUNTAIN AWAKENED — HEAT COOLED!');
      }
    }
  }

  private updateRamGuardian(dt: number): void {
    const ram = this.ram;
    const p = this.player;
    ram.animTime += dt;
    if (ram.barkCooldown > 0) ram.barkCooldown = Math.max(0, ram.barkCooldown - dt);

    if (
      this.khan2Phase === 'oasis_wash' ||
      this.khan2Phase === 'oasis_hunt' ||
      this.khan2Phase === 'oasis_oath'
    ) {
      ram.vx = 0;
      ram.anchored = false;
      ram.x = KHAN2_OASIS_RAM_X;
      ram.y = GROUND_Y - ram.h;
      ram.facing = 1;
      ram.state = 'idle';
      return;
    }

    const pCenter = p.x + p.w / 2;
    const ramCenter = ram.x + ram.w / 2;
    const trackLife = ram.state === 'charge' ? 6.2 : 5.2;
    if (
      this.ramTracks.length === 0 ||
      Math.abs(this.ramTracks[this.ramTracks.length - 1].x - ramCenter) >= 26
    ) {
      this.ramTracks.push({ x: ramCenter, y: GROUND_Y, life: trackLife });
    }
    this.awakenNearbyKhan2Fountains(ramCenter);

    if (ram.state === 'charge') {
      ram.anchored = false;
      ram.stateTimer -= dt;
      const dxCharge = ram.chargeTargetX - ramCenter;
      const stepDir = Math.abs(dxCharge) > 8 ? (Math.sign(dxCharge) as 1 | -1) : ram.facing;
      ram.facing = stepDir;
      ram.vx = stepDir * 355;
      ram.x += ram.vx * dt;
      ram.y = GROUND_Y - ram.h;
      ram.x = Math.max(20, Math.min(this.level.levelWidth - ram.w - 20, ram.x));

      if (Math.random() < dt * 32) {
        this.spawnParticles(ram.x + ram.w / 2, ram.y + ram.h / 2, 2, '#67e8f9', 95, -40, 2);
      }

      // Shatter Cracked Sandstone Monoliths (barricades) in the Ram's path!
      let smashedBarrier = false;
      this.platforms = this.platforms.filter((plat) => {
        if (plat.kind !== 'barricade') return true;
        if (!this.overlaps(ram.x - 10, ram.y - 24, ram.w + 20, ram.h + 28, plat.x, plat.y, plat.w, plat.h)) {
          return true;
        }
        smashedBarrier = true;
        this.spawnParticles(plat.x + plat.w / 2, plat.y + plat.h * 0.5, 26, '#d4a243', 165, 145, 3);
        this.spawnParticles(plat.x + plat.w / 2, plat.y + plat.h * 0.4, 16, '#67e8f9', 140, 120, 2);
        return false;
      });
      if (smashedBarrier) {
        this.hitstopTimer = 0.045;
        this.addTrauma(0.38);
        soundEngine.playShieldBreak();
        hapticsEngine.trigger('hitHeavy');
        this.score += 120;
        this.bestScore = Math.max(this.bestScore, this.score);
        this.showBanner('CELESTIAL RAM SHATTERED THE SANDSTONE MONOLITH!');
      }

      // Awaken fountains along charge path
      this.awakenNearbyKhan2Fountains(ram.x + ram.w / 2);

      // Keep gliding over quicksand pits until reaching solid desert ground
      const overPit = this.level.hazards.some(
        (h) => h.kind === 'quicksand' && ram.x + ram.w > h.x - 4 && ram.x < h.x + h.w + 4
      );
      if (overPit && Math.abs(ram.chargeTargetX - (ram.x + ram.w / 2)) < 28) {
        ram.chargeTargetX += ram.facing * 75;
      }
      if (!overPit && (ram.stateTimer <= 0 || Math.abs(ram.chargeTargetX - (ram.x + ram.w / 2)) < 16)) {
        ram.state = 'idle';
        ram.stateTimer = 0.4;
        ram.vx = 0;
      }
      return;
    }

    if (ram.state === 'leap') {
      const dxLeap = (ram.chargeTargetX || pCenter) - ramCenter;
      const leapDir = Math.abs(dxLeap) > 12 ? (Math.sign(dxLeap) as 1 | -1) : ram.facing;
      ram.facing = leapDir;
      ram.vx = leapDir * Math.min(285, Math.max(175, Math.abs(dxLeap) * 2.1));
      ram.vy += GRAVITY * dt;
      ram.x += ram.vx * dt;
      ram.y += ram.vy * dt;
      ram.x = Math.max(20, Math.min(this.level.levelWidth - ram.w - 20, ram.x));
      if (ram.y + ram.h >= GROUND_Y) {
        ram.y = GROUND_Y - ram.h;
        ram.vy = 0;
        ram.vx = 0;
        // If landing directly above a quicksand pit, hop once more toward target!
        const landedOverPit = this.level.hazards.some(
          (h) => h.kind === 'quicksand' && ram.x + ram.w > h.x + 2 && ram.x < h.x + h.w - 2
        );
        if (landedOverPit) {
          ram.vy = -260;
        } else {
          ram.state = 'idle';
          ram.stateTimer = 0.3;
          this.spawnParticles(ram.x + ram.w / 2, GROUND_Y, 8, '#67e8f9', 60, -80, 2);
        }
      }
      return;
    }

    if (ram.state === 'cry') {
      ram.stateTimer -= dt;
      ram.vx = 0;
      if (Math.random() < dt * 16) {
        this.spawnParticles(ramCenter, ram.y + 4, 1, '#67e8f9', 50, -55, 2);
      }
      if (ram.stateTimer <= 0) {
        ram.state = 'idle';
        ram.stateTimer = 0.25;
      }
      return;
    }

    // Anchored Mode ([J]): Hold Sanctuary Dome, Mirage crystallization & Updraft purification locked in place!
    if (ram.anchored) {
      ram.vx = 0;
      ram.y = GROUND_Y - ram.h;
      ram.facing = pCenter < ramCenter ? -1 : 1;
      ram.state = 'idle';
      if (Math.random() < dt * 8) {
        this.spawnParticles(ramCenter + (Math.random() - 0.5) * 26, GROUND_Y - 4, 1, '#fde047', 22, -32, 2);
      }
      return;
    }

    // Active Puzzle Companion Escort: stay ~54px ahead of Rostam's facing on reachable solid ground,
    // stopping cleanly at pit cliffs & unbroken Sandstone Monoliths so the player solves each puzzle!
    const desiredX = Math.max(
      48,
      Math.min(KHAN2_OASIS_RAM_X, pCenter + p.facing * 52 - ram.w / 2)
    );
    const dxGoal = desiredX - ram.x;

    if (Math.abs(dxGoal) > 10) {
      const dir = (Math.sign(dxGoal) as 1 | -1);
      const speed = Math.abs(dxGoal) > 130 ? 155 : 112;
      const nextX = ram.x + dir * speed * dt;
      const probeX = dir > 0 ? nextX + ram.w + 6 : nextX - 6;

      // Check if an unbroken Sandstone Monolith blocks the Ram
      const blockedByBarrier = this.platforms.some(
        (pl) =>
          pl.kind === 'barricade' &&
          this.overlaps(nextX - 4, GROUND_Y - ram.h, ram.w + 8, ram.h, pl.x, pl.y, pl.w, pl.h)
      );

      // Check if a quicksand pit lies directly ahead
      const pitAhead = this.level.hazards.find(
        (h) => h.kind === 'quicksand' && probeX >= h.x && probeX <= h.x + h.w
      );

      if (blockedByBarrier) {
        ram.vx = 0;
        ram.facing = dir;
        ram.state = 'look_back';
        if (ram.barkCooldown <= 0 && Math.abs(pCenter - ramCenter) < 170) {
          ram.barkCooldown = 5.0;
          this.spawnBark(
            ramCenter,
            ram.y - 12,
            'Command me [K] to shatter the stone!',
            'فرمان ده تا این صخره را درهم بشکنم!',
            true
          );
        }
      } else if (pitAhead) {
        // Automatically leap small pits (<= 75px) when Rostam crosses; wait at wide puzzle chasms so player uses [K] Charge!
        const playerCrossedPit = dir > 0 ? pCenter > pitAhead.x + pitAhead.w * 0.5 : pCenter < pitAhead.x + pitAhead.w * 0.5;
        if (pitAhead.w <= 75 || playerCrossedPit) {
          ram.facing = dir;
          ram.state = 'leap';
          ram.vy = -295;
          ram.chargeTargetX = dir > 0 ? pitAhead.x + pitAhead.w + 26 : pitAhead.x - 26;
          this.spawnParticles(ramCenter, GROUND_Y, 8, '#22d3ee', 55, -70, 2);
          return;
        } else {
          ram.vx = 0;
          ram.facing = pCenter < ramCenter ? -1 : 1;
          ram.state = 'look_back';
          if (ram.barkCooldown <= 0 && Math.abs(pCenter - ramCenter) < 130) {
            ram.barkCooldown = 5.5;
            this.spawnBark(
              ramCenter,
              ram.y - 12,
              'Send me across [K] to light the Mirages!',
              'با فنّ یزدانی مرا بتازان تا سراب‌ها پدیدار شوند!',
              true
            );
          }
        }
      } else {
        ram.facing = dir;
        ram.vx = dir * speed;
        ram.x = nextX;
        ram.state = 'walk';
      }
    } else {
      ram.vx = 0;
      ram.facing = pCenter < ramCenter - 12 ? -1 : 1;
      ram.state = pCenter < ramCenter - 32 ? 'look_back' : 'idle';
    }
    ram.y = GROUND_Y - ram.h;
  }

  private performMeleeHitbox(): void {
    const p = this.player;
    p.attackCount = (p.attackCount ?? 0) + 1;
    if (this.hasRelic('arrow_of_arash') && p.attackCount % 3 === 0) {
      this.spawnProjectile({
        fromPlayer: true,
        kind: 'shockwave',
        x: p.x + p.w / 2 + p.facing * 14,
        y: p.y + 14,
        vx: p.facing * 270,
        vy: 0,
        r: 10,
        damage: 18,
        maxLife: 0.65,
        color: '#38bdf8',
      });
    }
    const isFinisher = p.attackCombo === 0 || p.plunging;
    const mounted = (p.mountedTimer ?? 0) > 0;
    const reach = (this.hasRelic('wrath_of_sam') ? 46 : 38) + (isFinisher ? 8 : 0) + (mounted ? 10 : 0);
    const furyBonus = p.furyTimer > 0 ? 4 : 0;
    const rawBase = (this.hasRelic('wrath_of_sam') ? 22 : 16) + furyBonus;
    const baseDmg = Math.round(rawBase * (isFinisher ? 1.35 : 1) * (mounted ? 1.15 : 1));
    const hx = p.facing === 1 ? p.x + p.w - 4 : p.x - reach + 4;
    const hy = p.y - 6;
    const hw = reach;
    const hh = p.h + 10;

    for (const e of this.enemies) {
      if (e.state === 'ko') continue;
      if (this.overlaps(hx, hy, hw, hh, e.x, e.y, e.w, e.h)) {
        const guardUp = e.state === 'patrol' || e.state === 'windup';
        const pCenter = p.x + p.w / 2;
        const eCenter = e.x + e.w / 2;
        const attackingFront =
          e.facing !== p.facing &&
          (e.facing === 1 ? pCenter >= eCenter - 6 : pCenter <= eCenter + 6);

        if (e.archetype === 'shield_guard' && !e.shieldBroken && guardUp && attackingFront) {
          const hits = (e.shieldHits ?? 0) + 1;
          e.shieldHits = hits;
          const breakThreshold = this.hasRelic('gorz_of_fereydun')
            ? 1
            : this.hasRelic('wrath_of_sam') || !p.grounded
            ? 2
            : 3;
          if (hits >= breakThreshold) {
            e.shieldBroken = true;
            e.state = 'stunned';
            e.stateTimer = 1.8;
            soundEngine.playShieldBreak();
            this.hitstopTimer = 0.05;
            this.addTrauma(0.32);
            this.spawnParticles(eCenter, e.y + 12, 16, '#d4a243', 130, 160, 3);
            this.showBanner('BRONZE SHIELD SHATTERED!');
            this.spawnFloatingNumber(eCenter, e.y - 6, 'BREAK!', 'break');
            this.damageEnemy(e, Math.round(baseDmg * 0.6), p.facing * 95);
          } else {
            p.vx = -p.facing * 60;
            soundEngine.playShieldClang();
            this.spawnParticles(eCenter, e.y + 12, 8, '#94a3b8', 80, 160, 2);
            this.showBanner('BRONZE SHIELD! STRIKE TWICE MORE, BAIT SWING, OR FLANK');
          }
          continue;
        }
        let dmg = baseDmg;
        if (e.state === 'stunned') {
          if (this.hasRelic('crown_of_kawus')) dmg *= 2;
          if (this.hasRelic('gorz_of_fereydun')) dmg = Math.round(dmg * 1.25);
        }
        if (this.hasRelic('atashkadeh_ember')) {
          e.burnTimer = 3.0;
        }
        this.damageEnemy(e, dmg, p.facing * 170);
        p.spirit = Math.min(p.maxSpirit, p.spirit + 8);
        p.furyTimer = Math.max(p.furyTimer, 2.2);
      }
    }

    if (this.level.playableHero === 'rakhsh') {
      if (this.bossArenaLocked && this.boss.state !== 'ko' && !this.boss.stalkPhase) {
        const b = this.boss;
        const rReach = 48;
        const rx = p.facing === 1 ? p.x + p.w - 4 : p.x - rReach + 4;
        const ry = p.y - 10;
        if (this.overlaps(rx, ry, rReach, p.h + 16, b.x, b.y, b.w, b.h)) {
          if (b.state === 'windup' || b.state === 'active') {
            b.state = 'stunned';
            b.stateTimer = 1.05;
            b.backExposedTimer = 1.6;
            b.vx = 1 * 215; // Push Shir-e Jiyan away from sleeping Rostam toward right reeds
            b.vy = -85;
            this.damageBoss(22);
            if (b.hp > 0) {
              p.spirit = Math.min(p.maxSpirit, p.spirit + 10);
              this.hitstopTimer = 0.065;
              this.addTrauma(0.42);
              soundEngine.playShieldBreak();
              this.spawnParticles(b.x + b.w / 2, b.y + 12, 22, '#fbbf24', 150, 140, 3);
              this.showBanner('FORE-HOOVES SHATTERED LION’S LUNGE!');
              this.spawnBark(
                p.x + p.w / 2,
                p.y - 12,
                KHAN1_COMBAT_BARKS.hoofBreak.text,
                KHAN1_COMBAT_BARKS.hoofBreak.persianText,
                true
              );
            }
          } else {
            b.vx = 1 * 150;
            b.backExposedTimer = Math.max(b.backExposedTimer ?? 0, b.state === 'stunned' ? 1.2 : 0.45);
            this.damageBoss(14);
            p.spirit = Math.min(p.maxSpirit, p.spirit + 8);
          }
        }
      }
      return;
    }

    if (this.bossArenaLocked && this.boss.state !== 'ko') {
      const b = this.boss;
      if (this.overlaps(hx, hy, hw, hh, b.x, b.y, b.w, b.h)) {
        if (b.veiled) {
          const chipDmg = Math.max(4, Math.round(baseDmg * 0.35));
          this.damageBoss(chipDmg);
          p.spirit = Math.min(p.maxSpirit, p.spirit + 18);
          this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 10, '#a855f7', 90, 80, 2);
          this.showBanner(`VEILED SHADOW ARMOR! PRESS [K] (${this.level.mechanicName.toUpperCase()})`);
        } else if (b.id === 'arzhang' && b.shielded && b.state === 'idle' && b.facing !== p.facing) {
          soundEngine.playShieldClang();
          p.vx = -p.facing * 80;
          this.spawnParticles(b.x + b.w / 2, b.y + 18, 10, '#f6ad55', 100, 120, 2);
          this.showBanner('ARZHANG’S IRON GUARD! PRESS [K] ZOR-E YAZDANI OR FLANK');
        } else {
          let dmg = b.state === 'stunned' ? baseDmg + 6 : baseDmg;
          if (b.state === 'stunned' && this.hasRelic('crown_of_kawus')) {
            dmg = Math.round(dmg * 1.75);
          }
          if (this.hasRelic('atashkadeh_ember')) {
            b.burnTimer = 3.0;
          }
          this.damageBoss(dmg);
          p.spirit = Math.min(p.maxSpirit, p.spirit + 8);
          p.furyTimer = Math.max(p.furyTimer, 2.2);
        }
      }
    }

    for (const proj of this.projectiles) {
      if (!proj.active || proj.fromPlayer) continue;
      if (this.overlaps(hx, hy, hw, hh, proj.x - proj.r, proj.y - proj.r, proj.r * 2, proj.r * 2)) {
        if (proj.kind === 'millstone' || this.level.mechanicId === 'millstone_parry') {
          proj.fromPlayer = true;
          proj.reflected = true;
          proj.life = 0;
          proj.maxLife = Math.max(proj.maxLife, 2.4);
          proj.vx = p.facing * 240;
          proj.vy = -60;
          this.hitstopTimer = 0.05;
          this.addTrauma(0.35);
          soundEngine.playHeavyHit();
          this.spawnParticles(proj.x, proj.y, 14, '#f59e0b', 120, 100, 3);
        } else {
          proj.active = false;
          this.spawnParticles(proj.x, proj.y, 6, proj.color, 70, 100, 2);
        }
      }
    }
  }

  private performRakhshBiteHitbox(): void {
    const p = this.player;
    const b = this.boss;
    if (this.level.playableHero !== 'rakhsh' || !this.bossArenaLocked || b.state === 'ko' || b.stalkPhase) return;
    const reach = 50;
    const hx = p.facing === 1 ? p.x + p.w - 4 : p.x - reach + 4;
    const hy = p.y - 8;
    if (!this.overlaps(hx, hy, reach, p.h + 14, b.x, b.y, b.w, b.h)) return;

    const behindLion =
      (p.x + p.w / 2 < b.x + b.w / 2 && b.facing === 1) ||
      (p.x + p.w / 2 > b.x + b.w / 2 && b.facing === -1);
    const exposed = behindLion || (b.backExposedTimer ?? 0) > 0 || b.state === 'stunned';
    if (exposed) {
      b.state = 'stunned';
      b.stateTimer = 0.85;
      b.backExposedTimer = 0;
      b.vx = 0;
      b.vy = 165;
      this.damageBoss(32);
      this.score += 150;
      this.bestScore = Math.max(this.bestScore, this.score);
      if (b.hp > 0) {
        this.hitstopTimer = 0.075;
        this.addTrauma(0.58);
        soundEngine.playShieldBreak();
        this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.4, 28, '#dc2626', 165, 175, 3);
        this.showBanner('KEEN-TEETH BACK-BITE — LION RENT UPON THE DUST!');
        this.spawnBark(
          p.x + p.w / 2,
          p.y - 12,
          KHAN1_COMBAT_BARKS.backBite.text,
          KHAN1_COMBAT_BARKS.backBite.persianText,
          true
        );
      }
    } else {
      b.vx = p.facing * 115;
      this.damageBoss(12);
      this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.4, 12, '#ef4444', 110, 120, 2);
    }
  }

  public triggerMythicMechanic(): void {
    const p = this.player;
    const mech = this.level.mechanicId;
    if (this.level.playableHero === 'rakhsh') {
      if ((p.bitePhase ?? 'none') === 'none') {
        p.mythicCooldown = 0.52;
        p.bitePhase = 'windup';
        p.biteTimer = 0.06;
        p.vx = p.facing * 220;
        soundEngine.playSwing();
      }
      return;
    }
    if (mech === 'zabol_hunt') {
      p.mythicCooldown = 0.42;
      p.mythicCastTimer = 0.36;
      if (this.prologuePhase === 'hunt') {
        this.castPrologueKamand();
      } else if (this.prologuePhase === 'camp') {
        if (Math.abs(p.x + p.w / 2 - 2070) <= 84) {
          this.ignitePrologueCampfire();
        } else {
          this.showBanner('APPROACH DRY BRUSHPILE TO KINDLE FIRE →');
        }
      } else if (this.prologuePhase === 'courtyard') {
        this.showBanner('MEET ZAL, RUDABEH & MOUNT RAKHSH AT GATE →');
      }
      return;
    }

    if (mech === 'oasis_spring' && (this.khan2Phase === 'oasis_wash' || this.khan2Phase === 'oasis_hunt')) {
      if (this.khan2Phase === 'oasis_wash') {
        this.washRakhshAtOasis();
      } else {
        this.fireOasisBowArrow();
      }
      return;
    }

    const mythicScale = this.hasRelic('derafsh_kaviani') ? 1.35 : 1;
    const isKhan2Puzzle = mech === 'oasis_spring' && this.khan2Phase === 'track_ram';
    const spiritCost = isKhan2Puzzle ? KHAN2_RAM_CHARGE_COST : MYTHIC_SPIRIT_COST;
    p.spirit = Math.max(0, p.spirit - spiritCost);
    p.mythicCooldown = isKhan2Puzzle ? 0.85 : this.hasRelic('farr_izadi') ? 1.65 : 2.45;
    p.mythicCastTimer = 0.36;
    soundEngine.playMythicSkill();
    this.addTrauma(0.3);

    // Rostam lore-accurate mythic battle cry
    const line = ROSTAM_BARKS.mythic[Math.floor(Math.random() * ROSTAM_BARKS.mythic.length)];
    this.spawnBark(p.x + p.w / 2, p.y - 12, line.text, line.persianText, true);

    switch (mech) {
      case 'rakhsh_charge': {
        p.mythicActiveTimer = 1.2;
        p.mountedTimer = 4.2;
        p.vx = p.facing * 230;
        this.showBanner('RAKHSH STAMPEDE!');
        const spawnX = p.facing === 1 ? p.x + p.w - 4 : p.x + 4;
        this.spawnProjectile({
          fromPlayer: true,
          kind: 'rakhsh_summon',
          x: spawnX,
          y: p.y + 8,
          vx: p.facing * 270,
          vy: 0,
          r: 20,
          damage: Math.round(28 * mythicScale),
          maxLife: 1.1,
          color: '#eab64d',
          hideHorse: true,
        });
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 18, '#eab64d', 130, 120, 3);
        break;
      }

      case 'oasis_spring': {
        if (this.ram.active && this.khan2Phase === 'track_ram') {
          p.mythicActiveTimer = 1.9;
          p.desertHeat = Math.max(0, p.desertHeat - 28);
          const ramCenter = this.ram.x + this.ram.w / 2;
          const pCenter = p.x + p.w / 2;
          this.ram.anchored = false;
          this.ram.facing = p.facing;
          this.ram.state = 'charge';
          this.ram.stateTimer = 1.08;
          this.ram.chargeTargetX =
            p.facing > 0
              ? Math.min(KHAN2_OASIS_RAM_X, Math.max(ramCenter + 355, pCenter + 310))
              : Math.max(36, Math.min(ramCenter - 355, pCenter - 280));
          // Drop an immediate turquoise spark trail right at Ram's launch point
          this.ramTracks.push({ x: ramCenter, y: GROUND_Y, life: 6.2 });
          this.showBanner('CELESTIAL RAM CHARGE — MIRAGES ILLUMINATED!');
          this.spawnParticles(ramCenter, GROUND_Y - 14, 24, '#67e8f9', 150, -70, 3);
        } else {
          p.mythicActiveTimer = 4.0;
          p.desertHeat = Math.max(0, p.desertHeat - 40);
          this.showBanner('YAZDAN’S BREATH COOLS THE SCORCHING SUN!');
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 22, '#22d3ee', 120, 60, 3);
        }
        break;
      }

      case 'babr_flame_ward': {
        p.mythicActiveTimer = 5.0;
        for (const e of this.enemies) {
          if (e.state !== 'ko' && Math.abs(e.x - p.x) < 115) {
            e.shieldBroken = true;
            e.state = 'stunned';
            e.stateTimer = 1.6;
          }
        }
        if (this.boss.id === 'azhdaha') {
          this.boss.veiled = false;
          this.boss.state = 'stunned';
          this.boss.stateTimer = 2.1;
          // Lore-accurate: Yazdan illuminates the dark and Rakhsh bites Azhdaha's shoulder!
          this.spawnProjectile({
            fromPlayer: true,
            kind: 'rakhsh_summon',
            x: p.facing === 1 ? p.x - 18 : p.x + p.w + 18,
            y: p.y + 8,
            vx: p.facing * 265,
            vy: 0,
            r: 18,
            damage: Math.round(22 * mythicScale),
            maxLife: 0.9,
            color: '#f4b942',
          });
        }
        this.showBanner('LIGHT OF YAZDAN — DRAGON REVEALED & RAKHSH STRIKES!');
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 24, '#f4b942', 140, 80, 3);
        break;
      }

      case 'tanbur_truth': {
        p.mythicActiveTimer = 5.5;
        for (const e of this.enemies) {
          if (e.state !== 'ko' && Math.abs(e.x - p.x) < 125) {
            e.shieldBroken = true;
            e.state = 'stunned';
            e.stateTimer = 1.6;
          }
        }
        if (this.boss.id === 'jadugar') {
          this.boss.veiled = false;
          this.boss.state = 'stunned';
          this.boss.stateTimer = 2.2;
        }
        for (const proj of this.projectiles) {
          if (proj.active && !proj.fromPlayer) {
            proj.active = false;
            this.spawnParticles(proj.x, proj.y, 6, '#28968c', 80, 60, 2);
          }
        }
        this.showBanner('CHORD OF YAZDAN — ILLUSIONS DISPELLED!');
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 24, '#28968c', 150, 40, 3);
        break;
      }

      case 'kamand_lasso': {
        p.mythicActiveTimer = 0.65;
        let grappledLantern: StagePropDef | null = null;
        let bestScore = 190;
        for (const prop of this.props) {
          if (prop.kind !== 'grapple_lantern') continue;
          const dx = prop.x - (p.x + p.w / 2);
          const dy = prop.y - (p.y + p.h / 2);
          const dist = Math.hypot(dx, dy);
          if (dist >= 190) continue;
          // Prefer lanterns in front of Rostam
          const facingPenalty = dx * p.facing < -16 ? 70 : 0;
          if (dist + facingPenalty < bestScore) {
            bestScore = dist + facingPenalty;
            grappledLantern = prop;
          }
        }

        if (grappledLantern) {
          // Pure traversal lantern grapple shouldn't punish combat spirit or lock jumping chains
          p.spirit = Math.min(p.maxSpirit, p.spirit + MYTHIC_SPIRIT_COST - 10);
          p.mythicCooldown = 0.55;
          p.lassoTarget = { x: grappledLantern.x, y: grappledLantern.y };
          const dx = grappledLantern.x - (p.x + p.w / 2);
          p.vx = Math.max(-250, Math.min(250, dx * 2.15));
          p.vy = -295;
          p.grounded = false;
          p.airJumpsLeft = p.maxAirJumps;
          this.showBanner('KAMAND GRAPPLE!');
          this.spawnParticles(grappledLantern.x, grappledLantern.y, 14, '#f59e0b', 100, 80, 2);
        } else {
          p.mountedTimer = Math.max(p.mountedTimer ?? 0, 1.8);
          p.lassoTarget = { x: p.x + p.facing * 120, y: p.y + 12 };
          this.spawnProjectile({
            fromPlayer: true,
            kind: 'kamand_rope',
            x: p.x + p.w / 2,
            y: p.y + 12,
            vx: p.facing * 280,
            vy: -20,
            r: 12,
            damage: Math.round(20 * mythicScale),
            maxLife: 0.55,
            color: '#f59e0b',
          });
          this.showBanner('KAMAND-E SHAST-KHAM CAST!');
        }
        break;
      }

      case 'gorz_quake': {
        p.mythicActiveTimer = 0.8;
        this.hitstopTimer = 0.06;
        this.addTrauma(0.6);
        this.showBanner('ZOR-E YAZDANI EARTH-SLAM!');
        this.platforms = this.platforms.filter((plat) => {
          if (plat.kind === 'barricade' && Math.abs(plat.x - p.x) < 150) {
            this.spawnParticles(plat.x + 12, plat.y + 24, 22, '#f6ad55', 150, 220, 3);
            return false;
          }
          return true;
        });
        for (const e of this.enemies) {
          if (e.state !== 'ko' && Math.abs(e.x - p.x) < 150) {
            e.shieldBroken = true;
            e.state = 'stunned';
            e.stateTimer = 2.2;
            this.damageEnemy(e, Math.round(22 * mythicScale), Math.sign(e.x - p.x || p.facing) * 140);
          }
        }
        if (this.bossArenaLocked && Math.abs(this.boss.x - p.x) < 185) {
          this.boss.shielded = false;
          this.boss.state = 'stunned';
          this.boss.stateTimer = 2.2;
          this.damageBoss(Math.round(26 * mythicScale));
        }
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 26, '#f6ad55', 160, 180, 3);
        break;
      }

      case 'millstone_parry': {
        p.mythicActiveTimer = 3.5;
        if (this.boss.id === 'div_e_sepid') {
          this.boss.veiled = false;
        }
        this.showBanner('SOLAR CRESCENT OF BABR-E BAYAN!');
        this.spawnProjectile({
          fromPlayer: true,
          kind: 'shockwave',
          x: p.x + p.w / 2 + p.facing * 16,
          y: p.y + 14,
          vx: p.facing * 250,
          vy: 0,
          r: 16,
          damage: Math.round(26 * mythicScale),
          maxLife: 0.75,
          color: '#f59e0b',
        });
        for (const proj of this.projectiles) {
          if (proj.active && !proj.fromPlayer && Math.hypot(proj.x - p.x, proj.y - p.y) < 110) {
            proj.fromPlayer = true;
            proj.reflected = true;
            proj.life = 0;
            proj.maxLife = Math.max(proj.maxLife, 2.4);
            proj.vx = p.facing * 260;
            proj.vy = -40;
            proj.damage = 30;
          }
        }
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 24, '#f59e0b', 150, 90, 3);
        break;
      }
    }
  }

  private updatePropsAndHazards(dt: number): void {
    const p = this.player;

    for (let i = this.props.length - 1; i >= 0; i--) {
      const prop = this.props[i];
      if (prop.kind === 'oasis_fountain') {
        const fIdx = KHAN2_FOUNTAIN_XS.findIndex((fx) => Math.abs(prop.x - fx) < 16);
        const awakened = fIdx < 0 || (this.ram.blessedFountains & (1 << fIdx)) !== 0;
        if (awakened && Math.abs(p.x + p.w / 2 - prop.x) < 34 && Math.abs(p.y + p.h - prop.y) < 42) {
          p.desertHeat = Math.max(0, p.desertHeat - dt * 95);
          p.spirit = Math.min(p.maxSpirit, p.spirit + dt * 28);
        }
      } else if (prop.kind === 'atashkadeh_shrine' && !prop.used) {
        if (Math.abs(p.x + p.w / 2 - prop.x) < 24 && Math.abs(p.y + p.h - prop.y) < 36) {
          prop.used = true;
          p.hp = Math.min(p.maxHp, p.hp + 2);
          p.flasks = Math.min(p.maxFlasks, p.flasks + 1);
          p.spirit = p.maxSpirit;
          this.score += 200;
          soundEngine.playPickup();
          this.spawnParticles(prop.x, prop.y - 16, 22, '#f59e0b', 110, 80, 2);
          this.showBanner('ATASHKADEH SHRINE — FLASK & VITALITY RESTORED');
          this.spawnBark(p.x + p.w / 2, p.y - 14, 'Sacred fire, steady my arm.', 'آتشِ پاک، بازویم را نیرو بخش!', true);
        }
      } else if (prop.kind === 'millstone_chute') {
        // Khan VII signature: a chute lobs a bouncing millstone at a player approaching from the left.
        const dx = prop.x - (p.x + p.w / 2);
        if (!this.bossArenaLocked && dx > 40 && dx < 300) {
          prop.timer = (prop.timer ?? 0.55) - dt;
          if (prop.timer <= 0) {
            prop.timer = 3.4;
            this.spawnProjectile({
              fromPlayer: false,
              kind: 'millstone',
              x: prop.x - 10,
              y: GROUND_Y - 46,
              vx: -86,
              vy: -20,
              r: 10,
              damage: 1,
              maxLife: 3.2,
              color: this.level.palette.hazard,
            });
            if (!prop.used) {
              prop.used = true;
              this.showBanner('MILLSTONE! JUMP IT — OR [K] TO REFLECT IT');
            }
          }
        } else if (prop.timer !== undefined && prop.timer < 0.55) {
          prop.timer = 0.55;
        }
      } else if (prop.kind === 'pomegranate_pickup') {
        if (this.overlaps(p.x, p.y, p.w, p.h, prop.x - 10, prop.y - 16, 20, 20)) {
          p.hp = Math.min(p.maxHp, p.hp + 2);
          p.spirit = Math.min(p.maxSpirit, p.spirit + 35);
          this.score += 150;
          soundEngine.playPickup();
          this.spawnParticles(prop.x, prop.y - 8, 14, '#be123c', 95, 140, 2);
          this.showBanner('SACRED POMEGRANATE — VITALITY RESTORED');
          this.props.splice(i, 1);
        }
      }
    }

    for (const haz of this.level.hazards) {
      // Khan II Desert Thermal Vents have tall active columns when erupting or purified into Turquoise Updrafts!
      if (this.level.mechanicId === 'oasis_spring' && haz.kind === 'lava_vent') {
        const ventState = this.getThermalVentState(haz);
        if (ventState === 'updraft') {
          // Tall shimmering Turquoise Wind Updraft column launches Rostam ~105px skyward!
          if (this.overlaps(p.x, p.y, p.w, p.h, haz.x - 4, haz.y - 78, haz.w + 8, haz.h + 78)) {
            if (this.updraftCooldown <= 0 || p.vy > -180) {
              p.vy = -412;
              p.grounded = false;
              p.desertHeat = Math.max(0, p.desertHeat - 18);
              p.airJumpsLeft = p.maxAirJumps;
              if (this.updraftCooldown <= 0) {
                this.updraftCooldown = 0.45;
                soundEngine.playJump();
                this.spawnParticles(haz.x + haz.w / 2, p.y + p.h, 14, '#67e8f9', 80, -160, 2);
              }
            }
          }
          continue;
        }
        if (ventState !== 'erupting') {
          continue;
        }
        if (this.overlaps(p.x + 3, p.y + 4, p.w - 6, p.h - 2, haz.x + 2, haz.y - 38, haz.w - 4, haz.h + 38)) {
          p.vy = -235;
          p.grounded = false;
          p.desertHeat = Math.min(100, p.desertHeat + 16);
          this.damagePlayer(1, -p.facing * 90);
        }
        continue;
      }

      if (this.overlaps(p.x + 2, p.y + 4, p.w - 4, p.h - 2, haz.x, haz.y, haz.w, haz.h)) {
        if (haz.kind === 'lava_vent' && this.level.mechanicId === 'babr_flame_ward' && p.mythicActiveTimer > 0) {
          p.vy = -210;
          continue;
        }
        if (haz.kind === 'quicksand') {
          // Respawn cleanly at last safe desert checkpoint instead of bouncing repeatedly in quicksand
          this.damagePlayer(1, 0);
          p.x = this.lastSafeX;
          p.y = GROUND_Y - p.h - 4;
          p.vx = 0;
          p.vy = -150;
          p.grounded = false;
          this.spawnParticles(haz.x + haz.w / 2, GROUND_Y, 12, '#d97706', 90, -80, 2);
          continue;
        }
        p.vy = -235;
        p.grounded = false;
        this.damagePlayer(1, -p.facing * 90);
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const diffScale = 1 + this.khanDepth * 0.14;
    const maxAttackers = 2 + Math.floor(this.khanDepth / 2);
    let activeAttackers = 0;
    for (const e of this.enemies) {
      if (e.state === 'windup' || e.state === 'active') activeAttackers++;
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.state === 'ko') {
        e.stateTimer -= dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vy += GRAVITY * dt;
        e.koAngle += dt * 9;
        if (e.stateTimer <= 0) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if ((e.lastHitTimer ?? 0) > 0) {
        e.lastHitTimer = Math.max(0, (e.lastHitTimer ?? 0) - dt);
      }

      // Burn damage over time (Ember of Adur Farnbag relic)
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        if (Math.random() < dt * 4) {
          this.damageEnemy(e, 2, 0, true);
          if (e.hp <= 0) continue;
        }
      }

      if (e.state === 'stunned') {
        e.stateTimer -= dt;
        e.vx *= 0.85;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = 0.5;
        }
        continue;
      }

      const dx = p.x - e.x;
      const absDx = Math.abs(dx);
      const segLo = Math.min(e.x + e.w / 2, p.x + p.w / 2);
      const segHi = Math.max(e.x + e.w / 2, p.x + p.w / 2);
      const wallBlocked = this.platforms.some(
        (plat) => (plat.kind === 'reeds' || plat.kind === 'barricade') && plat.x + plat.w > segLo && plat.x < segHi
      );
      if (e.state === 'patrol') {
        const desiredFacing: 1 | -1 = dx >= 0 ? 1 : -1;
        if (e.archetype === 'shield_guard') {
          if (desiredFacing === e.facing) {
            e.turnTimer = 0;
          } else if (!e.turnTimer || e.turnTimer <= 0) {
            e.turnTimer = 0.45;
          } else {
            e.turnTimer -= dt;
            if (e.turnTimer <= 0) {
              e.facing = desiredFacing;
              e.turnTimer = 0;
            }
          }
        } else {
          e.facing = desiredFacing;
        }
      }

      // Monsters spot colossal Tahamtan: lesser foes briefly step back in dread while rallying
      if (!wallBlocked && !e.barked && absDx < 150) {
        e.barked = true;
        if (!e.elite && e.archetype !== 'shield_guard') {
          e.vx = -Math.sign(dx || 1) * 58;
          e.stateTimer = Math.max(e.stateTimer, 0.28);
        }
        const pool = ENEMY_BARKS[e.archetype];
        const bark = pool[e.id % pool.length];
        this.spawnBark(e.x + e.w / 2, e.y - 12, bark.text, bark.persianText, false);
      }

      if (e.state === 'patrol') {
        e.stateTimer -= dt;
        const canInitiateAttack = (e.lastHitTimer ?? 0) <= 0;
        const moveScale = Math.min(1.55, diffScale);
        if (wallBlocked) {
          e.vx = 0;
        } else if (e.archetype === 'prowler') {
          if (absDx < 220) {
            e.vx = Math.sign(dx) * (e.elite ? 108 : 92) * moveScale;
            if (absDx < 32 && e.stateTimer <= 0 && canInitiateAttack && activeAttackers < maxAttackers) {
              e.state = 'windup';
              e.stateTimer = Math.max(0.18, 0.27 / Math.min(1.35, diffScale));
              e.vx = 0;
              activeAttackers++;
            }
          } else {
            e.vx = Math.sin(this.worldTime * 2 + e.id) * 38;
          }
        } else if (e.archetype === 'archer') {
          if (absDx < 75) e.vx = -Math.sign(dx) * 74 * moveScale;
          else if (absDx > 165 && absDx < 270) e.vx = Math.sign(dx) * 58 * moveScale;
          else e.vx = 0;
          if (absDx < 245 && e.stateTimer <= 0 && canInitiateAttack && activeAttackers < maxAttackers) {
            e.state = 'windup';
            e.stateTimer = Math.max(0.24, 0.34 / Math.min(1.35, diffScale));
            e.vx = 0;
            activeAttackers++;
          }
        } else if (e.archetype === 'lancer') {
          if (absDx < 195 && Math.abs(p.y - e.y) < 38 && e.stateTimer <= 0 && canInitiateAttack && activeAttackers < maxAttackers) {
            e.state = 'windup';
            e.stateTimer = Math.max(0.26, 0.36 / Math.min(1.35, diffScale));
            e.vx = 0;
            activeAttackers++;
          } else {
            const patrolOffset = e.x - e.spawnX;
            if (Math.abs(patrolOffset) > 65) e.vx = -Math.sign(patrolOffset) * 52 * moveScale;
            else if (Math.abs(e.vx) < 10) e.vx = 52 * moveScale;
          }
        } else if (e.archetype === 'shield_guard') {
          if (e.turnTimer && e.turnTimer > 0) {
            e.vx = 0;
          } else if (absDx < 185) {
            e.vx = Math.sign(dx) * 44 * moveScale;
            if (absDx < 36 && e.stateTimer <= 0 && canInitiateAttack && activeAttackers < maxAttackers) {
              e.state = 'windup';
              e.stateTimer = Math.max(0.24, 0.34 / Math.min(1.35, diffScale));
              e.vx = 0;
              activeAttackers++;
            }
          } else {
            e.vx = 0;
          }
        }
      } else if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'active';
          const projScale = Math.min(1.5, diffScale);
          if (e.archetype === 'archer') {
            e.stateTimer = 0.14;
            this.spawnProjectile({
              fromPlayer: false,
              kind: 'arrow',
              x: e.x + (e.facing === 1 ? e.w : 0),
              y: e.y + 12,
              vx: e.facing * 134 * Math.min(1.25, projScale),
              vy: -10,
              r: 4,
              damage: 1,
              maxLife: 2.3,
              color: this.level.palette.hazard,
            });
            // Elites & late Khans loose an angled skyward pressure shot!
            if (e.elite || this.khanDepth >= 2) {
              this.spawnProjectile({
                fromPlayer: false,
                kind: 'arrow',
                x: e.x + (e.facing === 1 ? e.w : 0),
                y: e.y + 10,
                vx: e.facing * 118 * Math.min(1.25, projScale),
                vy: -64,
                r: 4,
                damage: 1,
                maxLife: 2.1,
                color: this.level.palette.hazard,
              });
            }
          } else if (e.archetype === 'lancer') {
            e.stateTimer = 0.38;
            e.vx = e.facing * (e.elite ? 235 : 210) * Math.min(1.35, diffScale);
          } else if (e.archetype === 'prowler') {
            e.stateTimer = 0.28;
            e.vx = e.facing * 155 * Math.min(1.35, diffScale);
            e.vy = -155;
          } else {
            e.stateTimer = 0.22;
            e.vx = e.facing * 138 * Math.min(1.35, diffScale);
          }
        }
      } else if (e.state === 'active') {
        e.stateTimer -= dt;
        if (this.overlaps(p.x, p.y, p.w, p.h, e.x, e.y, e.w, e.h)) {
          const hitDmg = e.elite && this.khanDepth >= 4 ? 2 : 1;
          this.damagePlayer(hitDmg, e.facing * 130);
        }
        if (e.stateTimer <= 0) {
          e.state = 'recovery';
          e.stateTimer = Math.max(0.28, 0.44 / Math.min(1.45, diffScale));
          e.vx = 0;
        }
      } else if (e.state === 'recovery') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'patrol';
          e.stateTimer = Math.max(0.25, (e.archetype === 'shield_guard' ? 0.62 : 0.50) / Math.min(1.5, diffScale));
        }
      }

      e.x += e.vx * dt;
      if (e.vy !== 0 || e.y < GROUND_Y - e.h) {
        e.y += e.vy * dt;
        e.vy += GRAVITY * dt;
        if (e.y >= GROUND_Y - e.h) {
          e.y = GROUND_Y - e.h;
          e.vy = 0;
        }
      }
      e.x = Math.max(20, Math.min(this.level.levelWidth - e.w - 20, Math.max(e.spawnX - 160, Math.min(e.spawnX + 160, e.x))));
      if (e.minX !== undefined && e.maxX !== undefined) {
        // Stay on the ledge the enemy spawned on, and never wander into the calm zone before the arena.
        const cap = e.spawnX < this.level.bossArenaX ? Math.min(e.maxX, this.level.bossArenaX - 110) : e.maxX;
        e.x = Math.max(e.minX, Math.min(cap, e.x));
      }
      this.resolveHorizontalWallOverlap(e);
    }
  }

  /** Distance- and position-aware boss decision maker (never a robotic 0->1->2 cycle). */
  private chooseBossAttackPattern(absDx: number, enraged: boolean): number {
    const b = this.boss;
    const p = this.player;
    const playerAirborne = !p.grounded && p.y < GROUND_Y - p.h - 24;
    const last = b.lastAttackPattern ?? -1;
    const streak = b.samePatternStreak ?? 0;

    // Score each pattern [0 = lunge/rush, 1 = ranged/mid-strike, 2 = slam/roar/special]
    let w0 = 1;
    let w1 = 1;
    let w2 = 1;

    if (b.id === 'shir_e_jiyan') {
      if (this.level.playableHero === 'rakhsh') {
        // Lion dynamically weighs: rushing past Rakhsh toward Rostam (0), pouncing Rakhsh (1), or roaring shockwave when boxed in (2)
        const distToBed = b.x - SLEEPING_ROSTAM_X;
        w0 = distToBed > 190 ? (enraged ? 3.2 : 2.4) : 1.1;
        w1 = absDx < 150 ? (enraged ? 3.0 : 2.3) : 1.5;
        w2 = absDx < 95 || playerAirborne ? 2.4 : 0.9;
      } else {
        w0 = absDx > 110 ? 2.8 : 1.2;
        w1 = absDx < 120 ? 2.6 : 1.1;
        w2 = playerAirborne || absDx > 140 ? 2.4 : 1.0;
      }
    } else if (b.id === 'div_e_sarab' || b.id === 'azhdaha' || b.id === 'jadugar') {
      // Mid/long-range bosses favor projectiles when player keeps distance, melee/shockwave when crowded
      w0 = absDx < 145 ? 2.6 : 1.1;
      w1 = absDx >= 115 ? 3.0 : 1.0;
      w2 = absDx < 85 ? 2.8 : enraged ? 1.8 : 1.2;
    } else {
      // Heavy melee warlords (Olad, Arzhang, Div-e Sepid): rush at mid-range, hurl at far range, earth-slam up close
      w0 = absDx >= 85 && absDx <= 210 ? 2.9 : 1.3;
      w1 = absDx > 145 || playerAirborne ? 2.8 : 0.9;
      w2 = absDx < 105 ? 3.1 : enraged ? 1.7 : 1.1;
    }

    // Prevent repeating the exact same attack excessively
    if (last === 0) w0 *= streak >= 1 ? 0.25 : 0.55;
    if (last === 1) w1 *= streak >= 1 ? 0.25 : 0.55;
    if (last === 2) w2 *= streak >= 1 ? 0.25 : 0.55;

    const total = w0 + w1 + w2;
    let roll = Math.random() * total;
    let chosen = 0;
    if (roll < w0) chosen = 0;
    else if (roll < w0 + w1) chosen = 1;
    else chosen = 2;

    if (chosen === last) {
      b.samePatternStreak = streak + 1;
    } else {
      b.samePatternStreak = 0;
    }
    b.lastAttackPattern = chosen;
    return chosen;
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    const p = this.player;
    const diffScale = 1 + this.khanDepth * 0.10;
    const enraged = b.phase === 2 || b.hp <= b.maxHp * 0.5;

    if (b.state === 'ko') {
      b.stateTimer -= dt;
      return;
    }

    // Lion stays cleanly in the arena (never teleports/disappears back to spawn mid-fight!)
    b.stalkPhase = false;

    if (enraged && Math.random() < dt * (b.id === 'shir_e_jiyan' ? 20 : 14)) {
      this.spawnParticles(
        b.x + b.w / 2 + (Math.random() - 0.5) * b.w * 0.6,
        b.y + b.h * 0.4,
        1,
        b.id === 'shir_e_jiyan' && Math.random() < 0.4 ? '#facc15' : '#dc2626',
        55,
        -35,
        2
      );
    }

    if (b.burnTimer > 0) {
      b.burnTimer -= dt;
      if (Math.random() < dt * 3.5) {
        this.damageBoss(2, true);
        if (b.hp <= 0) return;
      }
    }

    if ((b.backExposedTimer ?? 0) > 0) {
      b.backExposedTimer = Math.max(0, (b.backExposedTimer ?? 0) - dt);
    }

    if (b.state === 'stunned') {
      b.stateTimer -= dt;
      b.vx *= 0.85;
      b.comboChainLeft = 0;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = Math.max(0.38, (enraged ? 0.45 : 0.60) / Math.min(1.25, diffScale));
      }
      return;
    }

    const dx = p.x + p.w / 2 - (b.x + b.w / 2);
    const absDx = Math.abs(dx);
    if (b.state === 'idle') {
      if (this.level.playableHero !== 'rakhsh' || (b.backExposedTimer ?? 0) <= 0) {
        b.facing = dx >= 0 ? 1 : -1;
      }
      b.stateTimer -= dt;
      const lionPhase2Boost = b.id === 'shir_e_jiyan' && enraged ? 1.28 : 1;
      const stalkSpeed = (enraged ? 86 : 68) * Math.min(1.35, diffScale) * lionPhase2Boost;
      const desiredMin = b.id === 'shir_e_jiyan' ? 46 : 58;
      const desiredMax = b.id === 'shir_e_jiyan' ? 92 : 112;
      if (absDx > desiredMax) b.vx = Math.sign(dx) * stalkSpeed;
      else if (absDx < desiredMin) b.vx = -Math.sign(dx) * (enraged ? 58 : 44);
      else b.vx = 0;

      if (b.stateTimer <= 0) {
        b.state = 'windup';
        b.attackPattern = this.chooseBossAttackPattern(absDx, enraged);
        b.facing = dx >= 0 ? 1 : -1;
        // Phase-2 Shir-e Jiyan can chain a fierce second pounce on rush patterns!
        b.comboChainLeft =
          b.id === 'shir_e_jiyan' && enraged && (b.attackPattern === 0 || b.attackPattern === 1) ? 1 : 0;
        const fairWindup = Math.max(
          enraged ? 0.40 : 0.48,
          (enraged ? 0.46 : 0.56) / Math.min(1.22, diffScale)
        );
        b.stateTimer = fairWindup;
        b.windupMaxTimer = fairWindup;
        b.vx = 0;
        b.targetX = p.x + p.w / 2;
        b.targetY = p.y + p.h;
        soundEngine.playBossTelegraph();

        const arenaMid = this.level.bossArenaX + 240;
        if (b.id === 'div_e_sarab' && (b.attackPattern === 1 || b.attackPattern === 2) && p.mythicActiveTimer <= 0) {
          b.cloneX = b.x > arenaMid ? this.level.bossArenaX + 90 : this.level.bossArenaX + 390;
          b.veiled = true;
        } else if ((b.id === 'azhdaha' || b.id === 'jadugar') && b.attackPattern === 2 && p.mythicActiveTimer <= 0) {
          b.veiled = true;
        } else if (b.id === 'div_e_sepid' && b.attackPattern === 2 && p.mythicActiveTimer <= 0) {
          b.veiled = true;
        }
      }
    } else if (b.state === 'windup') {
      b.stateTimer -= dt;
      // Track player direction early during windup, then lock in for the final 35% so dodges feel fair
      const windupMax = Math.max(0.2, b.windupMaxTimer ?? 0.48);
      if (b.stateTimer > windupMax * 0.35 && (this.level.playableHero !== 'rakhsh' || (b.backExposedTimer ?? 0) <= 0)) {
        b.facing = dx >= 0 ? 1 : -1;
        b.targetX = p.x + p.w / 2;
      }
      if (b.stateTimer <= 0) {
        b.state = 'active';
        this.executeBossAttack();
      }
    } else if (b.state === 'active') {
      b.stateTimer -= dt;
      // Fierce crimson predatory afterimages during Phase-2 Lion lunges
      if (b.id === 'shir_e_jiyan' && enraged && Math.abs(b.vx) > 120 && Math.random() < dt * 26) {
        this.spawnAfterimage(b.x, b.y, b.w, b.h, b.facing, '#dc2626', 'lunge');
      }
      if (
        (p.dodgeTimer ?? 0) <= 0 &&
        this.overlaps(p.x, p.y, p.w, p.h, b.x + 4, b.y + 4, b.w - 8, b.h - 4)
      ) {
        const heavyDmg = (enraged && this.khanDepth >= 2) || this.khanDepth >= 5 ? 2 : 1;
        this.damagePlayer(heavyDmg, b.facing * 165);
      }
      if (
        this.level.playableHero === 'rakhsh' &&
        b.x <= SLEEPING_ROSTAM_X + 38
      ) {
        this.slumberHp = Math.max(0, this.slumberHp - 1);
        this.slumberFlashTimer = 0.85;
        b.x = 340;
        b.vx = 135;
        b.vy = -175;
        b.comboChainLeft = 0;
        b.state = 'recovery';
        b.stateTimer = 0.85;
        b.backExposedTimer = 1.35;
        this.addTrauma(0.5);
        soundEngine.playPlayerHurt();
        hapticsEngine.trigger('damageTaken');
        this.spawnParticles(SLEEPING_ROSTAM_X, GROUND_Y - 16, 18, '#ef4444', 110, 95, 2);
        this.spawnBark(
          SLEEPING_ROSTAM_X,
          GROUND_Y - 46,
          KHAN1_COMBAT_BARKS.bedWarn.text,
          KHAN1_COMBAT_BARKS.bedWarn.persianText,
          false
        );
        this.showBanner('PROTECT SLEEPING ROSTAM! INTERCEPT WITH [J] FORE-HOOVES!');
        if (this.slumberHp <= 0) {
          this.outcome = 'defeat';
          this.outcomeDelayTimer = 0.5;
          soundEngine.playFanfare(false);
        }
        return;
      }
      if (b.stateTimer <= 0) {
        // Phase-2 Shir-e Jiyan fierce follow-up chain pounce!
        if (
          b.id === 'shir_e_jiyan' &&
          enraged &&
          (b.comboChainLeft ?? 0) > 0 &&
          b.x > SLEEPING_ROSTAM_X + 95
        ) {
          b.comboChainLeft = (b.comboChainLeft ?? 1) - 1;
          b.state = 'windup';
          b.attackPattern = 1;
          b.stateTimer = 0.34;
          b.windupMaxTimer = 0.34;
          b.facing = dx >= 0 ? 1 : -1;
          b.vx = 0;
          b.targetX = p.x + p.w / 2;
          soundEngine.playBossTelegraph();
          this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.4, 12, '#facc15', 110, 80, 2);
        } else {
          // Guaranteed, readable attack/punish recovery window (armor drops during recovery!)
          b.state = 'recovery';
          b.comboChainLeft = 0;
          const lionExhausted = b.id === 'shir_e_jiyan' && enraged ? 0.88 : 0.72;
          b.stateTimer =
            b.id === 'shir_e_jiyan'
              ? lionExhausted
              : Math.max(0.58, (enraged ? 0.66 : 0.80) / Math.min(1.18, diffScale));
          b.vx = 0;
          if (this.level.playableHero === 'rakhsh') {
            b.backExposedTimer = enraged ? 1.65 : 1.35;
          }
        }
      }
    } else if (b.state === 'recovery') {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.state = 'idle';
        b.stateTimer = Math.max(0.36, (enraged ? 0.46 : 0.64) / Math.min(1.22, diffScale));
      }
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += GRAVITY * dt;
    if (b.y + b.h >= GROUND_Y) {
      b.y = GROUND_Y - b.h;
      b.vy = 0;
    }
    if (this.level.playableHero === 'rakhsh') {
      b.x = Math.max(SLEEPING_ROSTAM_X + 20, Math.min(this.level.levelWidth - b.w - 16, b.x));
    } else {
      const arenaCamX = Math.max(0, Math.min(Math.max(0, this.level.levelWidth - VIRTUAL_WIDTH), this.level.bossArenaX));
      b.x = Math.max(arenaCamX + 12, Math.min(arenaCamX + VIRTUAL_WIDTH - b.w - 12, b.x));
    }
  }

  private executeBossAttack(): void {
    const b = this.boss;
    const pat = b.attackPattern;
    const diffScale = 1 + this.khanDepth * 0.10;
    const enraged = b.phase === 2 || b.hp <= b.maxHp * 0.5;
    const arenaMid = this.level.bossArenaX + 240;

    // Bespoke AI per Shahnameh Boss (readable projectile speeds + fierce Phase-2 variations)
    switch (b.id) {
      case 'shir_e_jiyan': {
        if (this.level.playableHero === 'rakhsh') {
          if (pat === 0) {
            // Fierce predatory rush aimed toward Sleeping Rostam's reed bed
            b.facing = -1;
            b.stateTimer = enraged ? 0.50 : 0.48;
            b.vx = -(enraged ? 295 : 225);
            b.vy = enraged ? -240 : -200;
            if (enraged) {
              this.addTrauma(0.32);
              this.spawnParticles(b.x + b.w / 2, GROUND_Y - 6, 14, '#ef4444', 120, 90, 2);
            }
          } else if (pat === 1) {
            // Targeted savage pounce directly toward Rakhsh's position
            b.stateTimer = enraged ? 0.44 : 0.42;
            b.vx = b.facing * (enraged ? 305 : 235);
            b.vy = enraged ? -205 : -165;
            if (enraged) {
              this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.5, 10, '#facc15', 110, 80, 2);
            }
          } else {
            // Thunderous predatory roar + readable shockwaves (Phase 2 adds a crimson lunge roar!)
            b.stateTimer = 0.40;
            b.vx = b.facing * (enraged ? 185 : 145);
            if (enraged) this.addTrauma(0.35);
            [-1, 1].forEach((dir) => {
              this.spawnProjectile({
                fromPlayer: false,
                kind: 'shockwave',
                x: b.x + b.w / 2 + dir * 20,
                y: GROUND_Y - 8,
                vx: dir * (enraged ? 142 : 122),
                vy: 0,
                r: enraged ? 8 : 7,
                damage: 1,
                maxLife: 2.1,
                color: enraged ? '#ef4444' : this.level.palette.accent,
              });
            });
          }
          break;
        }
        if (pat === 0) {
          b.stateTimer = 0.46;
          b.vx = b.facing * (enraged ? 285 : 235);
          b.vy = enraged ? -230 : -195;
        } else if (pat === 1) {
          b.stateTimer = 0.36;
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 20, y: GROUND_Y - 8,
              vx: dir * (enraged ? 138 : 122), vy: 0, r: 7, damage: 1, maxLife: 2.1, color: enraged ? '#ef4444' : this.level.palette.accent,
            });
          });
        } else {
          b.stateTimer = 0.48;
          b.vx = b.facing * (enraged ? 215 : 180);
          b.vy = enraged ? -265 : -240;
          this.addTrauma(0.28);
        }
        break;
      }

      case 'div_e_sarab': {
        if (pat === 0) {
          b.stateTimer = 0.42;
          b.vx = b.facing * (enraged ? 270 : 235);
        } else if (pat === 1) {
          b.stateTimer = 0.36;
          this.spawnProjectile({
            fromPlayer: false, kind: 'sun_orb',
            x: b.x + (b.facing === 1 ? b.w : 0), y: b.y + b.h * 0.45,
            vx: b.facing * 145, vy: -10, r: 6, damage: 1, maxLife: 3.1, color: this.level.palette.hazard,
          });
          if (b.cloneX !== null) {
            this.spawnProjectile({
              fromPlayer: false, kind: 'sun_orb',
              x: b.cloneX, y: b.y + 20,
              vx: (this.player.x > b.cloneX ? 1 : -1) * 132, vy: -16, r: 5, damage: 1, maxLife: 2.7, color: '#25b0c4',
            });
          }
        } else {
          b.stateTimer = 0.36;
          if (b.cloneX !== null) {
            const oldX = b.x;
            b.x = b.cloneX;
            b.cloneX = oldX;
          }
          this.player.desertHeat = Math.min(100, this.player.desertHeat + 16);
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 20, y: GROUND_Y - 8,
              vx: dir * 130, vy: 0, r: 7, damage: 1, maxLife: 2.0, color: '#25b0c4',
            });
          });
        }
        break;
      }

      case 'azhdaha': {
        if (pat === 0) {
          b.stateTimer = 0.45;
          b.vx = b.facing * (enraged ? 265 : 225);
        } else if (pat === 1) {
          b.stateTimer = 0.38;
          // 3-orb sweeping dragon breath (readable arc speeds)
          [-12, -55, -95].forEach((vyVal, idx) => {
            if (!enraged && idx === 2) return;
            this.spawnProjectile({
              fromPlayer: false, kind: 'dragon_flame',
              x: b.x + (b.facing === 1 ? b.w : 0), y: b.y + b.h * 0.4,
              vx: b.facing * (148 - idx * 16), vy: vyVal, r: 6, damage: 1, maxLife: 3.0, color: this.level.palette.hazard,
            });
          });
        } else {
          b.stateTimer = 0.36;
          b.x = b.x > arenaMid ? this.level.bossArenaX + 80 : this.level.bossArenaX + 390;
          b.vanishCount = (b.vanishCount ?? 0) + 1;
          this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 18, '#f4b942', 110, 60, 3);
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 20, y: GROUND_Y - 8,
              vx: dir * 135, vy: 0, r: 7, damage: 1, maxLife: 2.0, color: this.level.palette.accent,
            });
          });
        }
        break;
      }

      case 'jadugar': {
        if (pat === 0) {
          b.stateTimer = 0.4;
          b.vx = b.facing * (b.veiled ? 200 : 255);
        } else if (pat === 1) {
          b.stateTimer = 0.36;
          [-18, -82].forEach((vyVal, idx) => {
            if (!enraged && idx === 1) return;
            this.spawnProjectile({
              fromPlayer: false, kind: 'hex_goblet',
              x: b.x + (b.facing === 1 ? b.w : 0), y: b.y + 16,
              vx: b.facing * 138, vy: vyVal, r: 6, damage: 1, maxLife: 3.0, color: '#d84a6b',
            });
          });
        } else {
          b.stateTimer = 0.36;
          b.x = b.x > arenaMid ? this.level.bossArenaX + 80 : this.level.bossArenaX + 380;
          this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 18, '#d84a6b', 110, 60, 3);
          if (enraged && !b.addSpawned) {
            b.addSpawned = true;
            this.enemies.push({
              id: 99, archetype: 'prowler', name: 'Banquet Illusion', elite: false,
              x: this.level.bossArenaX + 240, y: GROUND_Y - 28, vx: 0, vy: 0, w: 20, h: 30,
              facing: -1, hp: 28, maxHp: 28, burnTimer: 0, state: 'patrol', stateTimer: 0.4,
              hitFlashTimer: 0, shieldBroken: false, barked: true, koAngle: 0, spawnX: this.level.bossArenaX + 240,
            });
          }
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 20, y: GROUND_Y - 8,
              vx: dir * 128, vy: 0, r: 7, damage: 1, maxLife: 2.0, color: '#d84a6b',
            });
          });
        }
        break;
      }

      case 'olad': {
        if (pat === 0) {
          b.stateTimer = 0.45;
          b.vx = b.facing * (enraged ? 285 : 250);
          b.vy = -210;
        } else if (pat === 1) {
          b.stateTimer = 0.36;
          [-14, -76].forEach((vyVal) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'sun_orb',
              x: b.x + (b.facing === 1 ? b.w : 0), y: b.y + 18,
              vx: b.facing * 150 * Math.min(1.2, diffScale), vy: vyVal, r: 5, damage: 1, maxLife: 2.8, color: '#f59e0b',
            });
          });
        } else {
          b.stateTimer = 0.36;
          if (enraged && !b.addSpawned) {
            b.addSpawned = true;
            this.enemies.push({
              id: 98, archetype: 'lancer', name: 'Olad Outrider', elite: false,
              x: this.level.bossArenaX + 60, y: GROUND_Y - 28, vx: 0, vy: 0, w: 20, h: 30,
              facing: 1, hp: 34, maxHp: 34, burnTimer: 0, state: 'patrol', stateTimer: 0.4,
              hitFlashTimer: 0, shieldBroken: false, barked: true, koAngle: 0, spawnX: this.level.bossArenaX + 60,
            });
          }
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 20, y: GROUND_Y - 8,
              vx: dir * 138, vy: 0, r: 7, damage: 1, maxLife: 2.0, color: '#f59e0b',
            });
          });
        }
        break;
      }

      case 'arzhang': {
        if (pat === 0) {
          b.stateTimer = 0.48;
          b.vx = b.facing * (enraged ? 275 : 240);
        } else if (pat === 1) {
          b.stateTimer = 0.36;
          this.spawnProjectile({
            fromPlayer: false, kind: 'millstone',
            x: b.x + (b.facing === 1 ? b.w : 0), y: b.y + 18,
            vx: b.facing * 146, vy: -108, r: 10, damage: 1, maxLife: 3.1, color: '#f6ad55',
          });
        } else {
          b.stateTimer = 0.4;
          b.vy = -220;
          this.addTrauma(0.42);
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 20, y: GROUND_Y - 8,
              vx: dir * 142, vy: 0, r: 8, damage: 1, maxLife: 2.1, color: '#f6ad55',
            });
          });
        }
        break;
      }

      case 'div_e_sepid': {
        if (pat === 0) {
          b.stateTimer = b.phase === 2 ? 0.52 : 0.44;
          b.vx = b.facing * (b.phase === 2 ? 305 : 250);
          b.vy = b.phase === 2 ? -230 : -198;
        } else if (pat === 1) {
          b.stateTimer = 0.38;
          const count = b.phase === 2 ? 2 : 1;
          for (let m = 0; m < count; m++) {
            this.spawnProjectile({
              fromPlayer: false, kind: 'millstone',
              x: b.x + (b.facing === 1 ? b.w : 0), y: b.y + 20,
              vx: b.facing * (150 - m * 26), vy: -102 - m * 55, r: 10, damage: 1, maxLife: 3.2, color: this.level.palette.hazard,
            });
          }
        } else {
          b.stateTimer = 0.4;
          this.addTrauma(0.45);
          [-1, 1].forEach((dir) => {
            this.spawnProjectile({
              fromPlayer: false, kind: 'shockwave',
              x: b.x + b.w / 2 + dir * 22, y: GROUND_Y - 8,
              vx: dir * (b.phase === 2 ? 156 : 134), vy: 0, r: 8, damage: 1, maxLife: 2.2, color: '#f59e0b',
            });
          });
        }
        break;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    const b = this.boss;

    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      proj.life += dt;
      if (proj.life >= proj.maxLife) {
        proj.active = false;
        continue;
      }

      if (proj.kind === 'millstone' && !proj.reflected) {
        proj.vy += 180 * dt;
        if (proj.y + proj.r >= GROUND_Y) {
          proj.y = GROUND_Y - proj.r;
          proj.vy = -110;
        }
      }

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (proj.fromPlayer && proj.kind === 'rakhsh_summon') {
        // Khan I signature: Rakhsh's stampede tramples the reed thickets that wall the path.
        this.platforms = this.platforms.filter((plat) => {
          if (plat.kind !== 'reeds') return true;
          if (!this.overlaps(proj.x - proj.r, proj.y - proj.r, proj.r * 2, proj.r * 2, plat.x, plat.y, plat.w, plat.h)) return true;
          this.spawnParticles(plat.x + plat.w / 2, plat.y + plat.h * 0.6, 20, '#4d7c3a', 130, 90, 3);
          this.addTrauma(0.2);
          return false;
        });
      }

      if (proj.fromPlayer) {
        if (proj.kind === 'arrow' && this.level.mechanicId === 'oasis_spring' && this.khan2Phase === 'oasis_hunt') {
          for (const onager of this.onagers) {
            if (onager.state === 'snared') continue;
            if (this.overlaps(proj.x - proj.r - 4, proj.y - proj.r - 6, proj.r * 2 + 8, proj.r * 2 + 12, onager.x, onager.y - 6, onager.w, onager.h + 8)) {
              onager.state = 'snared';
              onager.vx = 0;
              proj.active = false;
              this.onagerHunted = true;
              this.score += 250;
              this.bestScore = Math.max(this.bestScore, this.score);
              this.khan2Phase = 'oasis_oath';
              this.khan2Timer = 3.6;
              this.player.x = KHAN2_OASIS_RAKHSH_X - 58;
              this.player.facing = 1;
              this.addTrauma(0.22);
              soundEngine.playFanfare(true);
              this.spawnParticles(onager.x + onager.w / 2, onager.y + onager.h * 0.4, 24, '#fde047', 130, 80, 2);
              this.dialogueQueue = [];
              this.activeDialogue = null;
              this.queueDialogue([KHAN2_DIALOGUES.oath]);
              this.showBanner('ONAGER HUNTED! THE OATH TO RAKHSH');
              break;
            }
          }
        }
        if (proj.kind === 'kamand_rope' && this.level.mechanicId === 'zabol_hunt') {
          for (const onager of this.onagers) {
            if (onager.state === 'snared') continue;
            if (
              this.overlaps(
                proj.x - proj.r - 4,
                proj.y - proj.r - 6,
                proj.r * 2 + 8,
                proj.r * 2 + 12,
                onager.x,
                onager.y - 6,
                onager.w,
                onager.h + 8
              )
            ) {
              onager.state = 'snared';
              onager.snareTimer = 1.4;
              onager.vx = 0;
              onager.facing = p.x < onager.x ? 1 : -1;
              proj.active = false;
              this.onagerHunted = true;
              this.score += 200;
              this.bestScore = Math.max(this.bestScore, this.score);
              this.addTrauma(0.25);
              soundEngine.playFanfare(true);
              this.spawnParticles(onager.x + onager.w / 2, onager.y + onager.h * 0.4, 20, '#facc15', 130, 80, 2);
              this.showBanner('ONAGER SNARED! RIDE TO REEDBED CAMP →');
              this.dialogueQueue = [];
              this.activeDialogue = null;
              this.queueDialogue([PROLOGUE_DIALOGUES.onagerSnared]);
              break;
            }
          }
        }
        for (const e of this.enemies) {
          if (e.state === 'ko') continue;
          if (!proj.active) break;
          if (proj.hitEnemyIds && proj.hitEnemyIds.includes(e.id)) continue;
          if (this.overlaps(proj.x - proj.r, proj.y - proj.r, proj.r * 2, proj.r * 2, e.x, e.y, e.w, e.h)) {
            if (proj.hitEnemyIds) proj.hitEnemyIds.push(e.id);
            e.shieldBroken = true;
            e.state = 'stunned';
            e.stateTimer = 1.6;
            this.damageEnemy(e, proj.damage, Math.sign(proj.vx || 1) * 140);
            if (proj.kind !== 'rakhsh_summon') proj.active = false;
          }
        }
        if (
          proj.active &&
          !proj.hitBoss &&
          this.bossArenaLocked &&
          b.state !== 'ko' &&
          this.overlaps(proj.x - proj.r, proj.y - proj.r, proj.r * 2, proj.r * 2, b.x, b.y, b.w, b.h)
        ) {
          proj.hitBoss = true;
          b.veiled = false;
          if (proj.kind === 'rakhsh_summon') {
            // Rakhsh Rush strikes cleanly ONCE and gallops right past the boss instead of pushing/one-shotting!
            b.state = 'stunned';
            b.stateTimer = 1.05;
            this.damageBoss(proj.damage);
          } else {
            if (proj.kind === 'kamand_rope' || proj.reflected) {
              b.state = 'stunned';
              b.stateTimer = 1.7;
            }
            if (b.id === 'olad' && proj.kind === 'kamand_rope' && b.hp <= b.maxHp * 0.35) {
              this.showBanner('OLAD BOUND IN THE 60-COIL KAMAND!');
              this.score += 250;
              this.damageBoss(b.hp, false, true);
            } else {
              this.damageBoss(proj.damage);
            }
            proj.active = false;
          }
        }
      } else {
        if (this.overlaps(proj.x - proj.r, proj.y - proj.r, proj.r * 2, proj.r * 2, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) {
          if (proj.kind === 'dragon_flame' && this.level.mechanicId === 'babr_flame_ward' && p.mythicActiveTimer > 0) {
            proj.active = false;
            this.spawnParticles(proj.x, proj.y, 10, '#f4b942', 90, 60, 2);
            continue;
          }
          proj.active = false;
          this.damagePlayer(proj.damage, Math.sign(proj.vx || 1) * 115);
        }
      }
    }
  }

  public damageEnemy(e: EnemyEntity, amount: number, knockbackVx: number, silentDot: boolean = false): void {
    e.hp -= amount;
    if (!silentDot) {
      e.hitFlashTimer = 0.06;
      e.lastHitTimer = 0.5;
      // Cancel basic enemy attack immediately if hit during windup or active frames
      if (e.state === 'windup' || e.state === 'active') {
        e.state = 'patrol';
        e.stateTimer = Math.max(e.stateTimer, 0.52);
        e.vy = Math.min(e.vy, -45);
      }
      e.vx = knockbackVx;
      this.hitstopTimer = 0.032;
      this.addTrauma(0.24);
      this.cameraKickX += Math.sign(knockbackVx || this.player.facing) * 3.2;
      this.comboCount += 1;
      this.comboDecayTimer = 2.6;
      soundEngine.playHeavyHit();
      hapticsEngine.trigger(amount >= 28 ? 'hitHeavy' : 'hitLight');
      this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 14, '#b91c1c', 115, 160, 2);
      const isCrit = amount >= 26 || e.state === 'stunned';
      this.spawnFloatingNumber(e.x + e.w / 2, e.y - 4, `${Math.round(amount)}`, isCrit ? 'crit' : 'damage');
    }

    if (e.hp <= 0) {
      e.hp = 0;
      e.state = 'ko';
      e.stateTimer = 0.38;
      e.vy = -170;
      this.kills += 1;
      this.score += e.elite ? 220 : 100;
      this.bestScore = Math.max(this.bestScore, this.score);

      // Vial of Demon Blood relic: every 3rd kill restores +1 HP & +20 Spirit
      if (this.hasRelic('blood_of_div') && this.kills % 3 === 0) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
        this.player.spirit = Math.min(this.player.maxSpirit, this.player.spirit + 20);
      }

      if (this.kills % 2 === 1) {
        const line = ROSTAM_BARKS.kill[this.kills % ROSTAM_BARKS.kill.length];
        this.spawnBark(this.player.x + this.player.w / 2, this.player.y - 12, line.text, line.persianText, true);
      }
      this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 22, this.level.palette.cloudGold, 140, 180, 3);
    }
  }

  public damageBoss(amount: number, silentDot: boolean = false, ignoreArmor: boolean = false): void {
    const b = this.boss;
    if (b.state === 'ko') return;

    // Boss Battle Armor reduces raw blows while active/guarding, encouraging players to punish recovery/stun windows!
    const inPunishWindow = b.state === 'recovery' || b.state === 'stunned' || (b.backExposedTimer ?? 0) > 0;
    const armor = !silentDot && !ignoreArmor && !inPunishWindow ? (b.armor ?? 0.32) : 0;
    const finalDmg = Math.max(1, Math.round(amount * (1 - armor)));

    b.hp = Math.max(0, b.hp - finalDmg);
    if (!silentDot) {
      b.hitFlashTimer = 0.06;
      b.hitReactTimer = inPunishWindow ? 0.34 : 0.20;
      this.hitstopTimer = inPunishWindow ? 0.058 : 0.036;
      this.addTrauma(inPunishWindow ? 0.40 : 0.24);
      this.cameraKickX += this.player.facing * (inPunishWindow ? 4.5 : 2.6);
      this.comboCount += 1;
      this.comboDecayTimer = 2.8;
      if (armor > 0) {
        soundEngine.playShieldClang();
        this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.45, 10, '#cbd5e1', 110, 130, 2);
      } else {
        soundEngine.playHeavyHit();
      }
      hapticsEngine.trigger(inPunishWindow ? 'hitHeavy' : 'hitLight');
      this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, inPunishWindow ? 20 : 12, '#b91c1c', 135, 150, 3);
      this.bossGhostHoldTimer = 0.22;
      const isBossCrit = inPunishWindow && (finalDmg >= 24 || b.state === 'stunned');
      this.spawnFloatingNumber(b.x + b.w / 2, b.y - 6, `${finalDmg}`, isBossCrit ? 'crit' : 'damage');
    }

    // Universal Phase-2 Awakening at <= 50% HP with aura shockwave & hit-stop
    if (b.hp > 0 && b.hp <= b.maxHp * 0.5 && b.phase !== 2) {
      b.phase = 2;
      b.phaseShiftTimer = 0.9;
      this.bossPhaseWaveTimer = 0.75;
      this.bossPhaseWaveX = b.x + b.w / 2;
      this.bossPhaseWaveY = b.y + b.h * 0.5;
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.085);
      this.addTrauma(0.55);
      soundEngine.playBossTelegraph();
      hapticsEngine.trigger('bossPhase');
      this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.45, 26, '#ef4444', 165, 130, 3);
      this.spawnParticles(b.x + b.w / 2, b.y + b.h * 0.45, 14, '#eab64d', 140, 120, 2);
      this.spawnFloatingNumber(b.x + b.w / 2, b.y - 16, 'FURY!', 'crit');
      if (b.id === 'div_e_sepid') {
        this.showBanner('DIV-E SEPID IS MAIMED — DESPERATE GRAPPLE FURY!');
      } else if (b.id === 'shir_e_jiyan') {
        this.showBanner('SHIR-E JIYAN ROARS — BLOODLUST PHASE II!');
      } else {
        this.showBanner('BOSS ENRAGED — PHASE II');
      }
    }

    if (b.hp <= 0) {
      b.state = 'ko';
      b.stateTimer = 0.95;
      b.hitReactTimer = 0;
      this.hitstopTimer = 0.13;
      this.slowmoTimer = 0.78;
      this.slowmoScale = 0.24;
      this.bossKoFlashTimer = 0.78;
      this.bossKoX = b.x + b.w / 2;
      this.bossKoY = b.y + b.h * 0.48;
      this.addTrauma(0.88);
      this.kills += 1;
      this.score += 500 + Math.max(0, Math.round(120 - this.stageTime) * 5);
      this.bestScore = Math.max(this.bestScore, this.score);
      if (this.khanIndex + 1 > this.highestReachedStage && this.khanIndex + 1 < LEVELS.length) {
        this.highestReachedStage = this.khanIndex + 1;
      }
      for (const e of this.enemies) {
        if (e.state !== 'ko') {
          e.state = 'ko';
          e.stateTimer = 0.35;
          e.vy = -120;
        }
      }
      this.outcome = this.khanIndex === LEVELS.length - 1 ? 'campaign_victory' : 'stage_clear';
      if (this.level.playableHero === 'rakhsh') {
        this.outcomeDelayTimer = 6.6;
        this.dawnCutscenePhase = 'reproach';
        this.dawnCutsceneTimer = 6.6;
        this.player.attackPhase = 'none';
        this.player.attackTimer = 0;
        this.player.bitePhase = 'none';
        this.player.biteTimer = 0;
        this.player.dodgeTimer = 0;
        this.player.mythicCastTimer = 0;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.x = 228;
        this.player.y = GROUND_Y - this.player.h;
        this.player.grounded = true;
        this.player.facing = -1;
        for (const proj of this.projectiles) proj.active = false;
        this.floatingBarks = [];
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue([KHAN1_DAWN_DIALOGUES[0]]);
        this.showBanner('DAWN BREAKS — ROSTAM AWAKENS');
      } else {
        this.outcomeDelayTimer = 1.25;
        this.dialogueQueue = [];
        this.activeDialogue = null;
        this.queueDialogue(BOSS_VICTORY_DIALOGUES[b.id]);
      }
      soundEngine.playFanfare(true);
      hapticsEngine.trigger('khanClear');
      this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 36, '#eab64d', 195, 160, 3);
      this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 20, '#fef08a', 150, 140, 2);
      this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 16, '#f43f5e', 175, 120, 2);
    }
  }

  public damagePlayer(amount: number, knockbackVx: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || this.outcome !== 'none') return;
    p.hp = Math.max(0, p.hp - amount);
    if (p.hp <= 0 && !p.usedRevive && this.hasRelic('tears_of_rudabeh')) {
      p.hp = 1;
      p.usedRevive = true;
      p.invulnTimer = 1.8;
      this.showBanner('BLESSING OF RUDABEH — SPARED FROM DEATH!');
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 26, '#fb7185', 140, 80, 3);
      this.spawnBark(p.x + p.w / 2, p.y - 14, 'Rudabeh’s prayer shields me!', 'دعای رودابه نگاهبانم شد!', true);
      return;
    }
    this.damageTaken += amount;
    p.invulnTimer = this.hasRelic('sorush_whisper') ? 0.9 : 0.68;
    p.hitFlashTimer = 0.08;
    p.furyTimer = 3.2;
    p.vx = knockbackVx;
    p.vy = Math.min(p.vy, -155);
    this.hitstopTimer = 0.045;
    this.addTrauma(0.55);
    this.cameraKickX += Math.sign(knockbackVx || -p.facing) * 5.0;
    this.comboCount = 0;
    this.comboDecayTimer = 0;
    soundEngine.playPlayerHurt();
    hapticsEngine.trigger('damageTaken');
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 18, '#b91c1c', 130, 160, 3);
    this.spawnFloatingNumber(p.x + p.w / 2, p.y - 6, `-${amount}`, 'player_hurt');

    // Mantle of Babr-e Bayan relic: golden retaliation shockwaves on hit
    if (this.hasRelic('babr_scales')) {
      [-1, 1].forEach((dir) => {
        this.spawnProjectile({
          fromPlayer: true,
          kind: 'shockwave',
          x: p.x + p.w / 2 + dir * 12,
          y: p.y + 14,
          vx: dir * 210,
          vy: 0,
          r: 12,
          damage: 16,
          maxLife: 0.45,
          color: '#d4a243',
        });
      });
    }

    if (p.hp > 0) {
      const line = ROSTAM_BARKS.hurt[p.hp % ROSTAM_BARKS.hurt.length];
      this.spawnBark(p.x + p.w / 2, p.y - 12, line.text, line.persianText, true);
    } else {
      this.outcome = 'defeat';
      this.outcomeDelayTimer = 0.5;
      soundEngine.playFanfare(false);
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
    }
  }

  public spawnFloatingNumber(
    x: number,
    y: number,
    text: string,
    kind: FloatingNumber['kind'] = 'damage'
  ): void {
    const fn = this.floatingNumbers[this.floatingNumberCursor];
    this.floatingNumberCursor = (this.floatingNumberCursor + 1) % MAX_FLOATING_NUMBERS;
    fn.active = true;
    fn.x = x + (Math.random() - 0.5) * 10;
    fn.y = y;
    fn.vx = (Math.random() - 0.5) * 26;
    fn.vy = kind === 'crit' || kind === 'break' ? -68 : -52;
    fn.text = text;
    fn.kind = kind;
    fn.life = 0;
    fn.maxLife = kind === 'crit' || kind === 'break' ? 0.85 : 0.68;
    fn.scale = kind === 'crit' || kind === 'break' ? 1.25 : 1;
    if (kind === 'crit') {
      fn.color = '#fde047';
      fn.stroke = '#7f1d1d';
    } else if (kind === 'heal') {
      fn.color = '#86efac';
      fn.stroke = '#14532d';
    } else if (kind === 'break') {
      fn.color = '#67e8f9';
      fn.stroke = '#083344';
    } else if (kind === 'player_hurt') {
      fn.color = '#fca5a5';
      fn.stroke = '#450a0a';
    } else {
      fn.color = '#fef3c7';
      fn.stroke = '#090b12';
    }
  }

  public spawnAfterimage(
    x: number,
    y: number,
    w: number,
    h: number,
    facing: 1 | -1,
    color: string,
    kind: AfterimageGhost['kind'] = 'dodge'
  ): void {
    const g = this.afterimages[this.afterimageCursor];
    this.afterimageCursor = (this.afterimageCursor + 1) % MAX_AFTERIMAGES;
    g.active = true;
    g.x = x;
    g.y = y;
    g.w = w;
    g.h = h;
    g.facing = facing;
    g.life = 0;
    g.maxLife = 0.22;
    g.color = color;
    g.kind = kind;
  }

  private updateFloatingNumbersAndGhosts(dt: number): void {
    for (const fn of this.floatingNumbers) {
      if (!fn.active) continue;
      fn.life += dt;
      if (fn.life >= fn.maxLife) {
        fn.active = false;
        continue;
      }
      fn.x += fn.vx * dt;
      fn.y += fn.vy * dt;
      fn.vy += 120 * dt;
    }
    for (const g of this.afterimages) {
      if (!g.active) continue;
      g.life += dt;
      if (g.life >= g.maxLife) {
        g.active = false;
      }
    }
  }

  private updateCamera(dt: number): void {
    const maxCamX = Math.max(0, this.level.levelWidth - VIRTUAL_WIDTH);

    // Khan I (Rakhsh vs Shir-e Jiyan): smoothly track Rakhsh (biased slightly toward the Lion)
    // across the full reedbed so Sleeping Rostam on the left and the Lion on the right NEVER sit in a blind spot!
    if (this.level.playableHero === 'rakhsh') {
      const pCenter = this.player.x + this.player.w / 2;
      const bCenter = this.boss.x + this.boss.w / 2;
      const focusX = this.boss.state !== 'ko' ? pCenter * 0.78 + bCenter * 0.22 : pCenter;
      let targetCamX = focusX - VIRTUAL_WIDTH * 0.48;
      // Guarantee Rakhsh itself always stays comfortably inside the visible viewport
      const minKeepPlayer = pCenter - (VIRTUAL_WIDTH - 64);
      const maxKeepPlayer = pCenter - 64;
      targetCamX = Math.max(minKeepPlayer, Math.min(maxKeepPlayer, targetCamX));
      targetCamX = Math.max(0, Math.min(maxCamX, targetCamX));
      const lerp = 1 - Math.exp(-9.5 * dt);
      this.cameraX += (targetCamX - this.cameraX) * lerp;
      return;
    }

    // Smooth facing look-ahead so mobile players see incoming enemies & ledges earlier
    const targetLookAhead = this.bossArenaLocked
      ? 0
      : Math.abs(this.player.vx) > 20
      ? this.player.facing * 26
      : this.player.facing * 12;
    this.cameraLookAhead += (targetLookAhead - this.cameraLookAhead) * (1 - Math.exp(-4.5 * dt));

    let targetCamX = this.player.x + this.player.w / 2 + this.cameraLookAhead - VIRTUAL_WIDTH * 0.42;
    if (this.bossArenaLocked) {
      targetCamX = this.level.bossArenaX;
    }
    targetCamX = Math.max(0, Math.min(maxCamX, targetCamX));
    const lerp = 1 - Math.exp(-8.5 * dt);
    this.cameraX += (targetCamX - this.cameraX) * lerp;
  }

  private showBanner(text: string): void {
    this.mechanicBanner = text;
    this.mechanicBannerTimer = 2.6;
  }

  public overlaps(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  public getHudSnapshot(): HudSnapshot {
    if (this.state === 'gameover' && this.frozenSnapshot) {
      return { ...this.frozenSnapshot, state: this.state, highestReachedStage: this.highestReachedStage };
    }
    return {
      state: this.state,
      khanIndex: this.khanIndex,
      khanNumber: this.level.khanNumber,
      playableHero: this.level.playableHero,
      noBoss: Boolean(this.level.noBoss),
      khan2Phase: this.level.mechanicId === 'oasis_spring' ? this.khan2Phase : undefined,
      thirstMode: this.level.mechanicId === 'oasis_spring',
      slumberHp: this.slumberHp,
      maxSlumberHp: this.maxSlumberHp,
      dawnCutscene: this.dawnCutscenePhase !== 'none',
      backExposed: (this.boss.backExposedTimer ?? 0) > 0,
      prologuePhase: this.level.mechanicId === 'zabol_hunt' ? this.prologuePhase : undefined,
      onagerHunted: this.onagerHunted,
      fireLit: this.fireLit,
      gateMounted: this.gateMounted,
      highestReachedStage: this.highestReachedStage,
      runSeed: this.runSeed,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      ghostHp: this.playerGhostHp,
      flasks: this.player.flasks,
      maxFlasks: this.player.maxFlasks,
      spirit: Math.round(this.player.spirit),
      maxSpirit: this.player.maxSpirit,
      desertHeat: Math.round(this.player.desertHeat),
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      kills: this.kills,
      elapsedTime: Math.round(this.stageTime),
      damageTaken: this.damageTaken,
      relics: [...this.relics],
      pendingRelicChoices: [...this.pendingRelicChoices],
      activeDialogue: this.activeDialogue,
      dialogueDuration: this.activeDialogue ? this.activeDialogueDuration : 0,
      dialogueRemaining: Math.max(0, this.dialogueTimer),
      dodgeCooldownRatio: Math.min(
        1,
        Math.max(
          0,
          (this.player.dodgeCooldown ?? 0) /
            (this.level.playableHero === 'rakhsh' ? 0.46 : ROSTAM_DODGE_COOLDOWN)
        )
      ),
      dodgeReady: (this.player.dodgeCooldown ?? 0) <= 0,
      comboCount: this.comboCount,
      bossActive: this.bossArenaLocked,
      bossId: this.boss.id,
      bossPhase: this.boss.phase ?? (this.boss.hp <= this.boss.maxHp * 0.5 ? 2 : 1),
      bossTelegraphing: this.boss.state === 'windup',
      bossName: this.boss.name,
      bossTitle: this.boss.title,
      bossHp: Math.max(0, Math.round(this.boss.hp)),
      bossGhostHp: Math.max(0, Math.round(this.boss.ghostHp)),
      bossMaxHp: this.boss.maxHp,
      bossVeiled: this.boss.veiled,
      ramActive: this.ram.active,
      ramInSanctuary: this.isPlayerInRamSanctuary(),
      ramAnchored: Boolean(this.ram.anchored),
      outcome: this.outcome,
      mechanicBanner: this.mechanicBanner,
      mechanicBannerTimer: Math.max(0, this.mechanicBannerTimer),
    };
  }
}
