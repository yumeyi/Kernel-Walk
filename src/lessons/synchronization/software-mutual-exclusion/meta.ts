import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'software-mutual-exclusion',
  chapter: 'synchronization',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Software Solutions: Peterson and Bakery', 'zh-TW': '軟體解法：Peterson 與 Bakery' },
  summary: {
    en: 'Step two processes through broken and correct mutual-exclusion algorithms, and let the verifier find the counterexample schedule for you.',
    'zh-TW': '逐步執行兩個行程的錯誤與正確互斥演算法，並讓驗證器自動找出反例排程。',
  },
  tags: [
    'peterson',
    'bakery',
    'mutual exclusion',
    'deadlock',
    'progress',
    'critical section',
    '互斥',
    '臨界區',
  ],
  prerequisites: ['critical-section'],
  references: [
    'Lamport — A New Solution of Dijkstra’s Concurrent Programming Problem, CACM 17(8), 1974 (the bakery algorithm)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 28 (Locks)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
