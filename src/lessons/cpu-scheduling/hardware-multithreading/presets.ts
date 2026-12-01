import type { Localized } from '@/i18n/locales';
import type { HmtInput } from './engine';

export interface HmtPreset {
  id: string;
  label: Localized;
  input: HmtInput;
}

export const PRESETS: HmtPreset[] = [
  {
    id: 'memory-bound',
    label: {
      en: 'Memory-bound pair (coarse hides stalls)',
      'zh-TW': '記憶體密集雙執行緒（粗粒度隱藏停頓）',
    },
    input: {
      mode: 'coarse',
      ops0: ['C', 'M', 'C', 'M', 'C'],
      ops1: ['C', 'M', 'C', 'M', 'C'],
      stallLen: 4,
      switchCost: 1,
    },
  },
  {
    id: 'coarse-flush',
    label: {
      en: 'Short stalls + heavy flush overhead (switch = 2)',
      'zh-TW': '短停頓遇上高沖刷成本（switch = 2）',
    },
    input: {
      mode: 'coarse',
      ops0: ['M', 'C', 'M', 'C'],
      ops1: ['M', 'C', 'M', 'C'],
      stallLen: 2,
      switchCost: 2,
    },
  },
  {
    id: 'compute-heavy',
    label: {
      en: 'Compute-heavy pair (SMT dual issue)',
      'zh-TW': '運算密集配對（SMT 雙指令並行發射）',
    },
    input: {
      mode: 'smt',
      ops0: ['C', 'C', 'C', 'M', 'C', 'C'],
      ops1: ['C', 'C', 'C', 'M', 'C', 'C'],
      stallLen: 4,
      switchCost: 1,
    },
  },
  {
    id: 'asymmetric',
    label: {
      en: 'Asymmetric: memory-bound H0 + compute H1 (SMT)',
      'zh-TW': '互補搭配：記憶體型 H0 + 運算型 H1（SMT）',
    },
    input: {
      mode: 'smt',
      ops0: ['M', 'C', 'M', 'C', 'M'],
      ops1: ['C', 'C', 'C', 'C', 'C'],
      stallLen: 4,
      switchCost: 1,
    },
  },
];
