import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'dining-philosophers',
  chapter: 'classic-problems',
  order: 30,
  type: 'sim',
  level: 2,
  title: { en: 'Dining Philosophers', 'zh-TW': '哲學家用餐問題' },
  summary: {
    en: 'Seat five philosophers at a round table, trigger the deadlock when everyone grabs the left chopstick, and compare three ways to avoid it.',
    'zh-TW': '讓五位哲學家圍著圓桌用餐，觸發大家同時拿起左筷子的死結，並比較三種避免它的方法。',
  },
  tags: [
    'dining philosophers',
    'deadlock',
    'resource ordering',
    'semaphore',
    'starvation',
    '哲學家用餐',
    '死結',
  ],
  prerequisites: ['semaphores'],
  references: [
    'Dijkstra — Hierarchical Ordering of Sequential Processes (EWD 310), 1971',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
