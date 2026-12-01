import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'mutex-spinlock',
  chapter: 'synchronization',
  order: 60,
  type: 'calc',
  level: 2,
  title: { en: 'Mutex Locks and Spinlocks', 'zh-TW': '互斥鎖與自旋鎖' },
  summary: {
    en: 'Work out when it is cheaper to spin and when to sleep, find the break-even point of two context switches, and see why spin-then-block is never more than twice as bad as the best choice.',
    'zh-TW':
      '算出什麼時候自旋比較划算、什麼時候該睡眠，找出兩次 context switch 的損益平衡點，並了解為什麼「先自旋再睡眠」最多只會比最佳選擇差兩倍。',
  },
  tags: [
    'mutex',
    'spinlock',
    'adaptive mutex',
    'context switch',
    'futex',
    'busy waiting',
    '自旋鎖',
    '互斥鎖',
  ],
  prerequisites: ['critical-section'],
  references: [
    'Karlin, Li, Manasse, Owicki — Empirical Studies of Competitive Spinning for a Shared-Memory Multiprocessor (SOSP 1991): the spin-then-block argument',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 28 (Locks), §28.13–28.16 (sleeping instead of spinning, futex, two-phase locks)',
  ],
};

export default meta;
