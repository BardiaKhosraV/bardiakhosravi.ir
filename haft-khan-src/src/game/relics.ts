import { RelicDef, RelicId } from './types';

export const RELICS: RelicDef[] = [
  {
    id: 'simorgh_feather',
    name: 'Feather of Simorgh',
    persianName: 'پرِ سیمرغ',
    description: '+2 Max Vitality, full heal, and +1 Pomegranate Flask.',
    persianDescription: '+۲ جان بیشینه، درمان کامل و +۱ جام انار.',
    accent: '#eab64d',
  },
  {
    id: 'wrath_of_sam',
    name: 'Wrath of Sam Nariman',
    persianName: 'خشمِ سامِ نریمان',
    description: '+35% Gorz Mace damage and extended cleave arc.',
    persianDescription: '+۳۵٪ آسیب گرز گاوپیکر و برد ضربه گسترده‌تر.',
    accent: '#dc2626',
  },
  {
    id: 'hooves_of_rakhsh',
    name: 'Steel Hooves of Rakhsh',
    persianName: 'سُمِ پولادینِ رخش',
    description: 'Grants an extra mid-air leap and +18% movement speed.',
    persianDescription: 'پرش دوگانه در هوا و +۱۸٪ شتاب گام‌های تهمتن.',
    accent: '#f59e0b',
  },
  {
    id: 'babr_scales',
    name: 'Mantle of Babr-e Bayan',
    persianName: 'زرهِ ببرِ بیان',
    description: 'Taking damage unleashes a golden retaliation shockwave.',
    persianDescription: 'به هنگام زخم خوردن، موج زرین بر دشمنان می‌کوبد.',
    accent: '#d97706',
  },
  {
    id: 'atashkadeh_ember',
    name: 'Ember of Adur Farnbag',
    persianName: 'اخگرِ آتشکدهٔ آذر',
    description: 'Gorz strikes ignite demons, dealing burning damage over time.',
    persianDescription: 'ضربات گرز دیوان را به آتش می‌کشد و پیوسته می‌سوزاند.',
    accent: '#ea580c',
  },
  {
    id: 'blood_of_div',
    name: 'Vial of Demon Blood',
    persianName: 'خونِ دیوِ مازندران',
    description: 'Slaying every 3rd enemy restores +1 Vitality and +20 Spirit.',
    persianDescription: 'با هلاکت هر سه دشمن، +۱ جان و +۲۰ فرّ ایزدی می‌یابی.',
    accent: '#be123c',
  },
  {
    id: 'farr_izadi',
    name: 'Light of Farr-e Izadi',
    persianName: 'نورِ فرّ ایزدی',
    description: '+55% Spirit regeneration and faster Mythic Skill cooldown.',
    persianDescription: '+۵۵٪ بازیابی فرّ ایزدی و آماده شدن تندتر فنِّ اساطیری.',
    accent: '#25b0c4',
  },
  {
    id: 'crown_of_kawus',
    name: 'Signet of Kay Kawus',
    persianName: 'نگینِ شاه کی‌کاووس',
    description: 'Stunned enemies and unveiled bosses suffer 2× critical damage.',
    persianDescription: 'دشمنان و دیوانِ گنگ‌شده دو برابر آسیب می‌بینند.',
    accent: '#facc15',
  },
  {
    id: 'chalice_of_jamshid',
    name: 'Chalice of Jamshid',
    persianName: 'جامِ جهان‌نمای جمشید',
    description: '+1 Max Flask; drinking restores +3 HP with brief invulnerability.',
    persianDescription: '+۱ جام انار؛ نوشیدن آن ۳ جان می‌افزاید و سپر دمی می‌سازد.',
    accent: '#a855f7',
  },
  {
    id: 'derafsh_kaviani',
    name: 'Banner of Kaveh (Derafsh)',
    persianName: 'درفشِ کاویانی',
    description: '+1 Max Vitality and +35% Mythic Skill damage & shockwave power.',
    persianDescription: '+۱ جان بیشینه و +۳۵٪ توانِ فنِّ اساطیری در نبرد.',
    accent: '#f59e0b',
  },
  {
    id: 'arrow_of_arash',
    name: 'Arrow of Arash',
    persianName: 'تیرِ آرشِ کمانگیر',
    description: 'Every 3rd Gorz strike fires a piercing golden wind-bolt.',
    persianDescription: 'هر سومین ضربهٔ گرز، تیرِ زرینِ شکافنده به پیش می‌فرستد.',
    accent: '#38bdf8',
  },
  {
    id: 'tears_of_rudabeh',
    name: 'Blessing of Rudabeh',
    persianName: 'دعایِ رودابه و زال',
    description: 'Once per Khan, survive a fatal blow with 1 HP and golden ward.',
    persianDescription: 'در هر خوان یک بار از ضربهٔ مرگبار با ۱ جان زنده می‌مانی.',
    accent: '#fb7185',
  },
  {
    id: 'sorush_whisper',
    name: 'Whisper of Sorush',
    persianName: 'ندایِ سروشِ فرخنده',
    description: 'Cools Desert Thirst faster and extends post-hit invulnerability.',
    persianDescription: 'عطش بیابان را تندتر فرومی‌نشاند و سپر پس از زخم را می‌افزاید.',
    accent: '#34d399',
  },
  {
    id: 'gorz_of_fereydun',
    name: 'Bull-Mace of Fereydun',
    persianName: 'گرزِ گاوسارِ فریدون',
    description: 'Shatters bronze shields in 1 hit and deals +25% bonus stun damage.',
    persianDescription: 'سپرهای مفرغی را با یک ضربه می‌شکند و دشمنان را گیج می‌کند.',
    accent: '#f97316',
  },
];

/** Deterministic Mulberry32 PRNG for reproducible roguelike seeds */
export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Roll 3 unique unowned relics deterministically from seed & Khan index */
export function rollRelicChoices(ownedIds: RelicId[], seed: number, khanIndex: number): RelicDef[] {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  const source = pool.length >= 3 ? [...pool] : [...RELICS];
  const rng = createSeededRng(seed + (khanIndex + 1) * 7919);

  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = source[i];
    source[i] = source[j];
    source[j] = tmp;
  }
  return source.slice(0, 3);
}
