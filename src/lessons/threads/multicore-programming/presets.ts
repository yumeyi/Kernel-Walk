import type { Localized } from '@/i18n/locales';
import type { AmdahlInput } from './engine';

export const RANGES = { serialPct: [0, 100], cores: [1, 1024] } as const;

export interface Preset {
  id: string;
  label: Localized;
  input: AmdahlInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'fifth-serial',
    label: {
      en: 'One fifth serial: 20% serial, 4 cores',
      'zh-TW': '五分之一序列：20% 序列、4 個 CPU 核心',
    },
    input: { serialPct: 20, cores: 4 },
  },
  {
    id: 'mostly-parallel',
    label: {
      en: 'Mostly parallel: 5% serial, 64 cores',
      'zh-TW': '大部分可平行：5% 序列、64 個 CPU 核心',
    },
    input: { serialPct: 5, cores: 64 },
  },
  {
    id: 'mostly-serial',
    label: {
      en: 'Mostly serial: 50% serial, 16 cores',
      'zh-TW': '大部分是序列：50% 序列、16 個 CPU 核心',
    },
    input: { serialPct: 50, cores: 16 },
  },
  {
    id: 'ideal',
    label: { en: 'Ideal: 0% serial, 8 cores', 'zh-TW': '理想：0% 序列、8 個 CPU 核心' },
    input: { serialPct: 0, cores: 8 },
  },
];
