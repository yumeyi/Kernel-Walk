import type { Localized } from '@/i18n/locales';
import type { KernelIoInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: KernelIoInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic',
    label: {
      en: 'Balanced stream (55 → 45 → 41 ms, spooling + 1 retry OK)',
      'zh-TW': '均衡資料流（55 → 45 → 41 ms、spooling＋重試成功）',
    },
    input: {
      blocks: 5,
      deviceTime: 6,
      copyTime: 2,
      processTime: 5,
      spoolTime: 2,
      printTime: 8,
      maxRetries: 2,
      faultCount: 1,
    },
  },
  {
    id: 'double-wins',
    label: {
      en: 'Copy-heavy stream: single stalls (48 ms) while double shines (36 ms)',
      'zh-TW': '高複製成本：單重反退步（48 ms）而雙重順暢（36 ms）',
    },
    input: {
      blocks: 5,
      deviceTime: 6,
      copyTime: 3,
      processTime: 3,
      spoolTime: 1,
      printTime: 10,
      maxRetries: 2,
      faultCount: 2,
    },
  },
  {
    id: 'permanent-eio',
    label: {
      en: 'I/O-bound stream & persistent fault (3 faults > 2 retries → EIO)',
      'zh-TW': 'I/O 瓶頸與持續性錯誤（3 次故障 > 2 次重試 → EIO）',
    },
    input: {
      blocks: 4,
      deviceTime: 8,
      copyTime: 1,
      processTime: 2,
      spoolTime: 3,
      printTime: 6,
      maxRetries: 2,
      faultCount: 3,
    },
  },
  {
    id: 'cpu-bound',
    label: {
      en: 'CPU-bound consumer (single = double = 43 ms) & 0-retry policy',
      'zh-TW': 'CPU 瓶頸（單重＝雙重＝43 ms）與零重試策略',
    },
    input: {
      blocks: 4,
      deviceTime: 3,
      copyTime: 1,
      processTime: 9,
      spoolTime: 2,
      printTime: 4,
      maxRetries: 0,
      faultCount: 1,
    },
  },
];
