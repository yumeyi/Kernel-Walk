import type { Localized } from '@/i18n/locales';

/** '#' = used, '.' = free; 64 characters per disk. */
const parse = (rows: string[]) =>
  rows
    .join('')
    .split('')
    .map((c) => c === '#');

export const PRESETS: { id: string; label: Localized; used: boolean[]; n: number }[] = [
  {
    id: 'fragmented',
    label: { en: 'Fragmented disk, allocate 10', 'zh-TW': '碎裂的磁碟，配置 10 個' },
    used: parse([
      '##..##..',
      '##.###..',
      '..##..##',
      '.#.#.#..',
      '##......',
      '#...#...',
      '..##..#.',
      '#.#..#..',
    ]),
    n: 10,
  },
  {
    id: 'mostly-free',
    label: { en: 'Mostly free disk, allocate 12', 'zh-TW': '幾乎全空的磁碟，配置 12 個' },
    used: parse([
      '########',
      '##......',
      '........',
      '........',
      '........',
      '........',
      '........',
      '.......#',
    ]),
    n: 12,
  },
  {
    id: 'nearly-full',
    label: { en: 'Nearly full: not enough space for 8', 'zh-TW': '幾乎全滿：空間不夠配置 8 個' },
    used: parse([
      '########',
      '########',
      '########',
      '######.#',
      '########',
      '#.######',
      '########',
      '####.##.',
    ]),
    n: 8,
  },
];
