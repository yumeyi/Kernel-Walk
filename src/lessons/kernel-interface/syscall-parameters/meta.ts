import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'syscall-parameters',
  chapter: 'kernel-interface',
  order: 40,
  type: 'explorer',
  level: 1,
  title: { en: 'Parameter Passing and Kinds of System Calls', 'zh-TW': '參數傳遞與系統呼叫分類' },
  summary: {
    en: 'Compare the three ways to pass parameters to the kernel — registers, a memory block, the stack — and browse the six categories of system calls with POSIX and Win32 examples.',
    'zh-TW':
      '比較把參數傳給核心的三種方式（暫存器、記憶體區塊、stack），並瀏覽六類系統呼叫及其 POSIX 與 Win32 範例。',
  },
  tags: [
    'system call',
    'parameters',
    'registers',
    'ioctl',
    'POSIX',
    'Win32',
    'process control',
    'file management',
    '系統呼叫',
    '參數傳遞',
  ],
  prerequisites: ['system-call-path'],
  references: [
    'Linux man-pages — syscall(2) (per-architecture register conventions); Microsoft Learn — Windows API index',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
