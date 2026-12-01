import type { Localized } from '@/i18n/locales';
import { parseOps, type MmuInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: MmuInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'basic',
    label: { en: 'Legal accesses and one stray pointer', 'zh-TW': '合法存取與一個亂跳的指標' },
    input: { base: 300, limit: 200, ops: parseOps('0, 150, 199, 200, 450') },
  },
  {
    id: 'relocate',
    label: {
      en: 'The OS moves the process: same logical address, new physical one',
      'zh-TW': '作業系統搬移行程：同一個邏輯位址，新的實體位址',
    },
    input: { base: 300, limit: 200, ops: parseOps('50, base 600, 50, 199') },
  },
  {
    id: 'neighbor',
    label: {
      en: 'Reaching for the next process’s memory',
      'zh-TW': '想碰到隔壁行程的記憶體',
    },
    input: { base: 650, limit: 250, ops: parseOps('249, 250, 300, 1999') },
  },
];
