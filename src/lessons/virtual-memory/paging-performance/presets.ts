import type { Localized } from '@/i18n/locales';
import type { EatInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: EatInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'hdd',
    label: {
      en: 'Hard disk: 100 ns, 5 ms, 1 in 2,000',
      'zh-TW': '硬碟：100 ns、5 ms、每 2,000 次 1 次',
    },
    input: { maNs: 100, pftNs: 5_000_000, oneIn: 2000, maxSlowdownPct: 10 },
  },
  {
    id: 'hdd-rare',
    label: { en: 'Hard disk, faults 400× rarer', 'zh-TW': '硬碟，page fault 少 400 倍' },
    input: { maNs: 100, pftNs: 5_000_000, oneIn: 800_000, maxSlowdownPct: 10 },
  },
  {
    id: 'ssd',
    label: { en: 'SSD (assumed 50 µs per fault)', 'zh-TW': 'SSD（假設每次 50 µs）' },
    input: { maNs: 100, pftNs: 50_000, oneIn: 1000, maxSlowdownPct: 10 },
  },
];

export const RANGES = {
  maNs: [10, 1000],
  pftUs: [1, 20_000],
  oneIn: [10, 100_000_000],
  target: [1, 100],
} as const;
