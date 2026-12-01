import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'bounded-buffer',
  chapter: 'classic-problems',
  order: 10,
  type: 'sim',
  level: 2,
  title: { en: 'Bounded Buffer (Producer–Consumer)', 'zh-TW': '有限緩衝區（生產者—消費者）' },
  summary: {
    en: 'Step a producer and a consumer through a circular buffer guarded by the empty, full and mutex semaphores, then swap two waits and watch it deadlock.',
    'zh-TW':
      '讓生產者與消費者逐步使用由 empty、full、mutex 三個號誌保護的環狀緩衝區，再把兩個 wait 對調，看它如何死結。', // term-ok: the semaphore is named mutex
  },
  tags: [
    'producer consumer',
    'bounded buffer',
    'semaphore',
    'deadlock',
    'circular buffer',
    '生產者',
    '消費者',
  ],
  prerequisites: ['semaphores'],
  references: [
    'Dijkstra — Cooperating Sequential Processes, EWD123 (1965)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 31 (Semaphores), §31.4 (The Producer/Consumer (Bounded Buffer) Problem)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 30 (Condition Variables), §30.2 (The Producer/Consumer Problem)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
