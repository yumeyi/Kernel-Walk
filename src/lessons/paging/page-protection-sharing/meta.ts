import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'page-protection-sharing',
  chapter: 'paging',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Page Protection and Sharing', 'zh-TW': 'Page 的保護與共享' },
  summary: {
    en: 'Two processes, two page tables: check the length register, the valid bit and the read/write/execute bits on every access, and see how a shared code page maps to one frame.',
    'zh-TW':
      '兩個行程、兩張 page table：每次存取都檢查長度暫存器、有效位元與讀／寫／執行權限，並看共享的程式碼 page 如何映射到同一個 frame。',
  },
  tags: [
    'paging',
    'protection',
    'valid bit',
    'permission',
    'shared pages',
    'PTLR',
    '分頁', // term-ok: zh search tag
    '保護',
    '共享',
    '有效位元',
  ],
  prerequisites: ['paging-translation'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, ch. 4 (Paging): page-table entry flags',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 18 (Paging: Introduction), “What’s Actually In The Page Table?”',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
