import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export interface Preset {
  id: ScenarioId;
  label: Localized;
}

export const PRESETS: Preset[] = [
  {
    id: 'dma-miss',
    label: {
      en: 'Cache miss + DMA + IRQ (blk 42)',
      'zh-TW': '快取未命中＋DMA＋IRQ（blk 42）',
    },
  },
  {
    id: 'cache-hit',
    label: {
      en: 'Page-cache hit fast path (blk 42)',
      'zh-TW': 'Page cache 命中快速路徑（blk 42）',
    },
  },
  {
    id: 'device-error',
    label: {
      en: 'Permanent media error → EIO (blk 99)',
      'zh-TW': '永久硬體錯誤 → EIO（blk 99）',
    },
  },
];
