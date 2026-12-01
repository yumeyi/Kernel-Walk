import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'thread-scheduling',
  chapter: 'cpu-scheduling',
  order: 60,
  type: 'explorer',
  level: 2,
  title: { en: 'Thread Scheduling: PCS vs SCS', 'zh-TW': '執行緒排程：PCS 與 SCS' },
  summary: {
    en: 'Compare Process-Contention Scope (M:M / M:1 user-space scheduling) with System-Contention Scope (1:1 global kernel scheduling) and see how contention changes CPU share.',
    'zh-TW':
      '比較行程競爭範圍（M:M / M:1 使用者層級排程）與系統競爭範圍（1:1 全域核心排程），觀察競爭範圍如何影響 CPU 分配。',
  },
  tags: [
    'thread scheduling',
    'PCS',
    'SCS',
    'pthread_attr_setscope',
    'LWP',
    'contention scope',
    '執行緒排程',
    '競爭範圍',
  ],
  prerequisites: ['threading-models', 'pthreads', 'scheduling-basics'],
  references: ['POSIX.1-2017 — pthread_attr_setscope(3p), pthread_attr_getscope(3p)'],
};

export default meta;
