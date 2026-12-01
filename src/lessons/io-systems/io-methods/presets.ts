import type { Localized } from '@/i18n/locales';
import type { IoMethodsInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: IoMethodsInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic',
    label: {
      en: 'Classic 4-byte transfer (DMA wins on CPU, interrupts save CPU vs polling)',
      'zh-TW': '經典 4 位元組傳送（DMA 最省 CPU，中斷比輪詢省下 CPU）',
    },
    input: { bytes: 4, deviceTime: 10, copyCost: 1, isrCost: 4, dmaSetup: 3 },
  },
  {
    id: 'fast-device',
    label: {
      en: 'Fast device: polling beats interrupts (device < ISR)',
      'zh-TW': '高速裝置：輪詢勝過中斷（裝置時間 < ISR 成本）',
    },
    input: { bytes: 4, deviceTime: 2, copyCost: 1, isrCost: 6, dmaSetup: 4 },
  },
  {
    id: 'bulk-dma',
    label: {
      en: 'Bulk 12-byte transfer (DMA wins on both CPU & wall time)',
      'zh-TW': '大量 12 位元組傳送（DMA 同時贏得最少 CPU 與最短總時間）',
    },
    input: { bytes: 12, deviceTime: 8, copyCost: 1, isrCost: 4, dmaSetup: 3 },
  },
  {
    id: 'single-byte',
    label: {
      en: 'Single fast byte: DMA setup outweighs polling',
      'zh-TW': '單一快速位元組：DMA 設定成本大於輪詢',
    },
    input: { bytes: 1, deviceTime: 2, copyCost: 1, isrCost: 5, dmaSetup: 4 },
  },
];
