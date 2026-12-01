import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'deadlock-prevention',
  chapter: 'deadlocks',
  order: 30,
  type: 'explorer',
  level: 2,
  title: { en: 'Deadlock Prevention', 'zh-TW': '死結預防' },
  summary: {
    en: 'Break one of the four conditions by design: see what each technique costs, and watch a global lock order remove every cycle from the lock graph.',
    'zh-TW':
      '在設計時就打破四個條件之一：了解每種技巧的代價，並看全域的鎖順序如何消除鎖圖中的所有環。',
  },
  tags: [
    'deadlock prevention',
    'lock ordering',
    'hold and wait',
    'preemption',
    'lockdep',
    '死結預防',
    '鎖順序',
  ],
  prerequisites: ['deadlock-conditions'],
  references: [
    'Linux kernel documentation — Runtime locking correctness validator (lockdep)',
    'Coffman, Elphick, Shoshani — System Deadlocks (ACM Computing Surveys, 1971)',
  ],
};

export default meta;
