import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'api-vs-syscall',
  chapter: 'kernel-interface',
  order: 50,
  type: 'sim',
  level: 1,
  title: { en: 'API, Libraries and System Calls', 'zh-TW': 'API、函式庫與系統呼叫' },
  summary: {
    en: 'Pick a library function — printf, malloc, abs, fopen, time, sleep — and see, strace-style, which system calls it really triggers: sometimes one, sometimes several, sometimes none.',
    'zh-TW':
      '挑選一個函式庫函式（printf、malloc、abs、fopen、time、sleep），用 strace 的風格看它實際觸發哪些系統呼叫：有時一個、有時好幾個、有時一個也沒有。',
  },
  tags: [
    'API',
    'libc',
    'system call',
    'strace',
    'malloc',
    'brk',
    'mmap',
    'vDSO',
    'buffering',
    'POSIX',
    'API 與系統呼叫',
  ],
  prerequisites: ['system-call-path', 'syscall-parameters'],
  references: [
    'Linux man-pages — malloc(3) (M_MMAP_THRESHOLD), stdio(3), vdso(7), strace(1); glibc 2.35 behavior on x86-64',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
