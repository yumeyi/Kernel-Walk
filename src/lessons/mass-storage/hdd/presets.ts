import type { Localized } from '@/i18n/locales';
import type { HddInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: HddInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'random-4k',
    label: { en: '7200 RPM disk, random 4 KB read', 'zh-TW': '7200 RPM 硬碟，隨機讀 4 KB' },
    input: { rpm: 7200, seekMs: 9, mbps: 150, sizeKb: 4, overheadMs: 0.1, pattern: 'random' },
  },
  {
    id: 'sequential',
    label: { en: 'Same disk, sequential 1 MB reads', 'zh-TW': '同一顆硬碟，循序讀 1 MB' },
    input: {
      rpm: 7200,
      seekMs: 9,
      mbps: 150,
      sizeKb: 1024,
      overheadMs: 0.1,
      pattern: 'sequential',
    },
  },
  {
    id: 'fast-15k',
    label: {
      en: '15,000 RPM server disk, random 4 KB',
      'zh-TW': '15,000 RPM 伺服器硬碟，隨機 4 KB',
    },
    input: { rpm: 15000, seekMs: 3.5, mbps: 200, sizeKb: 4, overheadMs: 0.1, pattern: 'random' },
  },
];
