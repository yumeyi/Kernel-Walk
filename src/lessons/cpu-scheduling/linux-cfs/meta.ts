import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'linux-cfs',
  chapter: 'cpu-scheduling',
  order: 100,
  type: 'sim',
  level: 3,
  title: { en: 'Linux CFS & EEVDF', 'zh-TW': 'Linux CFS 與 EEVDF' },
  summary: {
    en: 'Trace virtual runtime, nice weights, and the sorted runqueue in Linux CFS (2.6.23–6.5), then see how EEVDF (6.6+) adds eligibility and virtual deadlines.',
    'zh-TW':
      '追蹤 Linux CFS（2.6.23–6.5）的虛擬執行時間、nice 權重與排序過的就緒佇列，並看 EEVDF（6.6 起）如何加入合格性與虛擬截止時間。',
  },
  tags: [
    'Linux',
    'CFS',
    'EEVDF',
    'vruntime',
    'nice',
    'red-black tree',
    'virtual deadline',
    'Linux 排程',
  ],
  prerequisites: ['proportional-share', 'quantum-tradeoff'],
  references: [
    'Stoica, Abdel-Wahab — Earliest Eligible Virtual Deadline First: A Flexible and Accurate Mechanism for Proportional Share Resource Allocation (technical report, Old Dominion University, 1995)',
    'Linux kernel documentation — scheduler/sched-design-CFS.rst (CFS, 2.6.23–6.5) and scheduler/sched-eevdf.rst (EEVDF, 6.6+); kernel/sched/fair.c',
  ],
};

export default meta;
