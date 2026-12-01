import type { Localized } from '@/i18n/locales';
import { parseAccesses, type PageEntry, type ProtectionInput } from './engine';

export interface Preset {
  id: string;
  label: Localized;
  input: ProtectionInput;
}

const e = (frame: number, perm: string): PageEntry => ({
  valid: true,
  frame,
  r: perm.includes('r'),
  w: perm.includes('w'),
  x: perm.includes('x'),
});
const none: PageEntry = { valid: false, frame: 0, r: false, w: false, x: false };
const pad = (list: PageEntry[]) => [
  ...list,
  ...Array.from({ length: 8 - list.length }, () => none),
];

export const PRESETS: Preset[] = [
  {
    id: 'shared-code',
    label: {
      en: 'Shared code page: A and B run the same editor (frame 1 is read-only code)',
      'zh-TW': '共享程式碼 page：A 與 B 執行同一個編輯器（frame 1 是唯讀程式碼）',
    },
    input: {
      A: { ptlr: 3, table: pad([e(1, 'r-x'), e(4, 'rw-'), e(5, 'rw-')]) },
      B: { ptlr: 3, table: pad([e(1, 'r-x'), e(6, 'rw-'), e(2, 'rw-')]) },
      accesses: parseAccesses('A:X:20, B:X:20, A:R:300, B:R:300, A:W:530'),
    },
  },
  {
    id: 'violations',
    label: {
      en: 'Every kind of trap: write to code, execute data, invalid page, beyond the PTLR',
      'zh-TW': '各種 trap：寫入程式碼、執行資料、無效 page、超出 page table 長度',
    },
    input: {
      A: { ptlr: 4, table: pad([e(1, 'r-x'), e(4, 'rw-'), e(5, 'r--'), none]) },
      B: { ptlr: 2, table: pad([e(1, 'r-x'), e(6, 'rw-')]) },
      accesses: parseAccesses('A:W:40, A:X:300, A:W:600, A:R:800, B:R:700, A:R:1500'),
    },
  },
  {
    id: 'shared-memory',
    label: {
      en: 'Shared writable memory: B’s write is visible to A (same frame 3)',
      'zh-TW': '共享可寫記憶體：B 的寫入對 A 可見（同為 frame 3）',
    },
    input: {
      A: { ptlr: 2, table: pad([e(0, 'r-x'), e(3, 'rw-')]) },
      B: { ptlr: 2, table: pad([e(7, 'r-x'), e(3, 'rw-')]) },
      accesses: parseAccesses('B:W:270, A:R:270, A:W:511, B:R:511'),
    },
  },
];
