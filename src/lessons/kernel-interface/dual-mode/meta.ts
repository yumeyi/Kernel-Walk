import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'dual-mode',
  chapter: 'kernel-interface',
  order: 10,
  type: 'step',
  level: 1,
  title: { en: 'Dual-Mode Operation and Privilege Levels', 'zh-TW': '雙模式與特權等級' },
  summary: {
    en: 'Watch the CPU’s mode bit (x86 ring 0 vs ring 3) change on a system call and on an interrupt, and see what happens when a user program tries a privileged instruction.',
    'zh-TW':
      '觀察 CPU 的模式位元（x86 的 ring 0 與 ring 3）如何隨系統呼叫與中斷改變，並看使用者程式嘗試執行特權指令時會發生什麼事。',
  },
  tags: [
    'dual mode',
    'user mode',
    'kernel mode',
    'privileged instruction',
    'protection ring',
    'trap',
    'mode bit',
    '特權指令',
    '核心模式',
  ],
  prerequisites: ['what-is-an-os', 'interrupts'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, ch. 5 (Protection); Arpaci-Dusseau — OSTEP ch. 6 (Limited Direct Execution)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
