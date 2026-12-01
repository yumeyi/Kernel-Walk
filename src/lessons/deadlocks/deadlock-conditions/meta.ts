import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'deadlock-conditions',
  chapter: 'deadlocks',
  order: 10,
  type: 'sim',
  level: 1,
  title: { en: 'Deadlock and its Four Conditions', 'zh-TW': '死結與四個必要條件' },
  summary: {
    en: 'Make two threads take two locks in opposite order, watch them deadlock, and see all four Coffman conditions hold at the same moment.',
    'zh-TW': '讓兩個執行緒以相反順序取兩把鎖，看它們死結，並觀察四個 Coffman 條件如何同時成立。',
  },
  tags: [
    'deadlock',
    'coffman',
    'mutual exclusion',
    'hold and wait',
    'no preemption',
    'circular wait',
    'lock ordering',
    '死結',
  ],
  prerequisites: ['semaphores'],
  references: [
    'Coffman, Elphick, Shoshani — System Deadlocks (ACM Computing Surveys, 1971)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 32 (Common Concurrency Problems)',
  ],
};

export default meta;
