import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'multiprocessor-architecture',
  chapter: 'hardware',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Multiprocessors and Cache Coherence', 'zh-TW': '多處理器架構與快取一致性' },
  summary: {
    en: 'Let two cores read and write the same cache line and watch the MESI states change, then compare UMA and NUMA access latencies.',
    'zh-TW':
      '讓兩個 CPU 核心讀寫同一條 cache line，觀察 MESI 狀態如何變化，再比較 UMA 與 NUMA 的存取延遲。',
  },
  tags: [
    'SMP',
    'multicore',
    'cache coherence',
    'MESI',
    'NUMA',
    'UMA',
    'false sharing',
    '快取一致性',
    '多核心',
  ],
  prerequisites: ['storage-hierarchy'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, §12.4 (Cache Control Protocol: MESI)',
    'Hennessy, Patterson — Computer Architecture: A Quantitative Approach, 6th ed., ch. 5 (snooping coherence protocols)',
  ],
};

export default meta;
