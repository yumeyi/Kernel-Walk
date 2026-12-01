import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'hierarchical-paging',
  chapter: 'paging',
  order: 50,
  type: 'step',
  level: 2,
  title: { en: 'Hierarchical Page Tables', 'zh-TW': 'Hierarchical page table' },
  summary: {
    en: 'Walk one virtual address through a two-level 32-bit table, x86-64’s four and five levels, a 2 MB huge page and a missing entry, and see why splitting the table saves memory.',
    'zh-TW':
      '讓一個虛擬位址走過 32 位元兩層 page table、x86-64 的四層與五層、2 MB huge page 以及缺漏的項目，看看為什麼把 page table 拆開能省記憶體。',
  },
  tags: [
    'page table',
    'multilevel',
    'two-level',
    'x86-64',
    'PML4',
    'huge page',
    '階層式頁表', // term-ok: zh search tag
    '分頁', // term-ok: zh search tag
  ],
  prerequisites: ['paging-translation'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, ch. 4 (Paging), incl. 5-level paging (LA57)',
    'Linux kernel documentation — Documentation/arch/x86/x86_64/5level-paging.rst',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
