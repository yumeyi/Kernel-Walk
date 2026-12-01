import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'real-time-scheduling',
  chapter: 'cpu-scheduling',
  order: 90,
  type: 'sim',
  level: 2,
  title: { en: 'Real-Time CPU Scheduling', 'zh-TW': '即時 CPU 排程' },
  summary: {
    en: 'Compare Rate-Monotonic and Earliest-Deadline-First scheduling on periodic tasks, check schedulability bounds, and inspect event latency.',
    'zh-TW':
      '比較速率單調（RM）與最早截止時間優先（EDF）在週期性任務上的表現、可排程性上限與事件延遲。',
  },
  tags: [
    'real-time',
    'rate-monotonic',
    'EDF',
    'deadline',
    'SCHED_FIFO',
    'SCHED_RR',
    'interrupt latency',
    '即時排程',
  ],
  prerequisites: ['cpu-scheduler', 'interrupts'],
  references: [
    'Liu & Layland — “Scheduling Algorithms for Multiprogramming in a Hard-Real-Time Environment” (JACM 1973)',
    'POSIX.1-2017 — sched_setscheduler(3p), SCHED_FIFO, SCHED_RR',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
