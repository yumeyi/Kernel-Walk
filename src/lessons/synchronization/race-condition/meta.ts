import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'race-condition',
  chapter: 'synchronization',
  order: 10,
  type: 'sim',
  level: 1,
  title: { en: 'Race Condition', 'zh-TW': '競爭條件' },
  summary: {
    en: 'Interleave counter++ and counter-- instruction by instruction, watch updates get lost, and see how a mutex makes every schedule correct.',
    'zh-TW':
      '逐條指令交錯執行 counter++ 與 counter--，看更新如何遺失，以及互斥鎖如何讓每種排程都正確。',
  },
  tags: [
    'race condition',
    'counter',
    'interleaving',
    'mutex',
    '互斥鎖',
    'lost update',
    '競爭條件',
    '交錯',
  ],
  prerequisites: ['thread-concept'],
  references: [
    'Dijkstra — Solution of a Problem in Concurrent Programming Control, CACM 8(9), 1965',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 26 (Concurrency: An Introduction)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
