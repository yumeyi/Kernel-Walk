import type { Localized } from '@/i18n/locales';
import type { AllocInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: AllocInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'two-sizes',
    label: {
      en: '50 frames, 8-page and 115-page processes',
      'zh-TW': '50 個 frame，8 頁與 115 頁的行程',
    },
    input: {
      frames: 50,
      method: 'proportional',
      minFrames: 2,
      procs: [
        { pages: 8, priority: 1 },
        { pages: 115, priority: 1 },
      ],
    },
  },
  {
    id: 'equal-five',
    label: { en: '74 frames, five equal processes', 'zh-TW': '74 個 frame，五個大小相同的行程' },
    input: {
      frames: 74,
      method: 'equal',
      minFrames: 2,
      procs: Array.from({ length: 5 }, () => ({ pages: 100, priority: 1 })),
    },
  },
  {
    id: 'overcommitted',
    label: {
      en: 'Too many processes: minimum frames do not fit',
      'zh-TW': '行程太多：連最少 frame 都不夠分',
    },
    input: {
      frames: 24,
      method: 'equal',
      minFrames: 6,
      procs: Array.from({ length: 6 }, () => ({ pages: 40, priority: 1 })),
    },
  },
];
