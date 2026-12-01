import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'system-call-path',
  chapter: 'kernel-interface',
  order: 30,
  type: 'step',
  level: 2,
  title: { en: 'The System-Call Path', 'zh-TW': '系統呼叫的執行路徑' },
  summary: {
    en: 'Follow printf() down through libc, the write() wrapper, the syscall instruction, the kernel’s system-call table and the handler, with the x86-64 Linux registers shown at every step — and what happens when the call fails.',
    'zh-TW':
      '跟著 printf() 一路經過 libc、write() wrapper、syscall 指令、核心的系統呼叫表與處理常式，每一步都顯示 x86-64 Linux 的暫存器，並看呼叫失敗時會發生什麼。',
  },
  tags: [
    'system call',
    'syscall',
    'libc',
    'write',
    'x86-64',
    'ABI',
    'errno',
    'syscall table',
    '系統呼叫',
  ],
  prerequisites: ['dual-mode'],
  references: [
    'Linux man-pages — syscall(2), syscalls(2), write(2), errno(3); System V AMD64 ABI, Appendix A (kernel interface); Linux kernel documentation — Page Table Isolation (PTI), arch/x86/pti',
  ],
};

export default meta;
