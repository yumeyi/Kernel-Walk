import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'liveness',
  chapter: 'synchronization',
  order: 90,
  type: 'sim',
  level: 2,
  title: { en: 'Liveness: Starvation and Priority Inversion', 'zh-TW': '活性：飢餓與優先權反轉' },
  summary: {
    en: 'Watch a priority scheduler starve a low-priority task and let a medium-priority task delay a high-priority one, then fix both with aging and priority inheritance.',
    'zh-TW':
      '觀察優先權排程器讓低優先權工作飢餓、讓中優先權工作拖慢高優先權工作，再用老化與優先權繼承修正。',
  },
  tags: [
    'liveness',
    'starvation',
    'priority inversion',
    'priority inheritance',
    'aging',
    'mars pathfinder',
    '活性',
    '飢餓',
    '優先權反轉',
  ],
  prerequisites: ['semaphores'],
  references: [
    'Sha, Rajkumar, Lehoczky — Priority Inheritance Protocols: An Approach to Real-Time Synchronization, IEEE Transactions on Computers 39(9), 1990',
    'Reeves — What Really Happened on Mars? (Mars Pathfinder, 1997)',
  ],
};

export default meta;
