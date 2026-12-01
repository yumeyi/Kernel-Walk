import type { Localized } from '@/i18n/locales';
import type { QuantumInput } from './engine';

export interface QuantumPreset {
  id: string;
  label: Localized;
  input: QuantumInput;
}

export const PRESETS: QuantumPreset[] = [
  {
    id: 'textbook-nonmono',
    label: {
      en: 'Non-monotonic turnaround (5, 2, 8, 3)',
      'zh-TW': '非單調的周轉時間（5, 2, 8, 3）',
    },
    input: { bursts: [5, 2, 8, 3], quantum: 4, contextSwitch: 0 },
  },
  {
    id: 'convoy',
    label: {
      en: 'Breaking the convoy effect (24, 3, 3)',
      'zh-TW': '打破護航效應（24, 3, 3）',
    },
    input: { bursts: [24, 3, 3], quantum: 4, contextSwitch: 0 },
  },
  {
    id: 'cs-overhead',
    label: {
      en: 'Tiny quantum + switch overhead (q=1, cs=1)',
      'zh-TW': '過小配額遇上切換成本（q=1, cs=1）',
    },
    input: { bursts: [10, 10, 10], quantum: 1, contextSwitch: 1 },
  },
  {
    id: 'eighty-percent',
    label: {
      en: '80% rule: 4 of 5 bursts finish in 1 quantum',
      'zh-TW': '80% 經驗法則：5 個中有 4 個在 1 個配額內完成',
    },
    input: { bursts: [2, 3, 4, 5, 20], quantum: 5, contextSwitch: 0.5 },
  },
];
