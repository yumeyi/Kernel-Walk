import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'hardware-multithreading',
  chapter: 'cpu-scheduling',
  order: 80,
  type: 'sim',
  level: 3,
  title: { en: 'Hardware Multithreading & SMT', 'zh-TW': '硬體多執行緒與 SMT' },
  summary: {
    en: 'Watch how coarse-grained, fine-grained, and simultaneous multithreading (SMT) hide memory stalls — and why the OS sees two logical CPUs.',
    'zh-TW':
      '觀察粗粒度、細粒度與同時多執行緒（SMT）如何填補記憶體停頓週期，並理解作業系統如何將它們視為兩顆邏輯 CPU。',
  },
  tags: [
    'hardware multithreading',
    'SMT',
    'Hyper-Threading',
    'memory stall',
    'coarse-grained',
    'fine-grained',
    'IPC',
    '硬體多執行緒',
    '同時多執行緒',
  ],
  prerequisites: ['multiprocessor-scheduling', 'storage-hierarchy'],
  references: [
    'Hennessy, Patterson — Computer Architecture: A Quantitative Approach, 6th ed., §3.11 (Multithreading)',
  ],
};

export default meta;
