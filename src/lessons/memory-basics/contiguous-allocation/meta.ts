import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'contiguous-allocation',
  chapter: 'memory-basics',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Contiguous Allocation and Fragmentation', 'zh-TW': '連續配置與碎片' },
  summary: {
    en: 'Allocate and free blocks of memory under first, best, worst and next fit, watch holes appear, and fix external fragmentation with compaction.',
    'zh-TW':
      '以 first、best、worst 與 next fit 配置與釋放記憶體區塊，觀察空洞出現，並用緊縮解決外部碎片。',
  },
  tags: [
    'contiguous allocation',
    'first fit',
    'best fit',
    'worst fit',
    'fragmentation',
    'compaction',
    '碎片',
    '連續配置',
  ],
  prerequisites: ['swapping'],
  references: [
    'Knuth — The Art of Computer Programming, vol. 1, §2.5 (Dynamic Storage Allocation), the 50-percent rule',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
