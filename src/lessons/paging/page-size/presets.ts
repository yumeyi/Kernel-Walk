import type { Localized } from '@/i18n/locales';
import type { PageSizeInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: PageSizeInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic32',
    label: {
      en: '32-bit, 4 KB pages, 4-byte entries',
      'zh-TW': '32 位元、4 KB page、4 位元組項目',
    },
    input: { vaBits: 32, paBits: 32, pageShift: 12, pteBytes: 4, procKiB: 1024 },
  },
  {
    id: 'lpae40',
    label: {
      en: 'ARMv7-A LPAE: 32-bit virtual, 40-bit physical, 4 KB, 8-byte entries',
      'zh-TW': 'ARMv7-A LPAE：32 位元虛擬、40 位元實體、4 KB、8 位元組項目',
    },
    input: { vaBits: 32, paBits: 40, pageShift: 12, pteBytes: 8, procKiB: 1024 },
  },
  {
    id: 'x86-64',
    label: {
      en: 'x86-64: 48-bit, 52-bit physical (architectural max), 4 KB, 8-byte entries',
      'zh-TW': 'x86-64：48 位元、52 位元實體（架構上限）、4 KB、8 位元組項目',
    },
    input: { vaBits: 48, paBits: 52, pageShift: 12, pteBytes: 8, procKiB: 1024 },
  },
  {
    id: 'huge-small',
    label: {
      en: '1 GB pages for a 64 KB process',
      'zh-TW': '用 1 GB 的 page 放一個 64 KB 的行程',
    },
    input: { vaBits: 48, paBits: 52, pageShift: 30, pteBytes: 8, procKiB: 64 },
  },
];

export const RANGES = {
  vaBits: [16, 57],
  paBits: [16, 52],
  pageShift: [9, 30],
  pteBytes: [1, 16],
  procKiB: [4, 100_000_000],
} as const;
