import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'io-performance',
  chapter: 'io-systems',
  order: 60,
  type: 'calc',
  level: 3,
  title: { en: 'I/O Performance', 'zh-TW': 'I/O 效能' },
  summary: {
    en: 'Calculate I/O CPU overhead from mode switches, user-kernel copies, and interrupt rate; explore zero-copy (sendfile + scatter-gather DMA) and interrupt coalescing.',
    'zh-TW':
      '計算模式切換、使用者—核心資料複製與中斷率造成的 CPU 負載；探索零複製（sendfile＋分散—聚集 DMA）與中斷合併的延遲取捨。',
  },
  tags: [
    'I/O',
    'performance',
    'zero-copy',
    'sendfile',
    'mmap',
    'interrupt coalescing',
    'scatter-gather DMA',
    'throughput',
    'io_uring',
    'I/O 效能',
    '零複製',
    '中斷合併',
    '吞吐量',
  ],
  prerequisites: ['io-methods', 'io-request-lifecycle'],
  references: [
    'Linux manual pages: sendfile(2), mmap(2), io_uring(7), ethtool(8) (rx/tx interrupt coalescing)',
    'Gregg — Systems Performance, 2nd ed., ch. 9 (Disks) and ch. 10 (Network)',
  ],
};

export default meta;
