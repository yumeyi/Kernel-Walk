import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'shared-memory',
  chapter: 'ipc',
  order: 10,
  type: 'sim',
  level: 2,
  title: { en: 'Shared Memory and the Ring Buffer', 'zh-TW': '共享記憶體與環狀緩衝區' },
  summary: {
    en: 'Produce and consume items in a shared circular buffer with in and out indexes, see why it holds only B−1 items, and see how a POSIX shared-memory segment is created and mapped.',
    'zh-TW':
      '在共享的環狀緩衝區中以 in 與 out 索引生產與消費項目，看為什麼它只能放 B−1 個項目，並看 POSIX 共享記憶體區段如何建立與映射。',
  },
  tags: [
    'shared memory',
    'ring buffer',
    'circular buffer',
    'producer-consumer',
    'shm_open',
    'mmap',
    'IPC',
    '共享記憶體',
    '環狀緩衝區',
  ],
  prerequisites: ['process-lifecycle'],
  references: [
    'POSIX.1-2017 — shm_open(3p), mmap(3p), ftruncate(3p); Linux man-pages — shm_overview(7)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
