import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'vm-considerations',
  chapter: 'virtual-memory',
  order: 110,
  type: 'sim',
  level: 3,
  title: {
    en: 'Other Considerations: Program Structure, I/O Interlock, TLB Reach',
    'zh-TW': '其他考量：程式結構、I/O 互鎖與 TLB 涵蓋範圍',
  },
  summary: {
    en: 'Why the order in which a program walks an array changes its page faults by orders of magnitude, why pages under DMA must be pinned, and how TLB reach and huge pages extend what the TLB can cover.',
    'zh-TW':
      '為什麼程式走訪陣列的順序會讓 page fault 相差好幾個數量級、為什麼正在做 DMA 的 page 必須被釘住，以及 TLB 涵蓋範圍與 huge page 如何擴大 TLB 能涵蓋的範圍。',
  },
  tags: [
    'program structure',
    'I/O interlock',
    'page pinning',
    'TLB reach',
    'huge pages',
    'locality',
    '程式結構',
    '分頁鎖定', // term-ok: zh search alias
    'TLB 涵蓋範圍',
    '大頁', // term-ok: zh search alias
  ],
  prerequisites: ['page-replacement', 'tlb'],
  references: [
    'Linux kernel documentation — Transparent Hugepage Support, HugeTLB Pages',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 19 (Paging: Faster Translations (TLBs))',
  ],
};

export default meta;
