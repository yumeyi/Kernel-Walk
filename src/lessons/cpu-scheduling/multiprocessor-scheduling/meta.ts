import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'multiprocessor-scheduling',
  chapter: 'cpu-scheduling',
  order: 70,
  type: 'sim',
  level: 2,
  title: { en: 'Multiprocessor Scheduling', 'zh-TW': '多處理器排程' },
  summary: {
    en: 'Compare common vs per-core ready queues, soft vs hard affinity, push/pull load balancing, NUMA memory locality, and heterogeneous big.LITTLE cores.',
    'zh-TW':
      '比較共用與每核佇列、軟／硬親和性、推送式／拉取式負載平衡、NUMA 記憶體區域性與 big.LITTLE 異質核心排程。',
  },
  tags: [
    'multiprocessor',
    'affinity',
    'load balancing',
    'NUMA',
    'big.LITTLE',
    'SQMS',
    'MQMS',
    '多處理器',
    '親和性',
  ],
  prerequisites: ['cpu-scheduler', 'multiprocessor-architecture'],
  references: [
    'Linux kernel documentation — scheduler/sched-domains (Scheduler Domains)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 10 (Multiprocessor Scheduling)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
