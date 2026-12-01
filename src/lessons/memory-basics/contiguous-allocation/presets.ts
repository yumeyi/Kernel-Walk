import type { Localized } from '@/i18n/locales';
import type { MemInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: MemInput;
}

const alloc = (id: string, size: number) => ({ kind: 'alloc' as const, id, size });
const free = (id: string) => ({ kind: 'free' as const, id });

export const PRESETS: Preset[] = [
  {
    id: 'five-holes',
    label: {
      en: 'Holes of 200, 600, 350, 250, 700 KB and requests 349, 515, 155, 429',
      'zh-TW': '200、600、350、250、700 KB 的空洞，請求 349、515、155、429',
    },
    input: {
      policy: 'first',
      granularity: 1,
      layout: [
        { size: 200, owner: null },
        { size: 50, owner: 'X1' },
        { size: 600, owner: null },
        { size: 50, owner: 'X2' },
        { size: 350, owner: null },
        { size: 50, owner: 'X3' },
        { size: 250, owner: null },
        { size: 50, owner: 'X4' },
        { size: 700, owner: null },
      ],
      actions: [alloc('P1', 349), alloc('P2', 515), alloc('P3', 155), alloc('P4', 429)],
    },
  },
  {
    id: 'fragmentation',
    label: {
      en: 'External fragmentation: 50 KB free in total, but a 40 KB request fails',
      'zh-TW': '外部碎片：總共有 50 KB 空閒，40 KB 的請求卻失敗',
    },
    input: {
      policy: 'first',
      granularity: 1,
      layout: [{ size: 100, owner: null }],
      actions: [
        alloc('P1', 25),
        alloc('P2', 25),
        alloc('P3', 25),
        alloc('P4', 25),
        free('P1'),
        free('P3'),
        alloc('P5', 40),
      ],
    },
  },
  {
    id: 'internal',
    label: {
      en: 'Internal fragmentation: requests rounded up to 16 KB units',
      'zh-TW': '內部碎片：請求被向上取整到 16 KB 為單位',
    },
    input: {
      policy: 'first',
      granularity: 16,
      layout: [{ size: 128, owner: null }],
      actions: [alloc('P1', 10), alloc('P2', 17), alloc('P3', 33), alloc('P4', 5)],
    },
  },
  {
    id: 'blank',
    label: {
      en: 'Empty 256 KB memory (do it yourself)',
      'zh-TW': '空的 256 KB 記憶體（自己操作）',
    },
    input: { policy: 'first', granularity: 1, layout: [{ size: 256, owner: null }], actions: [] },
  },
];
