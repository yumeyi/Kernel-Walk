import type { Localized } from '@/i18n/locales';
import type { IoPerfInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: IoPerfInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'small-4k',
    label: {
      en: '4 KB chunks @ 500 MB/s (K=1: 60% CPU in read+write)',
      'zh-TW': '每次 4 KB @ 500 MB/s（K=1：read+write 占 60% CPU）',
    },
    input: {
      rateMBs: 500,
      chunkKB: 4,
      switchUs: 0.5,
      memCopyGBs: 10,
      irqUs: 2,
      coalesce: 1,
    },
  },
  {
    id: 'nic-storm',
    label: {
      en: '10GbE 1 KB interrupt storm @ 1,000 MB/s (K=1: 420% saturation)',
      'zh-TW': '10GbE 1 KB 中斷風暴 @ 1,000 MB/s（K=1：420% 飽和）',
    },
    input: {
      rateMBs: 1000,
      chunkKB: 1,
      switchUs: 0.5,
      memCopyGBs: 10,
      irqUs: 2,
      coalesce: 1,
    },
  },
  {
    id: 'large-64k',
    label: {
      en: 'Large 64 KB stream @ 2,000 MB/s (K=8: copy-dominated 47% → 3.9%)',
      'zh-TW': '每次 64 KB 的大型串流 @ 2,000 MB/s（K=8：複製主導 47% → 3.9%）',
    },
    input: {
      rateMBs: 2000,
      chunkKB: 64,
      switchUs: 0.5,
      memCopyGBs: 10,
      irqUs: 2,
      coalesce: 8,
    },
  },
  {
    id: 'coalesced-4k',
    label: {
      en: 'Coalesced 4 KB @ 1,000 MB/s (K=16: IRQ CPU ÷16, +30 µs wait)',
      'zh-TW': '中斷合併 4 KB @ 1,000 MB/s（K=16：IRQ 成本 ÷16，+30 µs 等待）',
    },
    input: {
      rateMBs: 1000,
      chunkKB: 4,
      switchUs: 0.5,
      memCopyGBs: 10,
      irqUs: 2,
      coalesce: 16,
    },
  },
];
