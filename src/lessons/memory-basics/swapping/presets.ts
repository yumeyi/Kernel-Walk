import type { Localized } from '@/i18n/locales';
import { parseOps, type SwapInput } from './engine';

export type Preset = { id: string; label: Localized; input: Omit<SwapInput, 'mode'> };

export const PRESETS: Preset[] = [
  {
    id: 'round-robin',
    label: {
      en: 'Three big processes take turns in 100 MB',
      'zh-TW': '三個大行程在 100 MB 的記憶體中輪流執行',
    },
    input: { ram: 100, rate: 25, sizes: [60, 50, 40], ops: parseOps('A, B, C, A, B, C') },
  },
  {
    id: 'fits',
    label: { en: 'Everything fits: no swapping', 'zh-TW': '全部放得下：不需要交換' },
    input: { ram: 200, rate: 25, sizes: [60, 50, 40], ops: parseOps('A, B, C, A, B, C') },
  },
  {
    id: 'too-big',
    label: {
      en: 'One process larger than memory',
      'zh-TW': '有一個行程比記憶體還大',
    },
    input: { ram: 100, rate: 25, sizes: [150, 30], ops: parseOps('B, A, B, A') },
  },
];
