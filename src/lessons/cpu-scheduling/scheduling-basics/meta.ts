import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'scheduling-basics',
  chapter: 'cpu-scheduling',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'Scheduling Basics', 'zh-TW': '排程基本概念' },
  summary: {
    en: 'Explore the CPU–I/O burst cycle, the four moments when the scheduler may run, and how waiting, response and turnaround time are measured.',
    'zh-TW':
      '探索 CPU–I/O burst cycle、排程器可能被喚起的四個時間點，以及等待、回應與周轉時間如何量測。',
  },
  tags: ['scheduling', 'burst', 'preemptive', 'dispatcher', 'metrics', '排程', '搶占'],
  prerequisites: ['process-states'],
  references: [
    'Linux man-pages — sched(7) (overview of CPU scheduling)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 7 (Scheduling: Introduction)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
