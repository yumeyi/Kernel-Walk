import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'tlb',
  chapter: 'paging',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'TLB and Effective Access Time', 'zh-TW': 'TLB 與有效存取時間' },
  summary: {
    en: 'Replay page references through a small TLB, see hits, misses, replacement and flushes on context switches, and compute the effective memory-access time.',
    'zh-TW':
      '把 page 參照送進小型 TLB，觀察命中、未命中、置換與 context switch 時的清空，並計算有效記憶體存取時間。',
  },
  tags: ['tlb', 'emat', 'hit ratio', 'asid', 'context switch', 'cache', '轉譯後備緩衝區', '命中率'],
  prerequisites: ['paging-translation'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, §4.10 (Caching Translation Information)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 19 (Paging: Faster Translations (TLBs))',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
