import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'logical-clocks',
  chapter: 'distributed-systems',
  order: 40,
  type: 'sim',
  level: 2,
  title: { en: 'Logical Clocks', 'zh-TW': '邏輯時鐘' },
  summary: {
    en: 'Step through messages between processes, watch Lamport timestamps follow the happened-before relation, and see with vector clocks why a smaller timestamp does not mean “earlier”.',
    'zh-TW':
      '逐步觀察行程之間的訊息，看 Lamport 時間戳記如何遵循 happened-before 關係，並以向量時鐘看出為什麼較小的時間戳記不代表「比較早」。',
  },
  tags: [
    'logical clock',
    'Lamport timestamp',
    'happened-before',
    'vector clock',
    'causality',
    'concurrent events',
    '邏輯時鐘',
    '因果關係',
  ],
  prerequisites: ['distributed-architectures'],
  references: [
    'Lamport — Time, Clocks, and the Ordering of Events in a Distributed System (CACM, 1978); Fidge (1988) and Mattern (1989) — vector clocks',
  ],
};

export default meta;
