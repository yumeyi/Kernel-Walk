import type { Localized } from '@/i18n/locales';
import { parseAccesses, type SegInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: SegInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic',
    label: {
      en: 'Five segments: (2, 75) → 5275, (3, 1040) → 4640, (0, 815) traps',
      'zh-TW': '五個 segment：(2, 75) → 5275、(3, 1040) → 4640、(0, 815) 陷入',
    },
    input: {
      A: [
        { base: 2400, limit: 700 },
        { base: 500, limit: 300 },
        { base: 5200, limit: 900 },
        { base: 3600, limit: 1200 },
        { base: 6600, limit: 800 },
      ],
      B: [],
      accesses: parseAccesses('A:2:75, A:3:1040, A:0:815, A:4:799, A:5:0'),
    },
  },
  {
    id: 'shared',
    label: {
      en: 'Shared code segment: A and B map the same physical segment',
      'zh-TW': '共享程式碼 segment：A 與 B 映射到同一個實體 segment',
    },
    input: {
      A: [
        { base: 1000, limit: 600 },
        { base: 2000, limit: 300 },
      ],
      B: [
        { base: 1000, limit: 600 },
        { base: 3000, limit: 500 },
      ],
      accesses: parseAccesses('A:0:100, B:0:100, A:1:50, B:1:50, B:1:499'),
    },
  },
  {
    id: 'boundary',
    label: {
      en: 'Boundary: the last legal offset is limit − 1',
      'zh-TW': '邊界：最後一個合法位移是界限 − 1',
    },
    input: {
      A: [{ base: 100, limit: 16 }],
      B: [],
      accesses: parseAccesses('A:0:0, A:0:15, A:0:16'),
    },
  },
];
