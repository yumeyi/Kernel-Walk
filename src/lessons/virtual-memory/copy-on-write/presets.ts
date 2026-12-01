import type { Localized } from '@/i18n/locales';
import { parseOps, type CowInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: CowInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic',
    label: {
      en: 'fork, then both processes write page 2',
      'zh-TW': 'fork 之後，兩個行程都寫入 page 2',
    },
    input: { ops: parseOps('fork, B:W:2, A:W:2, A:R:3, B:R:3') },
  },
  {
    id: 'fork-exit',
    label: {
      en: 'fork followed by an immediate exit: nothing is ever copied',
      'zh-TW': 'fork 後立刻結束：完全不必複製',
    },
    input: { ops: parseOps('fork, exit B') },
  },
  {
    id: 'zero-fill',
    label: {
      en: 'Zero-fill-on-demand heap, then fork and write',
      'zh-TW': '需求填零的 heap，再 fork 並寫入',
    },
    input: { ops: parseOps('A:R:4, A:W:5, fork, A:W:4, B:R:4, B:W:5') },
  },
  {
    id: 'segv',
    label: {
      en: 'A write to a code page is an error, not a copy',
      'zh-TW': '寫入程式碼 page 是錯誤，不是複製',
    },
    input: { ops: parseOps('fork, A:W:0, B:W:1') },
  },
];
