import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'atomic-instructions',
  chapter: 'synchronization',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Atomic Hardware Instructions', 'zh-TW': '硬體原子指令' },
  summary: {
    en: 'Build spin locks from test-and-set, swap and compare-and-swap, see why a plain test-then-set fails, and compare with a fair ticket lock built on fetch-and-add.',
    'zh-TW':
      '用 test-and-set、swap 與 compare-and-swap 打造自旋鎖，看為什麼單純的「先檢查再設定」會失敗，並與以 fetch-and-add 實作的公平票號鎖比較。',
  },
  tags: [
    'test-and-set',
    'compare-and-swap',
    'atomic',
    'spinlock',
    'ticket lock',
    'fetch-and-add',
    '原子指令',
    '自旋鎖',
  ],
  prerequisites: ['memory-barriers'],
  references: [
    'Mellor-Crummey, Scott — Algorithms for Scalable Synchronization on Shared-Memory Multiprocessors, ACM TOCS 9(1), 1991',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 28 (Locks), §28.7–28.12',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
