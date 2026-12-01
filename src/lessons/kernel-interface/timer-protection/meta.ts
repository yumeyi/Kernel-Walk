import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'timer-protection',
  chapter: 'kernel-interface',
  order: 20,
  type: 'sim',
  level: 1,
  title: { en: 'The Timer and CPU Protection', 'zh-TW': '計時器與 CPU 保護' },
  summary: {
    en: 'A program stuck in an infinite loop: see how it hogs the CPU without a timer, how a timer interrupt takes the CPU back, and why setting the timer must be a privileged instruction.',
    'zh-TW':
      '一個陷入無窮迴圈的程式：看沒有計時器時它如何霸占 CPU、計時器中斷如何把 CPU 搶回來，以及為什麼設定計時器必須是特權指令。',
  },
  tags: [
    'timer',
    'timer interrupt',
    'CPU protection',
    'infinite loop',
    'time slice',
    'preemption',
    'privileged instruction',
    '計時器',
    '搶占',
  ],
  prerequisites: ['dual-mode'],
  references: [
    'Linux kernel documentation — timers/no_hz (NO_HZ: Reducing Scheduling-Clock Ticks)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, §6.3 (Problem #2: Switching Between Processes)',
  ],
};

export default meta;
