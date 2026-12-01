import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'barrier',
  chapter: 'classic-problems',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Barrier', 'zh-TW': '屏障（Barrier）' },
  summary: {
    en: 'Build a reusable barrier from a mutex and a condition variable, and see how forgetting the generation counter lets a fast thread lap the others.',
    'zh-TW':
      '用互斥鎖與條件變數打造可重複使用的屏障，並看看漏掉世代計數器時，跑得快的執行緒如何超前其他執行緒。',
  },
  tags: [
    'barrier',
    'condition variable',
    'generation',
    'phase',
    'pthread_barrier',
    '屏障',
    '同步點',
  ],
  prerequisites: ['monitors'],
  references: [
    'POSIX.1-2017 — pthread_barrier_init(3p), pthread_barrier_wait(3p)',
    'Downey — The Little Book of Semaphores (2nd ed., v2.2.2), §3.6 (Barrier) and §3.7 (Reusable barrier)',
  ],
};

export default meta;
