import type { Localized } from '@/i18n/locales';
import { parseRefs, type BufferInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: BufferInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'writes',
    label: {
      en: 'Write-heavy loop: the pool hides the write-backs',
      'zh-TW': '大量寫入的迴圈：池把寫回藏起來',
    },
    input: {
      mode: 'pool',
      frames: 4,
      pool: 1,
      prefetch: 0,
      refs: parseRefs('0w 1w 2w 3w 4w 5w 6w 7w 0w 1w 2w 3w'),
    },
  },
  {
    id: 'rescue',
    label: {
      en: 'Soft faults: the daemon frees pages early, a reference takes them back',
      'zh-TW': 'Soft page fault：常駐程式提早釋放 page，一次參照就拿回來',
    },
    input: {
      mode: 'pool',
      frames: 5,
      pool: 1,
      prefetch: 0,
      refs: parseRefs('0 1 2 3 4 0 1 2 3 4 0 1 2 3 4'),
    },
  },
  {
    id: 'sequential',
    label: {
      en: 'Sequential scan: prepaging pays off',
      'zh-TW': '循序掃描：prepaging 有回報',
    },
    input: {
      mode: 'pool',
      frames: 6,
      pool: 3,
      prefetch: 3,
      refs: parseRefs('10 11 12 13 14 15 16 17 18 19 20 21'),
    },
  },
  {
    id: 'random',
    label: {
      en: 'Random access: prepaging is wasted',
      'zh-TW': '隨機存取：prepaging 白費工夫',
    },
    input: {
      mode: 'pool',
      frames: 6,
      pool: 3,
      prefetch: 3,
      refs: parseRefs('40 7 83 21 60 3 95 14 52 29 71 8'),
    },
  },
];
