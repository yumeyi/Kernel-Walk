import type { Localized } from '@/i18n/locales';
import { parseOps, type MapInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: MapInput;
}

export const PRESETS: Preset[] = [
  {
    id: 'shared',
    label: {
      en: 'Shared mapping: B writes, A sees it',
      'zh-TW': '共享映射：B 寫入，A 立刻看到',
    },
    input: { ops: parseOps('map A shared, map B shared, B:W:1, A:R:1, msync, B:W:1') },
  },
  {
    id: 'private',
    label: {
      en: 'Private mapping: sees file changes until its first store',
      'zh-TW': '私有映射：第一次寫入前看得到檔案的變化',
    },
    input: { ops: parseOps('map A shared, map B private, B:R:2, A:W:2, B:R:2, B:W:2, A:R:2') },
  },
  {
    id: 'read-vs-mmap',
    label: {
      en: 'read() twice versus touching a mapped page twice',
      'zh-TW': 'read() 兩次 vs. 存取已映射的 page 兩次',
    },
    input: { ops: parseOps('read A 0, read A 0, map B shared, B:R:0, B:R:0') },
  },
  {
    id: 'mixed',
    label: {
      en: 'write() is visible through a mapping (one page cache)',
      'zh-TW': 'write() 的結果在映射中看得到（同一份 page cache）',
    },
    input: { ops: parseOps('map A shared, A:R:3, write B 3, A:R:3, unmap A, A:R:3') },
  },
];
