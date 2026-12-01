import type { Localized } from '@/i18n/locales';

export const PRESETS: { id: string; label: Localized; n: number; b: number; k: number }[] = [
  {
    id: 'classic',
    label: { en: '100 records, record 75', 'zh-TW': '100 筆記錄，第 75 筆' },
    n: 100,
    b: 4,
    k: 75,
  },
  {
    id: 'first',
    label: {
      en: 'The first record (best case for sequential)',
      'zh-TW': '第一筆（循序存取的最佳情況）',
    },
    n: 100,
    b: 4,
    k: 1,
  },
  {
    id: 'big',
    label: {
      en: '512 records, one per block, last record',
      'zh-TW': '512 筆記錄、每區塊一筆，最後一筆',
    },
    n: 512,
    b: 1,
    k: 512,
  },
];
