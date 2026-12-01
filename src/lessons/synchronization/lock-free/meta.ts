import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'lock-free',
  chapter: 'synchronization',
  order: 100,
  type: 'sim',
  level: 3,
  title: { en: 'Lock-Free Stacks and the ABA Problem', 'zh-TW': '無鎖 stack 與 ABA 問題' },
  summary: {
    en: 'Push and pop a stack with compare-and-swap instead of a lock, reproduce the ABA problem step by step, and defeat it with a version tag.',
    'zh-TW':
      '用 compare-and-swap 取代鎖來對 stack 做 push 與 pop，逐步重現 ABA 問題，並用版本標籤擊敗它。',
  },
  tags: [
    'lock-free',
    'CAS',
    'ABA',
    'treiber stack',
    'tagged pointer',
    'memory reclamation',
    '無鎖',
  ],
  prerequisites: ['atomic-instructions'],
  references: [
    'Treiber — Systems Programming: Coping with Parallelism (IBM RJ 5118, 1986)',
    'Herlihy, Shavit — The Art of Multiprocessor Programming, ch. 10–11 (Queues and Stacks) and §10.6 (ABA)',
  ],
};

export default meta;
