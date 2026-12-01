import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  {
    id: 'classic',
    label: {
      en: 'Classic: 4 KiB blocks, 4-byte pointers, 12 direct',
      'zh-TW': '經典：4 KiB 區塊、4 位元組指標、12 個直接指標',
    },
    input: { blockSize: 4096, pointerSize: 4, direct: 12, offset: 100_000_000 },
  },
  {
    id: 'small',
    label: { en: 'Small blocks: 1 KiB, 4-byte pointers', 'zh-TW': '小區塊：1 KiB、4 位元組指標' },
    input: { blockSize: 1024, pointerSize: 4, direct: 12, offset: 50_000 },
  },
  {
    id: 'wide',
    label: {
      en: 'Wide pointers: 64 KiB blocks, 8-byte pointers',
      'zh-TW': '寬指標：64 KiB 區塊、8 位元組指標',
    },
    input: { blockSize: 65536, pointerSize: 8, direct: 12, offset: 1_000_000_000_000 },
  },
];
