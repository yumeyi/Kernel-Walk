import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'what-is-an-os',
  chapter: 'overview',
  order: 10,
  type: 'explorer',
  level: 1,
  title: { en: 'What Is an Operating System?', 'zh-TW': '什麼是作業系統' },
  summary: {
    en: 'Click through the layers between a user and the hardware, and look at the operating system as a resource allocator, a control program and an abstraction layer.',
    'zh-TW': '點選使用者與硬體之間的各層，並從資源配置者、控制程式與抽象層三個角度認識作業系統。',
  },
  tags: [
    'operating system',
    'kernel',
    'resource allocator',
    'abstraction',
    'layers',
    '作業系統',
    '核心',
  ],
  prerequisites: [],
  references: [
    'Ritchie, Thompson — The UNIX Time-Sharing System, CACM 17(7), 1974',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 2 (Introduction)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
