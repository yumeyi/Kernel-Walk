import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'trap-and-emulate',
  chapter: 'virtualization',
  order: 20,
  type: 'step',
  level: 2,
  title: {
    en: 'Trap-and-Emulate and Binary Translation',
    'zh-TW': 'Trap-and-emulate 與二進位翻譯',
  },
  summary: {
    en: 'Run a guest kernel in user mode, catch its privileged instructions in the hypervisor and emulate them — then see why x86 broke this before hardware support, and how binary translation fixed it without hardware help.',
    'zh-TW':
      '讓客體核心在使用者模式執行，由 hypervisor 攔截它的特權指令並模擬——再看在硬體支援出現之前，x86 為何打破這個做法，以及二進位翻譯如何在沒有硬體協助下解決。',
  },
  tags: [
    'trap-and-emulate',
    'binary translation',
    'privileged instruction',
    'sensitive instruction',
    'Popek-Goldberg',
    'virtualization',
    '虛擬化',
    '特權指令',
  ],
  prerequisites: ['vm-concepts', 'dual-mode'],
  references: [
    'Popek & Goldberg — Formal Requirements for Virtualizable Third Generation Architectures (CACM, 1974); Adams & Agesen — A Comparison of Software and Hardware Techniques for x86 Virtualization (ASPLOS 2006)',
  ],
};

export default meta;
