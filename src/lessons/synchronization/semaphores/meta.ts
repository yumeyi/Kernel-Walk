import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'semaphores',
  chapter: 'synchronization',
  order: 70,
  type: 'sim',
  level: 2,
  title: { en: 'Semaphores', 'zh-TW': '號誌' },
  summary: {
    en: 'Step threads through wait and signal on binary and counting semaphores, see the sleeping queue and negative values, and enforce an execution order.',
    'zh-TW':
      '讓執行緒逐步執行二元與計數號誌的 wait 與 signal，觀察睡眠佇列與負值，並用號誌強制執行順序。',
  },
  tags: [
    'semaphore',
    'wait',
    'signal',
    'mutex',
    '互斥鎖',
    'counting',
    'blocking',
    'busy waiting',
    '號誌',
  ],
  prerequisites: ['mutex-spinlock'],
  references: [
    'Dijkstra — Cooperating Sequential Processes (1965), the P and V operations',
    'POSIX.1-2017 — sem_init(3p), sem_wait(3p), sem_post(3p)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
