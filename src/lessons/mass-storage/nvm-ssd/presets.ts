import type { Localized } from '@/i18n/locales';
import { parseOps, type SsdInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: SsdInput;
}

const fill = 'w0 w1 w2 w3 w4 w5 w6 w7 w8 w9 w10 w11';

export const PRESETS: Preset[] = [
  {
    id: 'overwrite',
    label: {
      en: 'Fill the drive, then overwrite hot pages',
      'zh-TW': '先寫滿，再反覆覆寫熱點頁',
    },
    input: { wear: true, ops: parseOps(`${fill} w0 w1 w0 w1 w0 w1 w0 w1`) },
  },
  {
    id: 'trim',
    label: {
      en: 'The same, but the host TRIMs unused pages',
      'zh-TW': '同樣的情況，但主機對不用的頁發出 TRIM',
    },
    input: { wear: true, ops: parseOps(`${fill} t4 t5 t6 t7 w0 w1 w0 w1 w0 w1 w0 w1`) },
  },
  {
    id: 'no-wear',
    label: {
      en: 'Hot pages without wear leveling',
      'zh-TW': '熱點頁，不做損耗平均',
    },
    input: { wear: false, ops: parseOps(`${fill} w0 w1 w0 w1 w0 w1 w0 w1`) },
  },
];
