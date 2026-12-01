import type { Localized } from '@/i18n/locales';
import type { ScenarioId } from './engine';

export const PRESETS: { id: ScenarioId; label: Localized }[] = [
  { id: 'load', label: { en: 'A memory load', 'zh-TW': '一次記憶體載入' } },
  {
    id: 'device',
    label: { en: 'Disk read, CPU copies the data', 'zh-TW': '磁碟讀取，由 CPU 複製資料' },
  },
  { id: 'dma', label: { en: 'Disk read with DMA', 'zh-TW': '使用 DMA 的磁碟讀取' } },
];
