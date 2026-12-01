import type { Localized } from '@/i18n/locales';
import { parseAddresses, type PagingInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: PagingInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'classic',
    label: {
      en: '1 KB pages: logical address 2348 = (page 2, offset 300)',
      'zh-TW': '1 KB page：邏輯位址 2348 =（page 2，位移 300）',
    },
    input: {
      logicalBits: 12,
      offsetBits: 10,
      frames: 8,
      table: [
        { valid: true, frame: 3 },
        { valid: true, frame: 4 },
        { valid: true, frame: 6 },
        { valid: true, frame: 1 },
      ],
      addresses: parseAddresses('2348, 20, 3071, 1030'),
    },
  },
  {
    id: 'faults',
    label: {
      en: 'Tiny 16-byte pages: an invalid page and an out-of-range address',
      'zh-TW': '16 位元組的小 page：無效 page 與超出範圍的位址',
    },
    input: {
      logicalBits: 7,
      offsetBits: 4,
      frames: 8,
      table: [
        { valid: true, frame: 3 },
        { valid: false, frame: 0 },
        { valid: true, frame: 6 },
        { valid: true, frame: 0 },
        { valid: false, frame: 0 },
        { valid: true, frame: 2 },
        { valid: false, frame: 0 },
        { valid: true, frame: 5 },
      ],
      addresses: parseAddresses('37, 5, 100, 130, 0x1F'),
    },
  },
  {
    id: 'sharing',
    label: {
      en: 'Two pages mapped to the same frame (sharing)',
      'zh-TW': '兩個 page 映射到同一個 frame（共享）',
    },
    input: {
      logicalBits: 8,
      offsetBits: 6,
      frames: 4,
      table: [
        { valid: true, frame: 2 },
        { valid: true, frame: 0 },
        { valid: true, frame: 2 },
        { valid: false, frame: 0 },
      ],
      addresses: parseAddresses('5, 133, 70'),
    },
  },
];
