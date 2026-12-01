import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'critical-section',
  chapter: 'synchronization',
  order: 20,
  type: 'explorer',
  level: 1,
  title: { en: 'The Critical-Section Problem', 'zh-TW': '臨界區問題' },
  summary: {
    en: 'Explore the four sections of a process, the three requirements every solution must meet, and why “just disable interrupts” does not scale.',
    'zh-TW': '探索行程的四個區段、每個解法都必須滿足的三項要求，以及為什麼「直接關閉中斷」行不通。',
  },
  tags: [
    'critical section',
    'mutual exclusion',
    'progress',
    'bounded waiting',
    'disable interrupts',
    '臨界區',
    '互斥',
  ],
  prerequisites: ['race-condition'],
  references: [
    'Dijkstra — Solution of a Problem in Concurrent Programming Control, CACM 8(9), 1965',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
