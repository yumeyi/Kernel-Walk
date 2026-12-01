import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'implicit-threading',
  chapter: 'threads',
  order: 50,
  type: 'sim',
  level: 2,
  title: {
    en: 'Implicit Threading: Pools, Fork-Join, OpenMP',
    'zh-TW': '隱式執行緒：執行緒池、fork-join 與 OpenMP',
  },
  summary: {
    en: 'Let a library manage the threads: compare a thread pool with thread-per-request, split a loop across threads with OpenMP, and run a fork-join recursion on a few workers.',
    'zh-TW':
      '讓函式庫管理執行緒：比較執行緒池與「每個請求一個執行緒」，用 OpenMP 把迴圈切給多個執行緒，並在少數工作執行緒上執行 fork-join 遞迴。',
  },
  tags: [
    'thread pool',
    'fork-join',
    'OpenMP',
    'parallel for',
    'task',
    'GCD',
    '執行緒池',
    '隱式執行緒',
  ],
  prerequisites: ['pthreads', 'multicore-programming'],
  references: [
    'OpenMP Architecture Review Board — OpenMP API 5.2 (parallel for, schedule, task, taskwait); Java SE ForkJoinPool; Apple Grand Central Dispatch docs',
  ],
};

export default meta;
