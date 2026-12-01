import type { Localized } from '@/i18n/locales';
import type { Action, Mode } from './engine';

const p: Action = { kind: 'produce' };
const c: Action = { kind: 'consume' };

export const PRESETS: {
  id: string;
  label: Localized;
  mode: Mode;
  size: number;
  actions: Action[];
}[] = [
  {
    id: 'fill',
    label: {
      en: 'Fill the buffer: it is full with B − 1 items',
      'zh-TW': '把緩衝區填滿：只放了 B − 1 個項目就滿了',
    },
    mode: 'inout',
    size: 5,
    actions: [p, p, p, p, p],
  },
  {
    id: 'wrap',
    label: { en: 'Wrap around the end of the array', 'zh-TW': '繞過陣列的尾端' },
    mode: 'inout',
    size: 5,
    actions: [p, p, p, c, c, p, p, p, c],
  },
  {
    id: 'count',
    label: {
      en: 'With a counter all B slots are usable',
      'zh-TW': '有計數器時全部 B 個位置都能用',
    },
    mode: 'count',
    size: 5,
    actions: [p, p, p, p, p, p, c],
  },
  {
    id: 'empty',
    label: { en: 'Blank slate (manual)', 'zh-TW': '空白（手動操作）' },
    mode: 'inout',
    size: 5,
    actions: [],
  },
];
