import type { Localized } from '@/i18n/locales';
import { parseAccesses, type Machine } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  machine: Machine;
}

export const PRESETS: Preset[] = [
  {
    id: 'collisions',
    label: {
      en: 'Collisions: pages 4, 8, 12 share a bucket',
      'zh-TW': '碰撞：page 4、8、12 同一個桶',
    },
    machine: {
      buckets: 4,
      frames: [
        { pid: 1, vpn: 4 },
        { pid: 2, vpn: 4 },
        { pid: 1, vpn: 8 },
        { pid: 1, vpn: 12 },
        { pid: 2, vpn: 9 },
        null,
      ],
      accesses: parseAccesses('1:12, 2:4, 2:9, 1:9'),
    },
  },
  {
    id: 'sparse',
    label: {
      en: 'Sparse 20-bit page numbers (a table indexed by page would have a million entries)',
      'zh-TW': '稀疏的 20 位元 page number（以 page number 為索引的表會有一百萬項）',
    },
    machine: {
      buckets: 4,
      frames: [
        { pid: 1, vpn: 0x00400 },
        { pid: 1, vpn: 0x00401 },
        { pid: 1, vpn: 0xfffff },
        { pid: 2, vpn: 0x00400 },
        { pid: 3, vpn: 0x7ff00 },
      ],
      accesses: parseAccesses('1:0xFFFFF, 3:0x7FF00, 2:0x401, 2:0x400'),
    },
  },
  {
    id: 'one-bucket',
    label: {
      en: 'One bucket: the hash degenerates into a linear search',
      'zh-TW': '只有一個桶：雜湊退化成線性搜尋',
    },
    machine: {
      buckets: 1,
      frames: [
        { pid: 1, vpn: 3 },
        { pid: 1, vpn: 7 },
        { pid: 2, vpn: 3 },
        { pid: 2, vpn: 5 },
        { pid: 1, vpn: 1 },
      ],
      accesses: parseAccesses('1:1, 2:3, 2:6'),
    },
  },
];
