import type { Localized } from '@/i18n/locales';
import { parseRefs, type TlbInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: TlbInput;
}

const base = { entries: 4, policy: 'lru' as const, mode: 'flush' as const, tlbNs: 10, memNs: 80 };

export const PRESETS: Preset[] = [
  {
    id: 'locality',
    label: {
      en: 'A loop over 4 pages with a 4-entry TLB: locality pays off',
      'zh-TW': '4 個 page 的迴圈、4 個項目的 TLB：區域性帶來好處',
    },
    input: { ...base, refs: parseRefs('1 2 3 4 1 2 3 4 1 2 3 4 1 2 3 4') },
  },
  {
    id: 'scan',
    label: {
      en: 'A loop over 5 pages with the same TLB: every reference misses',
      'zh-TW': '5 個 page 的迴圈、同樣的 TLB：每次都未命中',
    },
    input: { ...base, refs: parseRefs('1 2 3 4 5 1 2 3 4 5 1 2 3 4 5') },
  },
  {
    id: 'switch',
    label: {
      en: 'Two processes alternate: a TLB flush per switch destroys the hits',
      'zh-TW': '兩個行程交替執行：每次切換都清空 TLB，命中全沒了',
    },
    input: { ...base, entries: 6, refs: parseRefs('A1 A2 A3 B1 B2 B3 A1 A2 A3 B1 B2 B3') },
  },
  {
    id: 'asid',
    label: {
      en: 'The same alternation with ASIDs: both working sets stay cached',
      'zh-TW': '同樣的交替，但使用 ASID：兩個工作集都留在快取中',
    },
    input: {
      ...base,
      mode: 'asid',
      entries: 6,
      refs: parseRefs('A1 A2 A3 B1 B2 B3 A1 A2 A3 B1 B2 B3'),
    },
  },
];
