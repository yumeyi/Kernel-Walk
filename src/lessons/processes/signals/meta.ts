import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'signals',
  chapter: 'processes',
  order: 60,
  type: 'step',
  level: 2,
  title: { en: 'Signals', 'zh-TW': '訊號' },
  summary: {
    en: 'Send SIGINT, SIGUSR1 and SIGKILL to a process and see default actions, custom handlers, blocked (pending) signals and why SIGKILL cannot be caught.',
    'zh-TW':
      '對行程送出 SIGINT、SIGUSR1 與 SIGKILL，看預設動作、自訂處理常式、被遮蔽（待處理）的訊號，以及為什麼 SIGKILL 無法被捕捉。',
  },
  tags: [
    'signal',
    'SIGINT',
    'SIGTERM',
    'SIGKILL',
    'SIGSEGV',
    'SIGCHLD',
    'sigaction',
    'signal mask',
    'pending',
    'kill',
    'signals',
  ],
  prerequisites: ['process-lifecycle'],
  references: [
    'POSIX.1-2017 — <signal.h>, sigaction(3p), sigprocmask(3p); Linux man-pages — signal(7)',
  ],
};

export default meta;
