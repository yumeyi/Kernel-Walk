import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'interrupts',
  chapter: 'hardware',
  order: 20,
  type: 'step',
  level: 2,
  title: { en: 'Interrupts, Traps and Exceptions', 'zh-TW': '中斷、trap 與例外' },
  summary: {
    en: 'Follow a key press, a system call, a divide-by-zero and nested interrupts through the vector table, the kernel stack and back.',
    'zh-TW':
      '跟著一次按鍵、一個系統呼叫、一次除以零和巢狀中斷，走過中斷向量表、kernel stack，再回到原處。',
  },
  tags: ['interrupt', 'trap', 'exception', 'IRQ', 'vector table', 'system call', '中斷', '例外'],
  prerequisites: ['system-organization'],
  references: [
    'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, ch. 6 (Interrupt and Exception Handling)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
