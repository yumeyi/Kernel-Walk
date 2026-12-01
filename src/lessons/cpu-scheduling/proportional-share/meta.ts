import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'proportional-share',
  chapter: 'cpu-scheduling',
  order: 50,
  type: 'sim',
  level: 2,
  title: { en: 'Proportional-Share Scheduling', 'zh-TW': '比例分享排程' },
  summary: {
    en: 'Compare randomized lottery tickets, deterministic stride scheduling, and two-level fair-share groups over short and long runs.',
    'zh-TW': '比較隨機樂透排程、確定性步幅排程與兩層式公平分享群組在短期與長期的 CPU 分配表現。',
  },
  tags: [
    'proportional share',
    'lottery',
    'stride',
    'fair-share',
    'tickets',
    'scheduling',
    '樂透排程',
    '步幅排程',
  ],
  prerequisites: ['cpu-scheduler'],
  references: [
    'Waldspurger & Weihl — “Lottery Scheduling” (OSDI 1994) & “Stride Scheduling” (MIT LCS TM-528, 1995)',
    'Kay & Lauder — “A Fair Share Scheduler” (CACM 1988)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 9 (Scheduling: Proportional Share)',
  ],
};

export default meta;
