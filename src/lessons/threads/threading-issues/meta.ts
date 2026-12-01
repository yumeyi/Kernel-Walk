import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'threading-issues',
  chapter: 'threads',
  order: 60,
  type: 'step',
  level: 2,
  title: { en: 'Threading Issues', 'zh-TW': '執行緒議題' },
  summary: {
    en: 'What fork() and exec() do in a multithreaded process, why asynchronous cancellation is dangerous, which thread receives a signal, and what thread-local storage fixes.',
    'zh-TW':
      '多執行緒行程中 fork() 與 exec() 的行為、為什麼非同步取消很危險、訊號會送給哪個執行緒，以及執行緒區域儲存解決了什麼問題。',
  },
  tags: [
    'fork',
    'exec',
    'cancellation',
    'signal',
    'TLS',
    'thread-local',
    'scheduler activations',
    '執行緒',
    '取消',
    '訊號',
  ],
  prerequisites: ['pthreads', 'signals'],
  references: [
    'POSIX.1-2017 — fork(3p), pthread_cancel(3p), pthread_sigmask(3p), pthread_kill(3p); ISO C11 _Thread_local; Anderson et al., “Scheduler Activations”, 1992',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
