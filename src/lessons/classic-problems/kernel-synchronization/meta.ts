import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'kernel-synchronization',
  chapter: 'classic-problems',
  order: 50,
  type: 'explorer',
  level: 3,
  title: { en: 'Synchronization in the Kernel', 'zh-TW': '核心中的同步' },
  summary: {
    en: 'Walk through how real kernels build on the basic tools: Linux spinlocks and preemption, the futex fast and slow paths, RCU, and Windows dispatcher objects — and pick the right one for each context.',
    'zh-TW':
      '逐步看真實核心如何運用基本工具：Linux 的自旋鎖與搶占、futex 的快慢路徑、RCU，以及 Windows 的派送器物件，並學會依執行情境挑選合適的機制。',
  },
  tags: [
    'spinlock',
    'preempt_disable',
    'futex',
    'RCU',
    'dispatcher object',
    'kernel',
    'Linux',
    'Windows',
    '核心',
    '自旋鎖',
  ],
  prerequisites: ['mutex-spinlock', 'semaphores'],
  references: [
    'Linux kernel documentation — Documentation/locking/ (spinlocks, locktypes), Documentation/RCU/whatisRCU.rst',
    'futex(2) and futex(7) Linux manual pages; Ulrich Drepper — Futexes Are Tricky (2011)',
    'Microsoft Learn — Dispatcher Objects; Spin Locks (Windows Driver Kit documentation)',
  ],
};

export default meta;
