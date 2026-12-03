import { EnemyArchetype, LevelDef, PlatformDef } from './types';
import { createSeededRng } from './relics';

export const GROUND_Y = 232; // Out of 270 virtual height (480x270 16:9 pixel canvas)

export const LEVELS: LevelDef[] = [
  // ============================================================================
  // STAGE 0 (PROLOGUE): Farewell at Zabolestan & The Onager Plain
  // ============================================================================
  {
    khanNumber: 0,
    persianNumberLabel: 'مقدمه',
    title: 'Farewell at Zabolestan & The Onager Plain',
    persianTitle: 'وداع در زابلستان و دشتِ گور',
    persianSubtitle: 'Prologue · Zabolestan Courtyard, Rakhsh & Kamand Hunt',
    couplet:
      'He roasted the steppe game beside Rakhsh, spread a bed of reeds, and amidst peril laid down to fearless rest.',
    persianMesra1: 'سپردم تو را به داورِ دادگر',
    persianMesra2: 'چنین آمدم بخششِ روزگار',
    persianVictoryMesra1: 'چو بریان بخورد و بیارمید رخت',
    persianVictoryMesra2: 'درِ بیم را جایِ ایمن شناخت',
    mechanicId: 'zabol_hunt',
    mechanicName: 'Keyani Kamand',
    persianMechanicName: 'کمندِ کیانی',
    mechanicClue: '[A/D] Move/Ride · [J/K] Cast Kamand & Kindle Fire',
    persianMechanicClue: '[A/D] حرکت / تاخت · [J/K] پرتاب کمند و افروختن آتش',
    palette: {
      skyTop: '#243c5a',
      skyBottom: '#e7a960',
      cloudGold: '#fbbf24',
      rockPrimary: '#5c3c28',
      rockSecondary: '#8c5d3c',
      rockHighlight: '#d4a243',
      tileFill: '#3b2416',
      tileTrim: '#d4a243',
      tilePattern: '#593722',
      foliage: '#4a5d23',
      accent: '#eab308',
      hazard: '#ea580c',
    },
    levelWidth: 2400,
    bossArenaX: 2320,
    enemyFreeUntilX: 2400,
    platforms: [
      { x: 0, y: GROUND_Y, w: 2400, h: 40, kind: 'solid' },
      { x: 40, y: 186, w: 112, h: 12, kind: 'oneway' },
      { x: 980, y: 196, w: 112, h: 12, kind: 'oneway' },
      { x: 1420, y: 192, w: 120, h: 12, kind: 'oneway' },
    ],
    hazards: [],
    props: [
      { x: 120, y: GROUND_Y, kind: 'archway' },
      { x: 450, y: GROUND_Y, kind: 'cypress' },
      { x: 560, y: GROUND_Y, kind: 'zabol_gate' },
      { x: 2070, y: GROUND_Y, kind: 'brushpile', used: false },
    ],
    enemies: [],
    boss: {
      id: 'shir_e_jiyan',
      name: 'Reedbed Silence',
      persianName: 'سکوتِ نیزار',
      title: 'Threshold of the Seven Trials',
      persianTitle: 'آستانه هفت‌خوان',
      maxHp: 1,
      x: 9999,
      y: GROUND_Y - 50,
      w: 60,
      h: 50,
    },
  },
  // ============================================================================
  // KHAN I: Rakhsh & The Ferocious Lion (خوان نخست: نبرد شبانهٔ رخش با شیر ژیان)
  // ============================================================================
  {
    khanNumber: 1,
    playableHero: 'rakhsh',
    persianNumberLabel: 'خوان اول',
    title: 'The Lion’s Reedbed Lair',
    persianTitle: 'بیشهٔ شیر و نبرد شبانهٔ رخش',
    persianSubtitle: 'Khan-e Avval · Rakhsh Protects Sleeping Rostam',
    couplet: 'With two hooves Rakhsh struck the lion’s crown, and sank keen teeth into its back till the beast was rent upon the dust.',
    persianMesra1: 'دو دست اندر آورد و زد بر سرش',
    persianMesra2: 'همان تیز دندان به پشت اندرش',
    persianVictoryMesra1: 'همی زد بران خاک تا پاره کرد',
    persianVictoryMesra2: 'ددی را بران چاره بیچاره کرد',
    mechanicId: 'rakhsh_charge',
    mechanicName: 'Hooves & Keen Teeth',
    persianMechanicName: 'دو سم و دندان تیز',
    mechanicClue: '[J] Fore-Hooves Counter · [Shift/Space] Dodge · [K] Bite Back',
    persianMechanicClue: '[J] سم‌کوب · [Shift] جاخالی · [K] دندان از پشت شیر',
    palette: {
      skyTop: '#050811',
      skyBottom: '#132036',
      cloudGold: '#c9973e',
      rockPrimary: '#101d2e',
      rockSecondary: '#1c2f47',
      rockHighlight: '#7c9ec2',
      tileFill: '#10211d',
      tileTrim: '#c9973e',
      tilePattern: '#1a3830',
      foliage: '#143628',
      accent: '#d4a243',
      hazard: '#991b1b',
    },
    levelWidth: 720,
    bossArenaX: 0,
    enemyFreeUntilX: 720,
    platforms: [
      { x: 0, y: GROUND_Y, w: 720, h: 40, kind: 'solid' },
      { x: 250, y: 184, w: 86, h: 12, kind: 'oneway' },
      { x: 465, y: 184, w: 86, h: 12, kind: 'oneway' },
    ],
    hazards: [],
    props: [
      { x: 52, y: GROUND_Y, kind: 'cypress' },
      { x: 186, y: GROUND_Y, kind: 'campfire' },
      { x: 658, y: GROUND_Y, kind: 'cypress' },
    ],
    enemies: [],
    boss: {
      id: 'shir_e_jiyan',
      name: 'Shir-e Jiyan',
      persianName: 'شیرِ ژیان',
      title: 'The Ferocious Reed-Lion',
      persianTitle: 'شیرِ خونخوار نیزار مازندران',
      maxHp: 135,
      x: 548,
      y: GROUND_Y - 42,
      w: 56,
      h: 42,
    },
  },

  // ============================================================================
  // KHAN II: The Scorching Desert of Thirst (خوان دوم: بیابان تشنگی و چشمهٔ معجزه‌آسا)
  // ============================================================================
  {
    khanNumber: 2,
    playableHero: 'rostam',
    noBoss: true,
    persianNumberLabel: 'خوان دوم',
    title: 'The Scorching Desert of Thirst',
    persianTitle: 'بیابان تشنگی و راهنمایی میشِ یزدانی',
    persianSubtitle: 'Khan-e Dovvom · Environmental Survival & The Oasis Spring',
    couplet: 'A wild mountain ram passed before him; when the hero beheld it, his heart revived as it led him toward the living spring.',
    persianMesra1: 'همانگه یکی میش نیکوسرین',
    persianMesra2: 'بپیمود پیش تهمتن زمین',
    persianVictoryMesra1: 'اگر دشمن آید سوی من بپوی',
    persianVictoryMesra2: 'تو با دیو و شیران مشو جنگجوی',
    mechanicId: 'oasis_spring',
    mechanicName: 'Tracks of the Celestial Ram',
    persianMechanicName: 'ردپای میشِ یزدانی',
    mechanicClue: '[A/D] Endure Heat · [K] Reveal Mirage Tracks · Follow Ram to Spring',
    persianMechanicClue: '[A/D] پیمودنِ گرما · [K] روشنایی ردپای میش · دنبال کردن تا چشمه',
    palette: {
      skyTop: '#9a3412',
      skyBottom: '#fde68a',
      cloudGold: '#fef08a',
      rockPrimary: '#a64b24',
      rockSecondary: '#d97736',
      rockHighlight: '#fcd34d',
      tileFill: '#78350f',
      tileTrim: '#06b6d4',
      tilePattern: '#b45309',
      foliage: '#06b6d4',
      accent: '#22d3ee',
      hazard: '#ea580c',
    },
    levelWidth: 2320,
    bossArenaX: 2240,
    enemyFreeUntilX: 2320,
    platforms: [
      { x: 0, y: GROUND_Y, w: 340, h: 40, kind: 'solid' },
      { x: 345, y: 196, w: 70, h: 12, kind: 'oneway' },
      { x: 420, y: GROUND_Y, w: 340, h: 40, kind: 'solid' },
      { x: 775, y: 186, w: 110, h: 12, kind: 'mirage' },
      { x: 900, y: GROUND_Y, w: 220, h: 40, kind: 'solid' },
      { x: 1135, y: 186, w: 110, h: 12, kind: 'mirage' },
      { x: 1260, y: GROUND_Y, w: 220, h: 40, kind: 'solid' },
      { x: 1495, y: 186, w: 110, h: 12, kind: 'mirage' },
      { x: 1620, y: GROUND_Y, w: 700, h: 40, kind: 'solid' },
    ],
    hazards: [
      { x: 340, y: GROUND_Y + 10, w: 80, h: 30, kind: 'quicksand' },
      { x: 760, y: GROUND_Y + 8, w: 140, h: 32, kind: 'quicksand' },
      { x: 1120, y: GROUND_Y + 8, w: 140, h: 32, kind: 'quicksand' },
      { x: 1480, y: GROUND_Y + 8, w: 140, h: 32, kind: 'quicksand' },
    ],
    props: [
      { x: 220, y: GROUND_Y, kind: 'desert_cairn' },
      { x: 560, y: GROUND_Y, kind: 'desert_cairn' },
      { x: 960, y: GROUND_Y, kind: 'desert_cairn' },
      { x: 1360, y: GROUND_Y, kind: 'desert_cairn' },
      { x: 1840, y: GROUND_Y, kind: 'oasis_spring_pool', used: false },
    ],
    enemies: [],
    boss: {
      id: 'div_e_sarab',
      name: 'Mirage of Thirst',
      persianName: 'سرابِ تشنگی',
      title: 'Trial of Endurance',
      persianTitle: 'آزمونِ تشنگی',
      maxHp: 140,
      x: 9999,
      y: GROUND_Y - 46,
      w: 40,
      h: 46,
    },
  },

  // ============================================================================
  // KHAN III: The Canyon of Dragonfire (خوان سیوم: رزم رستم با اژدها)
  // ============================================================================
  {
    khanNumber: 3,
    persianNumberLabel: 'خوان سوم',
    title: 'The Gorge of the Fire-Dragon',
    persianTitle: 'رزمِ تهمتن و رخش با اژدهای دژم',
    persianSubtitle: 'Khan-e Sevvom · Nabard ba Azhdaha',
    couplet: 'The World-Creator made the night so bright that the earth could no longer hide the dragon; Rakhsh tore its shoulder as Rostam struck off its head.',
    persianMesra1: 'چنان ساخت روشن جهان‌آفرین',
    persianMesra2: 'که پنهان نکرد اژدها را زمین',
    persianVictoryMesra1: 'بدرید کتفش بدندان چو شیر',
    persianVictoryMesra2: 'بزد تیغ و بنداخت از بر سرش',
    mechanicId: 'babr_flame_ward',
    mechanicName: 'Babr-e Bayan & Light of Yazdan',
    persianMechanicName: 'ببرِ بیان و روشنایی یزدان',
    mechanicClue: '[K] Light of Yazdan · Reveals Vanished Dragon & Blocks Flame',
    persianMechanicClue: '[K] فروغ یزدان · پدیدار کردن اژدهای پنهان و زره ببر بیان',
    palette: {
      skyTop: '#161124',
      skyBottom: '#3c1926',
      cloudGold: '#f4a23e',
      rockPrimary: '#2c223d',
      rockSecondary: '#4f355c',
      rockHighlight: '#d96b43',
      tileFill: '#241a2e',
      tileTrim: '#d93829',
      tilePattern: '#4a2538',
      foliage: '#2e8b57',
      accent: '#f4b942',
      hazard: '#ff4d29',
    },
    levelWidth: 2080,
    bossArenaX: 1600,
    enemyFreeZones: [[640, 1250]],
    platforms: [
      { x: 0, y: GROUND_Y, w: 440, h: 40, kind: 'solid' },
      { x: 220, y: 180, w: 100, h: 12, kind: 'oneway' },
      { x: 500, y: GROUND_Y, w: 360, h: 40, kind: 'solid' },
      { x: 540, y: 184, w: 110, h: 12, kind: 'oneway' },
      { x: 700, y: 146, w: 100, h: 12, kind: 'oneway' },
      { x: 865, y: 184, w: 70, h: 12, kind: 'oneway' },
      { x: 945, y: 152, w: 80, h: 12, kind: 'oneway' },
      { x: 1080, y: GROUND_Y, w: 260, h: 40, kind: 'solid' },
      { x: 1130, y: 176, w: 110, h: 12, kind: 'oneway' },
      { x: 1420, y: GROUND_Y, w: 660, h: 40, kind: 'solid' },
      { x: 1680, y: 182, w: 100, h: 12, kind: 'oneway' },
      { x: 1920, y: 182, w: 100, h: 12, kind: 'oneway' },
    ],
    hazards: [
      { x: 440, y: GROUND_Y + 8, w: 60, h: 32, kind: 'lava_vent' },
      { x: 860, y: GROUND_Y + 8, w: 220, h: 32, kind: 'lava_vent' },
      { x: 1340, y: GROUND_Y + 8, w: 80, h: 32, kind: 'lava_vent' },
    ],
    props: [
      { x: 150, y: GROUND_Y, kind: 'cypress' },
      { x: 740, y: 146, kind: 'pomegranate_pickup' },
      { x: 985, y: 152, kind: 'pomegranate_pickup' },
      { x: 1570, y: GROUND_Y, kind: 'archway' },
    ],
    enemies: [
      { x: 250, y: GROUND_Y - 28, archetype: 'prowler', name: 'Ash Stalker' },
      { x: 350, y: GROUND_Y - 28, archetype: 'lancer', name: 'Cinder Wyrmling' },
      { x: 560, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Obsidian Scale-Guard' },
      { x: 1260, y: GROUND_Y - 28, archetype: 'archer', name: 'Sulfur Spit-Fiend' },
      { x: 1448, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Cinder Drake-Warden' },
    ],
    boss: {
      id: 'azhdaha',
      name: 'Azhdaha-ye Mazandaran',
      persianName: 'اژدهایِ دژم',
      title: 'The Shadow-Wreathed Dragon',
      persianTitle: 'اژدهای آتش‌دمِ دشتِ مازندران',
      maxHp: 155,
      x: 1950,
      y: GROUND_Y - 52,
      w: 56,
      h: 52,
    },
  },

  // ============================================================================
  // KHAN IV: The Enchanted Banquet (خوان چهارم: زن جادو)
  // ============================================================================
  {
    khanNumber: 4,
    persianNumberLabel: 'خوان چهارم',
    title: 'The Pavilion of the Sorceress',
    persianTitle: 'چشمه و بساطِ زنِ جادوگر',
    persianSubtitle: 'Khan-e Chaharom · Zan-e Jadugar',
    couplet: 'When he sang the name of the Lord of Grace upon the tanbur, the sorceress turned black and withered into a foul hag within his lasso.',
    persianMesra1: 'چو آواز داد از خداوند مهر',
    persianMesra2: 'دگرگونه‌تر گشت جادو به چهر',
    persianVictoryMesra1: 'یکی گنده پیری شد اندر کمند',
    persianVictoryMesra2: 'میانش به خنجر به دو نیم کرد',
    mechanicId: 'tanbur_truth',
    mechanicName: 'Chord of Yazdan (Tanbur)',
    persianMechanicName: 'نوایِ طنبور و نامِ یزدان',
    mechanicClue: '[K] Strum Tanbur · Shatters Glamour & Reveals True Form',
    persianMechanicClue: '[K] نوای طنبور · باطل کردن افسون و نمایاندن چهره جادو',
    palette: {
      skyTop: '#1d1030',
      skyBottom: '#3e1c4a',
      cloudGold: '#e8b84b',
      rockPrimary: '#4d2359',
      rockSecondary: '#7a3375',
      rockHighlight: '#d84a6b',
      tileFill: '#231636',
      tileTrim: '#28968c',
      tilePattern: '#42255e',
      foliage: '#28968c',
      accent: '#d84a6b',
      hazard: '#a82868',
    },
    levelWidth: 2080,
    bossArenaX: 1600,
    enemyFreeUntilX: 700, // first gate approach is enemy-free (teach, then test)
    platforms: [
      // Rhythm Group 1 -> Portal to Upper Glamour Path or Lower Banquet Floor
      { x: 0, y: GROUND_Y, w: 390, h: 40, kind: 'solid' },
      { x: 240, y: 184, w: 96, h: 12, kind: 'oneway' },
      { x: 410, y: 186, w: 110, h: 12, kind: 'glamour' },
      { x: 425, y: 144, w: 80, h: 12, kind: 'oneway' },
      // Cadence 1 + Rhythm Group 2
      { x: 540, y: GROUND_Y, w: 340, h: 40, kind: 'solid' },
      { x: 640, y: 184, w: 110, h: 12, kind: 'oneway' },
      { x: 900, y: 186, w: 100, h: 12, kind: 'glamour' },
      // Cadence 2 + Rhythm Group 3 (Upper Glamour with reward vs safe lower stepping stone)
      { x: 1020, y: GROUND_Y, w: 280, h: 40, kind: 'solid' },
      { x: 1320, y: 186, w: 110, h: 12, kind: 'glamour' },
      { x: 1345, y: 144, w: 68, h: 12, kind: 'oneway' },
      // Boss Approach Cadence & Arena
      { x: 1450, y: GROUND_Y, w: 630, h: 40, kind: 'solid' },
      { x: 1680, y: 182, w: 96, h: 12, kind: 'oneway' },
      { x: 1810, y: 142, w: 90, h: 12, kind: 'oneway' },
      { x: 1940, y: 182, w: 96, h: 12, kind: 'oneway' },
    ],
    hazards: [
      { x: 390, y: GROUND_Y + 10, w: 150, h: 30, kind: 'hex_brazier' },
      { x: 880, y: GROUND_Y + 10, w: 140, h: 30, kind: 'hex_brazier' },
      { x: 1300, y: GROUND_Y + 10, w: 150, h: 30, kind: 'hex_brazier' },
    ],
    props: [
      { x: 170, y: GROUND_Y, kind: 'cypress' },
      { x: 465, y: 144, kind: 'pomegranate_pickup' },
      { x: 680, y: 184, kind: 'pomegranate_pickup' },
      { x: 1120, y: GROUND_Y, kind: 'cypress' },
      { x: 1378, y: 144, kind: 'pomegranate_pickup' },
      { x: 1570, y: GROUND_Y, kind: 'archway' },
    ],
    enemies: [
      { x: 740, y: GROUND_Y - 28, archetype: 'prowler', name: 'Phantom Dancer' },
      { x: 830, y: GROUND_Y - 28, archetype: 'lancer', name: 'Enchanted Janissary' },
      { x: 1120, y: GROUND_Y - 28, archetype: 'archer', name: 'Glamour Cup-Bearer' },
      { x: 1240, y: GROUND_Y - 28, archetype: 'prowler', name: 'Banquet Shade' },
    ],
    boss: {
      id: 'jadugar',
      name: 'Zan-e Jadugar',
      persianName: 'زنِ جادوگر',
      title: 'Sorceress of the Crimson Banquet',
      persianTitle: 'افسونگرِ بزم و جامِ زهرآگین',
      maxHp: 150,
      x: 1960,
      y: GROUND_Y - 44,
      w: 36,
      h: 44,
    },
  },

  // ============================================================================
  // KHAN V: The Sunless Borderland (خوان پنجم: گرفتار شدن اولاد بر دست رستم)
  // ============================================================================
  {
    khanNumber: 5,
    persianNumberLabel: 'خوان پنجم',
    title: 'The Sunless March of Olad',
    persianTitle: 'سرزمین تاریکی و به کمند افکندن اولاد',
    persianSubtitle: 'Khan-e Panjom · Kamand-e Shast-Kham',
    couplet: 'Rostam cast his long sixty-coiled lasso; the proud warlord’s head fell into the loop, and he bound him to guide the way.',
    persianMesra1: 'بیفگند رستم کمند دراز',
    persianMesra2: 'به خم اندر آمد سر سرفراز',
    persianVictoryMesra1: 'از اسپ اندر آمد دو دستش ببست',
    persianVictoryMesra2: 'بپیش اندر افگند و خود برنشست',
    mechanicId: 'kamand_lasso',
    mechanicName: 'Kamand-e Shast-Kham (60-Coil Lasso)',
    persianMechanicName: 'کمندِ شصت‌خم',
    mechanicClue: '[K] Cast Golden Lasso · Grapples Lanterns & Binds Olad',
    persianMechanicClue: '[K] پرتاب کمند شصت‌خم · تاب خوردن از قندیل‌ها و بستن اولاد',
    palette: {
      skyTop: '#070b14',
      skyBottom: '#142038',
      cloudGold: '#d99b26',
      rockPrimary: '#1b2b4a',
      rockSecondary: '#2d446e',
      rockHighlight: '#94a3b8',
      tileFill: '#111b2e',
      tileTrim: '#d99b26',
      tilePattern: '#1f3254',
      foliage: '#1e3a5f',
      accent: '#f59e0b',
      hazard: '#dc2626',
    },
    levelWidth: 2080,
    bossArenaX: 1600,
    enemyFreeUntilX: 640, // first gate approach is enemy-free (teach, then test)
    platforms: [
      { x: 0, y: GROUND_Y, w: 380, h: 40, kind: 'solid' },
      { x: 240, y: 182, w: 90, h: 12, kind: 'oneway' },
      { x: 500, y: GROUND_Y, w: 360, h: 40, kind: 'solid' },
      { x: 620, y: 184, w: 100, h: 12, kind: 'oneway' },
      { x: 980, y: GROUND_Y, w: 310, h: 40, kind: 'solid' },
      { x: 1060, y: 184, w: 100, h: 12, kind: 'oneway' },
      { x: 1325, y: 188, w: 64, h: 12, kind: 'oneway' },
      { x: 1420, y: GROUND_Y, w: 660, h: 40, kind: 'solid' },
      { x: 1690, y: 172, w: 96, h: 12, kind: 'oneway' },
      { x: 1930, y: 172, w: 96, h: 12, kind: 'oneway' },
    ],
    hazards: [
      { x: 380, y: GROUND_Y + 10, w: 120, h: 30, kind: 'dark_spikes' },
      { x: 860, y: GROUND_Y + 10, w: 120, h: 30, kind: 'dark_spikes' },
      { x: 1290, y: GROUND_Y + 10, w: 130, h: 30, kind: 'dark_spikes' },
    ],
    props: [
      { x: 440, y: 112, kind: 'grapple_lantern' },
      { x: 670, y: 184, kind: 'pomegranate_pickup' },
      { x: 920, y: 112, kind: 'grapple_lantern' },
      { x: 1110, y: 176, kind: 'pomegranate_pickup' },
      { x: 1355, y: 110, kind: 'grapple_lantern' },
      { x: 1570, y: GROUND_Y, kind: 'archway' },
      { x: 1860, y: 106, kind: 'grapple_lantern' },
    ],
    enemies: [
      { x: 650, y: GROUND_Y - 28, archetype: 'lancer', name: 'Borderland Outrider' },
      { x: 790, y: GROUND_Y - 28, archetype: 'archer', name: 'Starless Crossbowman' },
      { x: 1090, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Night-Watch Halberdier' },
      { x: 1230, y: GROUND_Y - 28, archetype: 'lancer', name: 'Olad Vanguard' },
    ],
    boss: {
      id: 'olad',
      name: 'Marzban Olad',
      persianName: 'اولادِ مرزبان',
      title: 'Warlord of the Dark Frontier',
      persianTitle: 'نگهبان مرزهای ظلمت مازندران',
      maxHp: 165,
      x: 1960,
      y: GROUND_Y - 46,
      w: 42,
      h: 46,
    },
  },

  // ============================================================================
  // KHAN VI: Mount Espruz & Arzhang Div (خوان ششم: کوه اسپروز و نبرد با ارژنگ دیو)
  // ============================================================================
  {
    khanNumber: 6,
    persianNumberLabel: 'خوان ششم',
    title: 'Mount Espruz & Arzhang Div',
    persianTitle: 'کوه اسپروز و نبرد با سپهدار ارژنگ دیو',
    persianSubtitle: 'Khan-e Sheshom · Sepahdar Arzhang',
    couplet: 'He roared like thunder amidst the demon camp; seizing Arzhang’s head and ears, he tore it from his body and hurled it at the host.',
    persianMesra1: 'یکی نعره زد در میان گروه',
    persianMesra2: 'تو گفتی بدرید دریا و کوه',
    persianVictoryMesra1: 'سر و گوش بگرفت و یالش دلیر',
    persianVictoryMesra2: 'سر از تن بکندش به کردار شیر',
    mechanicId: 'gorz_quake',
    mechanicName: 'Zor-e Yazdani Earth-Slam',
    persianMechanicName: 'کوفتنِ گرزِ گاوپیکر',
    mechanicClue: '[K] Bull-Mace Quake · Shatters Barricades & Flips Shields',
    persianMechanicClue: '[K] ضربه گرز گاوپیکر · درهم شکستن سدها و سپرهای مفرغی',
    palette: {
      skyTop: '#0d2b38',
      skyBottom: '#174e63',
      cloudGold: '#f6ad55',
      rockPrimary: '#1a365d',
      rockSecondary: '#2b6cb0',
      rockHighlight: '#63b3ed',
      tileFill: '#122936',
      tileTrim: '#f6ad55',
      tilePattern: '#1d465c',
      foliage: '#2c7a7b',
      accent: '#f6ad55',
      hazard: '#c53030',
    },
    levelWidth: 2080,
    bossArenaX: 1600,
    enemyFreeUntilX: 600, // barricade #1 is met alone; shield-wall combos come after
    platforms: [
      { x: 0, y: GROUND_Y, w: 470, h: 40, kind: 'solid' },
      { x: 200, y: 178, w: 96, h: 12, kind: 'oneway' },
      { x: 370, y: GROUND_Y - 124, w: 24, h: 124, kind: 'barricade' },
      { x: 560, y: GROUND_Y, w: 340, h: 40, kind: 'solid' },
      { x: 640, y: 184, w: 100, h: 12, kind: 'oneway' },
      { x: 800, y: GROUND_Y - 124, w: 24, h: 124, kind: 'barricade' },
      { x: 930, y: 190, w: 56, h: 12, kind: 'oneway' },
      { x: 1010, y: GROUND_Y, w: 290, h: 40, kind: 'solid' },
      { x: 1030, y: 176, w: 100, h: 12, kind: 'oneway' },
      { x: 1240, y: GROUND_Y - 124, w: 24, h: 124, kind: 'barricade' },
      { x: 1400, y: GROUND_Y, w: 680, h: 40, kind: 'solid' },
      { x: 1680, y: 182, w: 96, h: 12, kind: 'oneway' },
      { x: 1940, y: 182, w: 96, h: 12, kind: 'oneway' },
    ],
    hazards: [
      { x: 470, y: GROUND_Y + 10, w: 90, h: 30, kind: 'dark_spikes' },
      { x: 900, y: GROUND_Y + 10, w: 110, h: 30, kind: 'dark_spikes' },
      { x: 1300, y: GROUND_Y + 10, w: 100, h: 30, kind: 'dark_spikes' },
    ],
    props: [
      { x: 160, y: GROUND_Y, kind: 'cypress' },
      { x: 690, y: 184, kind: 'pomegranate_pickup' },
      { x: 1080, y: 176, kind: 'pomegranate_pickup' },
      { x: 1570, y: GROUND_Y, kind: 'archway' },
    ],
    enemies: [
      { x: 640, y: GROUND_Y - 28, archetype: 'lancer', name: 'Citadel Berserker' },
      { x: 740, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Iron-Horned Div' },
      { x: 1070, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Iron-Horned Div' },
      { x: 1180, y: GROUND_Y - 28, archetype: 'archer', name: 'Naphtha Hurler' },
      { x: 1440, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Espruz Gatekeeper' },
    ],
    boss: {
      id: 'arzhang',
      name: 'Arzhang Div',
      persianName: 'ارژنگِ دیو',
      title: 'War-Chief of Mazandaran',
      persianTitle: 'سپهدارِ لشکرِ دیوانِ مازندران',
      maxHp: 180,
      x: 1960,
      y: GROUND_Y - 52,
      w: 48,
      h: 52,
    },
  },

  // ============================================================================
  // KHAN VII: The Cavern of the White Demon (خوان هفتم: رزم رستم با دیو سپید)
  // ============================================================================
  {
    khanNumber: 7,
    persianNumberLabel: 'خوان هفتم',
    title: 'The Abyss of the White Demon',
    persianTitle: 'غارِ بی‌بن و رزمِ نهایی با دیو سپید',
    persianSubtitle: 'Khan-e Haftom · Div-e Sepid',
    couplet: 'Pitch-black of face and white-haired as snow, he loomed like a dark mountain; Rostam severed his leg, then plunged his dagger and tore out his heart.',
    persianMesra1: 'به رنگ شبه روی و چون شیر موی',
    persianMesra2: 'جهان پر ز پهنای و بالای اوی',
    persianVictoryMesra1: 'فرو برد خنجر دلش بردرید',
    persianVictoryMesra2: 'جگرش از تن تیره بیرون کشید',
    mechanicId: 'millstone_parry',
    mechanicName: 'Crescent Parry of Babr-e Bayan',
    persianMechanicName: 'تیغِ تابانِ تهمتن',
    mechanicClue: '[K] Solar Crescent · Reflects Millstones & Pierces Darkness',
    persianMechanicClue: '[K] تیغ تابان · شکافتن ظلمت غار و بازگرداندن سنگ آسیاب',
    palette: {
      skyTop: '#090a0f',
      skyBottom: '#1c1824',
      cloudGold: '#f59e0b',
      rockPrimary: '#272736',
      rockSecondary: '#3f3f54',
      rockHighlight: '#e2e8f0',
      tileFill: '#161621',
      tileTrim: '#e11d48',
      tilePattern: '#2b2838',
      foliage: '#9f1239',
      accent: '#f59e0b',
      hazard: '#e11d48',
    },
    levelWidth: 2080,
    bossArenaX: 1600,
    enemyFreeZones: [[540, 880]],
    platforms: [
      { x: 0, y: GROUND_Y, w: 440, h: 40, kind: 'solid' },
      { x: 230, y: 180, w: 100, h: 12, kind: 'oneway' },
      { x: 465, y: 190, w: 56, h: 12, kind: 'oneway' },
      { x: 530, y: GROUND_Y, w: 350, h: 40, kind: 'solid' },
      { x: 580, y: 184, w: 100, h: 12, kind: 'oneway' },
      { x: 720, y: 146, w: 100, h: 12, kind: 'oneway' },
      { x: 912, y: 190, w: 56, h: 12, kind: 'oneway' },
      { x: 990, y: GROUND_Y, w: 310, h: 40, kind: 'solid' },
      { x: 1020, y: 176, w: 110, h: 12, kind: 'oneway' },
      { x: 1380, y: GROUND_Y, w: 700, h: 40, kind: 'solid' },
      { x: 1670, y: 182, w: 96, h: 12, kind: 'oneway' },
      { x: 1810, y: 142, w: 90, h: 12, kind: 'oneway' },
      { x: 1950, y: 182, w: 96, h: 12, kind: 'oneway' },
    ],
    hazards: [
      { x: 440, y: GROUND_Y + 8, w: 90, h: 32, kind: 'lava_vent' },
      { x: 880, y: GROUND_Y + 8, w: 110, h: 32, kind: 'dark_spikes' },
      { x: 1300, y: GROUND_Y + 8, w: 80, h: 32, kind: 'dark_spikes' },
    ],
    props: [
      { x: 760, y: 146, kind: 'pomegranate_pickup' },
      { x: 1070, y: 176, kind: 'pomegranate_pickup' },
      { x: 1440, y: 168, kind: 'pomegranate_pickup' },
      { x: 860, y: GROUND_Y, kind: 'millstone_chute' },
      { x: 1272, y: GROUND_Y, kind: 'millstone_chute' },
      { x: 1570, y: GROUND_Y, kind: 'archway' },
    ],
    enemies: [
      { x: 250, y: GROUND_Y - 28, archetype: 'lancer', name: 'Abyssal Blood-Fiend' },
      { x: 340, y: GROUND_Y - 28, archetype: 'prowler', name: 'Abyssal Stalker' },
      { x: 1090, y: GROUND_Y - 28, archetype: 'shield_guard', name: 'Alabaster Cavern Guard' },
      { x: 1200, y: GROUND_Y - 28, archetype: 'archer', name: 'Black-Rock Hurler' },
      { x: 1440, y: GROUND_Y - 28, archetype: 'lancer', name: 'Abyssal Blood-Fiend' },
    ],
    boss: {
      id: 'div_e_sepid',
      name: 'Div-e Sepid',
      persianName: 'دیوِ سپید',
      title: 'The White Demon of Mazandaran',
      persianTitle: 'سالارِ دیوانِ غارِ مازندران',
      maxHp: 210,
      x: 1960,
      y: GROUND_Y - 58,
      w: 54,
      h: 58,
    },
  },
];

const ARCHETYPE_POOL: EnemyArchetype[] = ['prowler', 'archer', 'lancer', 'shield_guard'];

/** Max Cursed Elites per Khan (index 0..6): elites stay a spike, not the baseline. */
const ELITE_CAP = [1, 1, 1, 2, 2, 3, 3];
/** Minimum distance between enemy spawns so two foes never fuse into one fight. */
const MIN_ENEMY_SPACING = 90;
/** Keep spawns this far from a ledge edge and the last encounter clear of the pre-boss shrine. */
const EDGE_MARGIN = 28;
const PRE_BOSS_CALM = 150;
const SHRINE_BEFORE_ARENA = 65;

interface Segment { x0: number; x1: number }

function groundSegments(platforms: PlatformDef[]): Segment[] {
  return platforms
    .filter((p) => p.kind === 'solid' && p.y === GROUND_Y)
    .map((p) => ({ x0: p.x, x1: p.x + p.w }))
    .sort((a, b) => a.x0 - b.x0);
}

/** Nearest x to `x` that stands on solid ground within [lo, hi], or null. */
function snapToGround(x: number, segs: Segment[], lo: number, hi: number): number | null {
  let best: number | null = null;
  for (const s of segs) {
    const a = Math.max(s.x0 + EDGE_MARGIN, lo);
    const b = Math.min(s.x1 - EDGE_MARGIN, hi);
    if (a > b) continue;
    const c = Math.max(a, Math.min(b, x));
    if (best === null || Math.abs(c - x) < Math.abs(best - x)) best = c;
  }
  return best;
}

/** Find a spot on solid ground near `x` that keeps spacing from already-placed enemies. */
function placeSpaced(
  x: number,
  taken: number[],
  segs: Segment[],
  lo: number,
  hi: number,
  zones: Array<[number, number]> = []
): number | null {
  for (let step = 0; step <= 40; step++) {
    for (const dir of step === 0 ? [0] : [1, -1]) {
      const cand = snapToGround(x + dir * step * 12, segs, lo, hi);
      if (
        cand !== null &&
        taken.every((t) => Math.abs(t - cand) >= MIN_ENEMY_SPACING) &&
        zones.every(([a, b]) => cand < a || cand > b)
      ) {
        return cand;
      }
    }
  }
  return null;
}

function overlapsX(ax: number, aw: number, bx: number, bw: number): boolean {
  return ax < bx + bw && ax + aw > bx;
}

/**
 * Procedural Roguelike Trial Builder (deterministic per run seed).
 * Invariants it guarantees for every seed:
 *  - enemies always stand on solid ground, spaced >= MIN_ENEMY_SPACING apart,
 *    never inside a level's enemy-free teaching zone (enemyFreeUntilX),
 *    and the last 150px before the arena are calm;
 *  - bonus perches only sit above solid ground and never bridge a Mirage/Glamour/pit puzzle;
 *  - elites never exceed ELITE_CAP[khanIndex];
 *  - one Atashkadeh shrine rests the player right before the boss arena.
 */
export function generateKhanInstance(khanIndex: number, runSeed: number): LevelDef {
  const base = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, khanIndex))];
  if (base.khanNumber === 0 || base.playableHero === 'rakhsh' || base.noBoss) {
    return {
      ...base,
      platforms: base.platforms.map((p) => ({ ...p })),
      hazards: base.hazards.map((h) => ({ ...h })),
      props: base.props.map((p) => ({ ...p })),
      enemies: [],
    };
  }

  const khanDepth = Math.max(0, base.khanNumber - 1);
  const rng = createSeededRng(runSeed + base.khanNumber * 4099);
  const segs = groundSegments(base.platforms);

  // Vary oneway perch heights
  const platforms = base.platforms.map((p) => {
    if (p.kind === 'oneway' && p.x < base.bossArenaX - 60) {
      const yShift = Math.round((rng() - 0.5) * 12);
      const minBound = p.y >= 170 ? 176 : 140;
      return { ...p, y: Math.max(minBound, Math.min(192, p.y + yShift)) };
    }
    return { ...p };
  });

  // Bonus perches: only above solid ground, never over a mirage/glamour/barricade, never bridging a pit.
  if (base.khanNumber !== 6) {
    const gates = platforms.filter((p) => p.kind === 'mirage' || p.kind === 'glamour' || p.kind === 'barricade' || p.kind === 'reeds');
    const tryPerch = (x: number, y: number, w: number) => {
      const fitsGround = segs.some((s) => x >= s.x0 + 8 && x + w <= s.x1 - 8);
      const clearOfGates = gates.every((g) => !overlapsX(x - 24, w + 48, g.x, g.w));
      const clearOfPerches = platforms.every((p) => p.kind !== 'oneway' || !overlapsX(x - 16, w + 32, p.x, p.w) || Math.abs(p.y - y) > 30);
      if (fitsGround && clearOfGates && clearOfPerches) platforms.push({ x, y, w, h: 12, kind: 'oneway' });
    };
    tryPerch(950 + Math.round(rng() * 140), 178 + Math.round(rng() * 12), 86);
    tryPerch(1360 + Math.round(rng() * 110), 178 + Math.round(rng() * 12), 82);
  }

  // Props: base props, a fixed pre-boss Atashkadeh shrine (the soulslike "bonfire before the fog gate"),
  // plus atmospheric censer braziers.
  const props = base.props.map((p) => ({ ...p }));
  props.push({ x: base.bossArenaX - SHRINE_BEFORE_ARENA, y: GROUND_Y, kind: 'atashkadeh_shrine', used: false });
  props.push({ x: base.bossArenaX + 40, y: GROUND_Y, kind: 'censer_brazier' });
  props.push({ x: base.levelWidth - 100, y: GROUND_Y, kind: 'censer_brazier' });

  // Enemy roster: jitter + occasional archetype swap, snapped to ground, spaced, calm before the shrine.
  const loX = base.enemyFreeUntilX ?? 240;
  const hiX = base.bossArenaX - PRE_BOSS_CALM;
  const wallZones: Array<[number, number]> = platforms
    .filter((p) => p.kind === 'reeds' || p.kind === 'barricade')
    .map((p) => [p.x - 24, p.x + p.w + 4]);
  const blockedZones = [...(base.enemyFreeZones ?? []), ...wallZones];
  const taken: number[] = [];
  const enemies: LevelDef['enemies'] = [];
  const pushEnemy = (e: LevelDef['enemies'][number]) => {
    const x = placeSpaced(e.x, taken, segs, loX, hiX, blockedZones);
    if (x === null) return false;
    taken.push(x);
    enemies.push({ ...e, x, elite: false });
    return true;
  };

  base.enemies.forEach((e, idx) => {
    const xJitter = Math.round((rng() - 0.5) * 38);
    const swap = idx > 0 && rng() < 0.35;
    const archetype = swap ? ARCHETYPE_POOL[Math.floor(rng() * ARCHETYPE_POOL.length)] : e.archetype;
    pushEnemy({ ...e, x: e.x + xJitter, archetype });
  });

  const extraCount = khanDepth <= 3 ? 1 : 2;
  for (let ex = 0; ex < extraCount; ex++) {
    const extraArch = ARCHETYPE_POOL[Math.floor(rng() * ARCHETYPE_POOL.length)];
    pushEnemy({
      x: 860 + ex * 270 + Math.round(rng() * 110),
      y: GROUND_Y - 28,
      archetype: extraArch,
      name: 'Cursed Mazandaran Fiend',
    });
  }

  // Elites: pick up to ELITE_CAP among enemies after the first two encounters, weighted by Khan depth.
  const eliteChance = 0.35 + khanDepth * 0.1;
  let eliteLeft = ELITE_CAP[Math.max(0, Math.min(6, khanDepth))];
  enemies.forEach((e, idx) => {
    if (idx >= 2 && eliteLeft > 0 && rng() < eliteChance) {
      e.elite = true;
      eliteLeft--;
    }
  });

  return { ...base, platforms, props, enemies };
}
