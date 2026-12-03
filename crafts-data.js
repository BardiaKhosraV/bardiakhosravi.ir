// Shared crafts list for bardiakhosravi.ir (used by both / and /crafts/).
// To add a new craft, add one object to this array.
window.SITE_CRAFTS = [
  {
    id: 'persian-couplets',
    number: '01',
    badge: '01 / LITERATURE',
    category: 'Persian Literature',
    categoryKey: 'literature',
    format: 'Editorial Guide · Persian',
    cta: 'Read essay',
    title: 'Fifty Timeless Persian Couplets',
    subtitle: 'From everyday proverbs to famous misreadings',
    description:
      'A curated editorial guide to 50 widely quoted Persian couplets by Saadi, Saeb, Hafez, Rumi, and Ferdowsi — featuring proverb-share data and commonly misread verses.',
    url: '/articles/persian-couplets/',
    tags: ['Persian Poetry', 'Proverbs', 'Literary Analysis']
  },
  {
    id: 'shahnameh',
    number: '02',
    badge: '02 / CLASSICS',
    category: 'Classical Texts',
    categoryKey: 'classics',
    format: 'Illustrated Edition · Persian',
    cta: 'Explore edition',
    title: 'Shahnameh of Ferdowsi',
    subtitle: 'Story-by-story illustrated & full-text web edition',
    description:
      'An interactive edition of Hakim Abolqasem Ferdowsi’s Shahnameh with Safavid miniature artwork, guided story mode, full-text reader, and reading progress tracking.',
    url: '/shahnameh/',
    tags: ['Ferdowsi', 'Shahnameh', 'Epic Poetry']
  },
  {
    id: 'haft-khan',
    number: '03',
    badge: '03 / GAME',
    category: 'Interactive Games',
    categoryKey: 'games',
    format: 'Pixel-Art Platformer · FA / EN',
    cta: 'Play game',
    title: 'Haft Khan of Rostam',
    subtitle: 'The Seven Trials of Mazandaran — playable Shahnameh epic',
    description:
      'A 2D pixel-art action platformer chronicling Rostam and Rakhsh across all seven mythological labors, complete with original Persian OST, relics, and mobile landscape controls.',
    url: '/haft-khan/',
    tags: ['Shahnameh', 'Pixel Art', 'Platformer']
  }
];
window.SITE_ARTICLES = window.SITE_CRAFTS;
