import type { Localized } from '@/i18n/locales';

export const PRESETS: { id: string; label: Localized; n: number; k: number }[] = [
  { id: 'small', label: { en: '64 entries, f48', 'zh-TW': '64 個項目，f48' }, n: 64, k: 48 },
  {
    id: 'big',
    label: { en: '256 entries, the last one', 'zh-TW': '256 個項目，最後一個' },
    n: 256,
    k: 256,
  },
  {
    id: 'miss',
    label: { en: '256 entries, name not present', 'zh-TW': '256 個項目，名稱不存在' },
    n: 256,
    k: 0,
  },
];
