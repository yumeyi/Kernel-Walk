import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'scheduler-case-studies',
  chapter: 'cpu-scheduling',
  order: 110,
  type: 'explorer',
  level: 2,
  title: { en: 'Case Studies: Windows & Solaris', 'zh-TW': '排程實例：Windows 與 Solaris' },
  summary: {
    en: 'Explore Windows’ 32-level priority bands with I/O boosts and quantum decay alongside Solaris’s scheduling classes and Time-Sharing dispatch table.',
    'zh-TW':
      '探索 Windows 的 32 級優先權帶與 I/O 提升／配額衰減機制，以及 Solaris 的排程類別與分時派送表。',
  },
  tags: [
    'Windows',
    'Solaris',
    'priority boost',
    'dispatch table',
    'time-sharing',
    'real-time',
    '排程實例',
  ],
  prerequisites: ['cpu-scheduler', 'linux-cfs'],
  references: [
    'Yosifovich, Ionescu, Russinovich, Solomon — Windows Internals, 7th ed., Part 1, ch. 4 (Threads)',
    'McDougall, Mauro — Solaris Internals: Solaris 10 and OpenSolaris Kernel Architecture, 2nd ed. (Prentice Hall, 2006)',
  ],
};

export default meta;
