import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'storage-hierarchy',
  chapter: 'hardware',
  order: 30,
  type: 'sim',
  level: 1,
  title: { en: 'The Storage Hierarchy and Caching', 'zh-TW': '儲存階層與快取' },
  summary: {
    en: 'Compare access times from registers to the network on a “human-time” scale, then replay reads and writes through a two-level cache to see hits, average access time and stale copies.',
    'zh-TW':
      '以「人類時間」的比例比較從暫存器到網路的存取時間，再讓讀寫經過兩層快取，看命中、平均存取時間與過期副本。',
  },
  tags: [
    'storage hierarchy',
    'cache',
    'latency',
    'locality',
    'write-back',
    'coherence',
    'AMAT',
    '儲存階層',
    '快取',
  ],
  prerequisites: ['system-organization'],
  references: [
    'Hennessy, Patterson — Computer Architecture: A Quantitative Approach, 6th ed., ch. 2 (Memory Hierarchy Design); latency figures are order-of-magnitude values for current hardware',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
