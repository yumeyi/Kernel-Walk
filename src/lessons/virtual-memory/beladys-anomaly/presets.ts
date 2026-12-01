import type { Localized } from '@/i18n/locales';
import { parsePages } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  pages: number[];
}

export const PRESETS: Preset[] = [
  {
    id: 'belady',
    label: {
      en: 'Belady’s string (FIFO: 9, then 10)',
      'zh-TW': 'Belady 字串（FIFO：9 次，再 10 次）',
    },
    pages: parsePages('1 2 3 4 1 2 5 1 2 3 4 5'),
  },
  {
    id: 'mixed',
    label: {
      en: 'Mixed string (no anomaly)',
      'zh-TW': '混合字串（沒有異常）',
    },
    pages: parsePages('6 3 6 1 2 1 6 4 1 5 6 5 6 4 6 3 2 6 3 4'),
  },
  {
    id: 'cyclic',
    label: {
      en: 'Cyclic string (a cliff, no anomaly)',
      'zh-TW': '循環字串（驟降，沒有異常）',
    },
    pages: parsePages('1 2 3 4 1 2 3 4 1 2 3 4'),
  },
];
