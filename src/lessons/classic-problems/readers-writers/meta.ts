import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'readers-writers',
  chapter: 'classic-problems',
  order: 20,
  type: 'sim',
  level: 2,
  title: { en: 'Readers–Writers', 'zh-TW': '讀者—寫者問題' },
  summary: {
    en: 'Let readers and a writer compete for shared data: readers-preference lets the writer be overtaken again and again, writers-preference makes readers wait.',
    'zh-TW': '讓讀者與寫者競爭共享資料：讀者優先會讓寫者一再被超越，寫者優先則讓讀者等待。',
  },
  tags: [
    'readers-writers',
    'starvation',
    'rwlock',
    'semaphore',
    'fairness',
    '讀者',
    '寫者',
    '飢餓',
  ],
  prerequisites: ['semaphores'],
  references: [
    'Courtois, Heymans, Parnas — Concurrent Control with “Readers” and “Writers”, CACM 14(10), 1971',
    'POSIX.1-2017 — pthread_rwlock_rdlock(3p), pthread_rwlock_wrlock(3p)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
