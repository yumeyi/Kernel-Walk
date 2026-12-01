import type { LessonMeta } from '@/lessons/types';

const meta: LessonMeta = {
  id: 'linking-loading',
  chapter: 'memory-basics',
  order: 30,
  type: 'step',
  level: 2,
  title: { en: 'Linking and Loading', 'zh-TW': '連結與載入' },
  summary: {
    en: 'Follow a program from source to a running process: static linking copies library code into every program, dynamic linking shares one copy and resolves calls lazily through the PLT and GOT, and dlopen loads code on demand.',
    'zh-TW':
      '跟著程式從原始碼走到執行中的行程：靜態連結把函式庫程式碼複製進每個程式，動態連結只共用一份並透過 PLT 與 GOT 延遲解析呼叫，dlopen 則在需要時才載入程式碼。',
  },
  tags: [
    'linking',
    'loading',
    'static linking',
    'dynamic linking',
    'shared library',
    'PLT',
    'GOT',
    'dlopen',
    '連結',
    '載入',
    '共享函式庫',
  ],
  prerequisites: ['address-binding'],
  references: [
    'System V ABI (x86-64) — Dynamic Linking, Procedure Linkage Table; ld.so(8), dlopen(3)',
    'Levine — Linkers and Loaders (2000), ch. 6, 7, 9 and 10',
    'Silberschatz, Galvin, Gagne — Operating System Concepts, 10th ed.',
  ],
};

export default meta;
