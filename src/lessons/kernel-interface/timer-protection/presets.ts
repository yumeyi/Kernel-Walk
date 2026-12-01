import type { Localized } from '@/i18n/locales';
import type { Mode } from './engine';

export const PRESETS: { id: Mode; label: Localized }[] = [
  { id: 'none', label: { en: 'No timer', 'zh-TW': '沒有計時器' } },
  { id: 'timer', label: { en: 'With a timer', 'zh-TW': '有計時器' } },
  {
    id: 'hack',
    label: { en: 'Program tries to disable the timer', 'zh-TW': '程式試圖關掉計時器' },
  },
];
