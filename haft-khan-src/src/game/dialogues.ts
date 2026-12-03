import { BossId, DialogueEntry, EnemyArchetype } from './types';

/**
 * Lore-accurate Shahnameh Boss Confrontation & Milestone Dialogues (Persian + English)
 * Grounded directly in Ferdowsi's Haft Khan-e Rostam verses.
 */
export const BOSS_INTRO_DIALOGUES: Record<BossId, DialogueEntry[]> = {
  shir_e_jiyan: [
    {
      speaker: 'Shir-e Jiyan',
      persianSpeaker: 'شیرِ ژیان',
      isRostam: false,
      text: 'A mortal slumbers in my reed-lair! First I will break this proud steed beneath the moonlight—then the rider himself falls into my jaws!',
      persianText: 'نخست اسب را گفت باید شکست ❖ چو خواهم سوارم خود آید به دست!',
      duration: 3.3,
    },
    {
      speaker: 'Narrator',
      persianSpeaker: 'فردوسی',
      isRostam: true,
      text: 'Rakhsh boils like raging fire—keep the lion back from sleeping Rostam! Crush its lunge with fore-hooves [J], dodge [Shift/Space], and sink keen teeth into its back [K]!',
      persianText: 'رخش چون آتش بجوشد! با دو سم جلو [J] یورشش را بشکن، جاخالی ده و دندان بر پشتش [K] فرو ببر!',
      duration: 3.6,
    },
  ],
  div_e_sarab: [
    {
      speaker: 'Div-e Sarab',
      persianSpeaker: 'دیوِ سراب',
      isRostam: false,
      text: 'The sun drinks your marrow, son of Zal! Chase ghosts of water across the burning dust!',
      persianText: 'آفتاب مغزِ استخوانت را نوشید ای پورِ زال! در ریگِ سوزان سراب بنوش!',
      duration: 2.9,
    },
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'O just Judge, my steed and tongue fail from thirst—if You are pleased with my labor, grant deliverance to Kay Kawus.',
      persianText: 'کای داورِ دادگر، همه رنج و سختی تو آری به سر ❖ پناهت بجز پاک یزدان مکن!',
      duration: 3.1,
    },
  ],
  azhdaha: [
    {
      speaker: 'Azhdaha',
      persianSpeaker: 'اژدهایِ دژم',
      isRostam: false,
      text: 'All this plain is mine and its sky is my breath—no eagle dares fly overhead! Tell me your name before you perish.',
      persianText: 'صد اندر صد از دشت جای منست ❖ بگو نام، نباید که بی‌نام بر دست من روانت برآید!',
      duration: 3.3,
    },
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'I am Rostam, of Dastan, of Sam, of Nariman! Alone I am a vengeful army—and Rakhsh fights beside me!',
      persianText: 'منم رستم، از دستان و از سام و از نیرمم ❖ به تنها یکی کینه‌ور لشکرم!',
      duration: 3.1,
    },
  ],
  jadugar: [
    {
      speaker: 'Zan-e Jadugar',
      persianSpeaker: 'زنِ جادوگر',
      isRostam: false,
      text: 'I heard your tanbur lamenting lonely battles. Take this golden goblet of wine, weary champion, and rest.',
      persianText: 'شنیدم نالهٔ طنبورت را ای پهلوان! از این جامِ زرین بنوش و بیاسای.',
      duration: 3.1,
    },
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'I praise the name of the Creator, Lord of Grace! Look how your false spring withers into blackened hag-bone!',
      persianText: 'چو آواز داد از خداوندِ مهر ❖ سیه گشت چون نامِ یزدان شنید!',
      duration: 3.2,
    },
  ],
  olad: [
    {
      speaker: 'Marzban Olad',
      persianSpeaker: 'اولادِ مرزبان',
      isRostam: false,
      text: 'You tore both ears from my field-warden and trampled the frontier! Name your king and your shelter, madman!',
      persianText: 'دو گوشِ دشتوان بکندی و بر مرز تاختی؟ نامِ تو چیست و پناه تو کیست؟!',
      duration: 3.1,
    },
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'My name is Cloud—a storm raining spears and blades! Yield to my sixty-coiled lasso and guide me to Div-e Sepid!',
      persianText: 'چنین گفت رستم که نامِ من ابر ❖ همه نیزه و تیغ بار آورد!',
      duration: 3.0,
    },
  ],
  arzhang: [
    {
      speaker: 'Arzhang Div',
      persianSpeaker: 'ارژنگِ دیو',
      isRostam: false,
      text: 'Who dares roar at Mount Espruz amidst our watch-fires? My demon host shall grind your bones to dust!',
      persianText: 'کیست آن که در کوه اسپروز نعره می‌زند؟ سپاهِ دیوان استخوانت را بسایَد!',
      duration: 3.0,
    },
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'I have bound Olad to the tree and come like Azar-Goshasp! Your severed head shall scatter your own army!',
      persianText: 'چو آذرگشسب آمدم بر تو! سر و گوشت بکنم و بر لشکرت افکنم!',
      duration: 3.0,
    },
  ],
  div_e_sepid: [
    {
      speaker: 'Div-e Sepid',
      persianSpeaker: 'دیوِ سپید',
      isRostam: false,
      text: 'At midday heat you creep into my bottomless cavern? Though iron shields my arms, I shall tear you limb from limb!',
      persianText: 'به گرمای نیمروز به غارِ بی‌بن آمدی؟ به رنگِ شبه روی و چون شیر موی، زنده نمانی!',
      duration: 3.3,
    },
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'Three drops of your heart’s blood shall restore sight to Shah Kay Kawus! By Yazdan’s strength, I cleave the dark!',
      persianText: 'به خونِ دلِ تو چشمِ شاه کاووس روشن شود! به نیروی جان‌آفرین بر تو تازم!',
      duration: 3.2,
    },
  ],
};

export const BOSS_VICTORY_DIALOGUES: Record<BossId, DialogueEntry[]> = {
  shir_e_jiyan: [
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'Wise Rakhsh, who told you to battle a lion alone? Next time, wake me with your neigh!',
      persianText: 'کای هوشیار، چرا نامدی نزد من با خروش؟ خروشِ توام چون رسیدی به گوش!',
      duration: 3.2,
    },
  ],
  div_e_sarab: [
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'Blessed be this mountain ram: may its plains stay ever green, and may no hunter’s bow ever prevail against it.',
      persianText: 'گیا بر در و دشتِ تو سبز باد ❖ مباد از تو هرگز دلِ یوز شاد!',
      duration: 3.2,
    },
  ],
  azhdaha: [
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'Creator of the World, You granted me wisdom, strength, and Farr—lion, demon, and dragon stand equal before my wrath.',
      persianText: 'تو دادی مرا دانش و زور و فر ❖ که پیشم چه شیر و چه دیو و چه پیل!',
      duration: 3.2,
    },
  ],
  jadugar: [
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'Caught in the lasso’s coil, your glamour rots away. Onward through the sunless march!',
      persianText: 'یکی گنده پیری شد اندر کمند ❖ میانش به خنجر به دو نیم کرد!',
      duration: 3.0,
    },
  ],
  olad: [
    {
      speaker: 'Marzban Olad',
      persianSpeaker: 'اولادِ مرزبان',
      isRostam: false,
      text: 'Spare my life, O Lion-Heart! I will show you Kay Kawus’s prison and the cavern of Div-e Sepid.',
      persianText: 'تنِ من مپرداز خیره ز جان ❖ نمایم ترا خانهٔ بید و دیوِ سپید!',
      duration: 3.2,
    },
  ],
  arzhang: [
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'Shah Kawus hears Rakhsh’s neigh! Wait till midday when the cavern demons sleep—then I claim the White Demon’s heart.',
      persianText: 'خروشیدنِ رخشم آمد به گوش ❖ به خونِ دلِ دیوِ سپید چشمِ شه روشن شود!',
      duration: 3.4,
    },
  ],
  div_e_sepid: [
    {
      speaker: 'Rostam',
      persianSpeaker: 'رستمِ دستان',
      isRostam: true,
      text: 'His heart is torn free! Three drops for Shah Kawus’s eyes—let his darkened sight shine like the sun, and Mazandaran pass to Olad!',
      persianText: 'به چشمش چو اندر کشیدند خون ❖ شد آن دیدهٔ تیره خورشیدگون!',
      duration: 3.6,
    },
  ],
};

export const ENEMY_BARKS: Record<EnemyArchetype, Array<{ text: string; persianText: string }>> = {
  prowler: [
    { text: 'Flesh of Iran!', persianText: 'گوشتِ ایرانی!' },
    { text: 'Tear his Babr-e Bayan!', persianText: 'ببرِ بیانش بدرید!' },
    { text: 'Blood for the reeds!', persianText: 'خون برای نیزار!' },
  ],
  archer: [
    { text: 'Drink venom!', persianText: 'زهر بنوش!' },
    { text: 'Ahriman guides my shaft!', persianText: 'تیرِ اهریمنی!' },
    { text: 'Stay back, mortal!', persianText: 'دور شو ای خاکی!' },
  ],
  lancer: [
    { text: 'Trample the hero!', persianText: 'تهمتن را بکوبید!' },
    { text: 'For Mazandaran!', persianText: 'برای مازندران!' },
    { text: 'Impale him!', persianText: 'بر نیزه کشیدش!' },
  ],
  shield_guard: [
    { text: 'Break against bronze!', persianText: 'بر مفرغ درهم شکن!' },
    { text: 'None shall pass!', persianText: 'کسی نگذرد!' },
    { text: 'The Divs endure!', persianText: 'دیوان پایدارند!' },
  ],
};

export const ROSTAM_BARKS = {
  mythic: [
    { text: 'By Yazdan’s might!', persianText: 'به نیروی یزدان!' },
    { text: 'Taste the Seven Trials!', persianText: 'هفت‌خوان را بنگر!' },
    { text: 'I am Rostam of Zabul!', persianText: 'منم رستمِ زابل!' },
  ],
  kill: [
    { text: 'Back to Ahriman’s pit!', persianText: 'به دوزخ اهریمن رو!' },
    { text: 'Ashes to ashes.', persianText: 'خاکستر شو!' },
    { text: 'For Iran and Shah Kawus!', persianText: 'برای ایران و کاووس شاه!' },
  ],
  flask: [
    { text: 'Strength returns to my veins.', persianText: 'نیرو به تن بازگشت!' },
    { text: 'Yazdan preserve my breath.', persianText: 'یزدان مرا نیرو بخش!' },
  ],
  hurt: [
    { text: 'A scratch of shadow!', persianText: 'زخمی ناچیز است!' },
    { text: 'You dare bleed Tahmtan?!', persianText: 'خونِ تهمتن ریختی؟!' },
  ],
};

export const KHAN1_DAWN_DIALOGUES: DialogueEntry[] = [
  {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'Rakhsh! Why did you fight alone instead of waking me? Had the lion slain you, how would I carry heavy mace, helm, and Kamand on foot to Mazandaran?!',
    persianText: 'چرا مرا با خروش بیدار نکردی ای رخش؟ اگر کشته می‌شدی، این گرز و کمند را پیاده تا مازندران چگونه می‌کشیدم!',
    duration: 3.6,
  },
  {
    speaker: 'Narrator',
    persianSpeaker: 'فردوسی',
    isRostam: false,
    text: 'As the dawn sun rose, Rostam wiped dust and blood from Rakhsh’s coat, laid on the saddle, and gave praise to Yazdan.',
    persianText: 'با دمیدن خورشید تنِ رخش را پاک کرد، زین برنهاد و پاک یزدان را یاد کرد.',
    duration: 3.2,
  },
];

export const KHAN1_COMBAT_BARKS = {
  hoofBreak: {
    text: 'Two hooves shatter his crown!',
    persianText: 'دو سم بر سرِ شیر!',
  },
  backBite: {
    text: 'Keen teeth rend his back!',
    persianText: 'دندانِ تیز بر پشتِ شیر!',
  },
  bedWarn: {
    text: 'The lion nears sleeping Rostam!',
    persianText: 'شیر به بستر رستم نزدیک شد!',
  },
};

export const KHAN2_DIALOGUES = {
  march: {
    speaker: 'Narrator',
    persianSpeaker: 'فردوسی',
    isRostam: false,
    text: 'Thirst and scorching sun drained the strength of steed and rider alike; leaning on his Zupin javelin, Rostam staggered across the blistering sand.',
    persianText: 'ز گرما و تشنگی پایِ اسپ و سوار از کار بیفتاد؛ رستم ژوپین به دست، تلوتلوخوران همی‌رفت...',
    duration: 3.5,
  },
  collapse: {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'O just Judge! If You are pleased with my labor and suffering, deliver Kay Kawus and the Iranians from the demon’s chains!',
    persianText: 'کای داورِ دادگر! اگر زین رنجِ من خشنودی، کاووس و ایرانیان را از چنگِ دیو رهایی بخش!',
    duration: 3.2,
  },
  ramAppear: {
    speaker: 'Narrator',
    persianSpeaker: 'فردوسی',
    isRostam: false,
    text: 'A radiant wild Ram passed before him! Rising with blade in hand, follow the Ram’s glowing turquoise tracks across the rocky mirage to find the spring!',
    persianText: 'میشی نیکوسرین پدیدار گشت! شمشیر به دست برخیز و ردپای فیروزه‌ای میش را در سراب دنبال کن [K].',
    duration: 3.6,
  },
  oasisReached: {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'Green be your plains forever, blessed Ram—may leopard and hunter’s arrow never trouble you! Wash Rakhsh in this radiant spring [J / K].',
    persianText: 'دشتت سبز باد ای میشِ خجسته! در کنارِ چشمهٔ روشن تنِ رخش را پاک بشوی [J / K].',
    duration: 3.5,
  },
  washedRakhsh: {
    speaker: 'Narrator',
    persianSpeaker: 'فردوسی',
    isRostam: false,
    text: 'Washed in Yazdan’s spring, Rakhsh shone like the morning sun! Draw bow and arrow [J / K] to hunt a wild onager across the green meadow.',
    persianText: 'تنِ رخش چون خورشید تابناک شد! با تیر و کمان [J / K] گورخری در مرغزارِ چشمه شکار کن.',
    duration: 3.5,
  },
  oath: {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'Hearken well before I sleep, Rakhsh: battle no demon or lion alone—if any foe comes in the night, run straight to me!',
    persianText: 'اگر دشمن آید سوی من بپوی ❖ تو با دیو و شیران مشو جنگجوی!',
    duration: 3.2,
  },
} satisfies Record<string, DialogueEntry>;

export const PROLOGUE_DIALOGUES = {
  intro: {
    speaker: 'Zal-e Zar',
    persianSpeaker: 'زالِ زر',
    isRostam: false,
    text: 'Shah Kawus lies blinded and chained in Mazandaran! Ride north, son of Zabul — even a two-day march must bend to one stride of Rakhsh.',
    persianText: 'کاووس‌شاه در بندِ دیوِ سپید نابینا گشت! زین بر رخشت نه و راهی مازندران شو!',
    duration: 3.4,
  },
  zalBlessing: {
    speaker: 'Zal-e Zar',
    persianSpeaker: 'زالِ زر',
    isRostam: false,
    text: 'I surrender you to the Maker of all the world — who knows if these eyes shall ever look upon you again?',
    persianText: 'سپردم تو را به داورِ دادگر ❖ که دانست کش باز بینند بیش؟',
    duration: 3.4,
  },
  rudabehFarewell: {
    speaker: 'Rudabeh',
    persianSpeaker: 'رودابه',
    isRostam: false,
    text: 'You leave me weeping in longing and grief? Upon whom do you bestow my aching heart?',
    persianText: 'مرا در غمِ خویش گذاری همی؟ ❖ دل و جانِ من به که می‌سپاری همی؟',
    duration: 3.2,
  },
  rostamReply: {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'Such is the decree apportioned me by Time — hold my life and spirit in your safekeeping.',
    persianText: 'چنین آمدم بخششِ روزگار ❖ تو جان و تنِ من به زنهار دار',
    duration: 3.4,
  },
  mountRakhsh: {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'Swift as lightning, Rakhsh! Press east across the plains — cast the Kamand [J] or [K] to snare a steppe onager for our dusk camp.',
    persianText: 'بتاز ای رخشِ هوشمند! دو روز را در یک روز درنورد و گورخری را به کمند [J / K] درآور!',
    duration: 3.6,
  },
  onagerSnared: {
    speaker: 'Rostam',
    persianSpeaker: 'رستمِ دستان',
    isRostam: true,
    text: 'Fast in the Keyani Kamand! Ride on to the evening reedbeds to kindle a fire and rest.',
    persianText: 'به کمندِ کیانی گرفتار شد! سوی نیزارِ شامگاه بتاز تا آتش افروزیم.',
    duration: 3.2,
  },
  campArrived: {
    speaker: 'Narrator',
    persianSpeaker: 'فردوسی',
    isRostam: false,
    text: 'Rakhsh grazes unbridled beneath the stars. Strike arrowhead and flint [J / K] over the dry brushpile to kindle the fire.',
    persianText: 'رخش بی‌لگام در نیزار چرا می‌کند؛ با پیکانِ تیر [J / K] بر خاشاک خشکی جرقه بزن.',
    duration: 3.6,
  },
  campSleep: {
    speaker: 'Narrator',
    persianSpeaker: 'فردوسی',
    isRostam: false,
    text: 'He roasted the steppe game beside Rakhsh, spread a bed of reeds, and amidst peril laid down without fear.',
    persianText: 'چو بریان بخورد و بیارمید رخت ❖ درِ بیم را جایِ ایمن شناخت...',
    duration: 2.6,
  },
} satisfies Record<string, DialogueEntry>;
