import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'address-binding',
  chapter: 'memory-basics',
  order: 20,
  type: 'explorer',
  level: 1,
  title: { en: 'Address Binding', 'zh-TW': '位址綁定' },
  summary: {
    en: 'Follow one instruction from source code to the CPU and see what address it holds at each stage when binding happens at compile time, load time or execution time.',
    'zh-TW':
      '追蹤一道指令從原始碼到 CPU 的旅程，看在編譯時期、載入時期與執行時期綁定下，每個階段它帶著什麼位址。',
  },
  tags: [
    'address binding',
    'relocation',
    'compile time',
    'load time',
    'execution time',
    'relocatable code',
    '位址綁定',
    '重定位',
    '執行時期綁定',
  ],
  prerequisites: ['address-spaces'],
  references: [
    'Tool Interface Standard — Executable and Linking Format (ELF) Specification, v1.2 (relocation)',
    'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 15 (Mechanism: Address Translation)',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
