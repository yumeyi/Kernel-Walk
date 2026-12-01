import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'distributed-coordination',
  chapter: 'distributed-systems',
  order: 50,
  type: 'sim',
  level: 3,
  title: { en: 'Distributed Mutual Exclusion and Election', 'zh-TW': '分散式互斥與選舉' },
  summary: {
    en: 'Enter a critical section without shared memory — with a central coordinator, Ricart–Agrawala or a token ring — and elect a new coordinator with the bully algorithm, counting messages at every step.',
    'zh-TW':
      '在沒有共享記憶體的情況下進入臨界區——使用集中式協調者、Ricart–Agrawala 或權杖環（token ring）——並以霸道選舉演算法（bully algorithm）選出新的協調者，逐步計算訊息數。',
  },
  tags: [
    'distributed mutual exclusion',
    'Ricart-Agrawala',
    'token ring',
    'centralized coordinator',
    'bully algorithm',
    'leader election',
    'message complexity',
    '分散式互斥',
    '選舉演算法',
  ],
  prerequisites: ['logical-clocks', 'critical-section'],
  references: [
    'Ricart & Agrawala — An Optimal Algorithm for Mutual Exclusion in Computer Networks (CACM, 1981); Garcia-Molina — Elections in a Distributed Computing System (IEEE TC, 1982)',
  ],
};

export default meta;
