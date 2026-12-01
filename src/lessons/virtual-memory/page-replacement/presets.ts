import type { Localized } from '@/i18n/locales';
import { parseRefs, type PageInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: PageInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'mixed',
    label: {
      en: 'Mixed string 6 3 6 1 2 1 6 4 … with 3 frames (LRU)',
      'zh-TW': '混合字串 6 3 6 1 2 1 6 4 …，3 個 frame（LRU）',
    },
    input: {
      algorithm: 'lru',
      frames: 3,
      refs: parseRefs('6 3 6 1 2 1 6 4 1 5 6 5 6 4 6 3 2 6 3 4'),
    },
  },
  {
    id: 'belady',
    label: {
      en: 'Belady string 1 2 3 4 1 2 5 … (FIFO: 9 faults, but 10 with 4 frames)',
      'zh-TW': 'Belady 字串 1 2 3 4 1 2 5 …（FIFO：3 個 frame 9 次，4 個 frame 反而 10 次）',
    },
    input: {
      algorithm: 'fifo',
      frames: 3,
      refs: parseRefs('1 2 3 4 1 2 5 1 2 3 4 5'),
    },
  },
  {
    id: 'loop',
    label: {
      en: 'Loop over 4 pages with 3 frames: LRU faults on every reference',
      'zh-TW': '迴圈走訪 4 個 page、只有 3 個 frame：LRU 每次參照都出錯',
    },
    input: {
      algorithm: 'lru',
      frames: 3,
      refs: parseRefs('1 2 3 4 1 2 3 4 1 2 3 4'),
    },
  },
  {
    id: 'dirty',
    label: {
      en: 'Reads and writes (w): enhanced second chance avoids write-backs',
      'zh-TW': '讀寫混合（w 表示寫入）：增強型第二次機會可避免寫回',
    },
    input: {
      algorithm: 'esc',
      frames: 3,
      refs: parseRefs('0w 1 2 0 3w 0 4 2 3 0w 3 2'),
    },
  },
];
