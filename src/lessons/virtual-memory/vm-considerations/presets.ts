import type { Localized } from '@/i18n/locales';
import type { ArrayInput } from './array';
import type { PinInput } from './pin';

export type Mode = 'array' | 'pin';

export interface ArrayPreset {
  id: string;
  mode: 'array';
  label: Localized;
  input: ArrayInput;
}
export interface PinPreset {
  id: string;
  mode: 'pin';
  label: Localized;
  input: PinInput;
}

export const ARRAY_PRESETS: ArrayPreset[] = [
  {
    id: 'row',
    mode: 'array',
    label: { en: 'Row order, 2 frames', 'zh-TW': '逐列走訪，2 個 frame' },
    input: { rows: 16, cols: 16, pageBytes: 64, frames: 2, order: 'row' },
  },
  {
    id: 'col',
    mode: 'array',
    label: { en: 'Column order, 2 frames', 'zh-TW': '逐欄走訪，2 個 frame' },
    input: { rows: 16, cols: 16, pageBytes: 64, frames: 2, order: 'col' },
  },
  {
    id: 'col-fit',
    mode: 'array',
    label: {
      en: 'Column order, but every page fits in memory',
      'zh-TW': '逐欄走訪，但所有 page 都放得進記憶體',
    },
    input: { rows: 16, cols: 16, pageBytes: 128, frames: 8, order: 'col' },
  },
];

export const PIN_PRESETS: PinPreset[] = [
  {
    id: 'no-pin',
    mode: 'pin',
    label: {
      en: 'No pin bit: the buffer frame is evicted',
      'zh-TW': '沒有釘住位元：緩衝區 frame 被逐出',
    },
    input: { locked: false },
  },
  {
    id: 'pinned',
    mode: 'pin',
    label: {
      en: 'Pin bit set: the buffer frame is skipped',
      'zh-TW': '設定釘住位元：緩衝區 frame 被跳過',
    },
    input: { locked: true },
  },
];

/** All presets of both topics (the registry checks this export). */
export const PRESETS = [...ARRAY_PRESETS, ...PIN_PRESETS];
