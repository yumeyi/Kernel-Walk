import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'scheduling-queues',
  chapter: 'processes',
  order: 40,
  type: 'sim',
  level: 1,
  title: { en: 'Scheduling Queues and the Three Schedulers', 'zh-TW': '排程佇列與排程器層級' },
  summary: {
    en: 'Move processes through the job pool, the ready queue, device queues and the swapped-out queue, and see what the long-term, short-term and medium-term schedulers each decide.',
    'zh-TW':
      '讓行程在工作池、就緒佇列、裝置佇列與換出佇列之間移動，並看長程、短程與中程排程器各自決定什麼。',
  },
  tags: [
    'scheduling queue',
    'job queue',
    'ready queue',
    'device queue',
    'long-term scheduler',
    'short-term scheduler',
    'medium-term scheduler',
    'swapping',
    '排程佇列',
  ],
  prerequisites: ['process-states', 'context-switch'],
  references: [
    'Stallings — Operating Systems: Internals and Design Principles, 9th ed., §9.1 (types of processor scheduling)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
