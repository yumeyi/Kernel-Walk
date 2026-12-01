import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'mode.label': 'When is the address bound?',
    'mode.compile': 'Compile time',
    'mode.load': 'Load time',
    'mode.exec': 'Execution time',
    'base.label': 'The process is loaded at address',
    'diagram.label':
      'One instruction, LOAD x, shown as source code, in the object file, in the memory image and as the address the CPU uses.',
    'diagram.bound': 'binding happens here',
    'arrow.compile': 'compile + link',
    'arrow.load': 'load',
    'arrow.run': 'run',
    'detail.hint': 'Select a box to see what the instruction looks like there and why.',
    'detail.value': 'In this box:',
    'status.ok': 'The CPU reaches x at {a}: correct.',
    'status.bad':
      'The CPU reaches {a}, but x is at {actual}: wrong! Compile-time code only works at the address it was compiled for.',
    'panel.tour': 'Questions',
    'panel.compare': 'Compare',
    'tour.intro': 'Pick a question; the diagram shows the answer.',
    'cmp.aspect': 'Aspect',
    'cmp.who': 'Who binds',
    'cmp.movable': 'Can the process move while it runs?',
    'cmp.hardware': 'Special hardware',
    'cmp.recompile': 'Recompile when the start address changes?',
    'cmp.compile': 'Compile time',
    'cmp.load': 'Load time',
    'cmp.exec': 'Execution time',
  },
  'zh-TW': {
    'mode.label': '位址在何時綁定？',
    'mode.compile': '編譯時期',
    'mode.load': '載入時期',
    'mode.exec': '執行時期',
    'base.label': '行程被載入的位址',
    'diagram.label':
      '一道指令 LOAD x，在原始碼、目的檔、記憶體映像，以及 CPU 所使用的位址中各自的樣子。',
    'diagram.bound': '綁定發生在這裡',
    'arrow.compile': '編譯＋連結',
    'arrow.load': '載入',
    'arrow.run': '執行',
    'detail.hint': '選取一個方塊，看這道指令在那裡長什麼樣子，以及為什麼。',
    'detail.value': '這個方塊中的內容：',
    'status.ok': 'CPU 在 {a} 找到 x：正確。',
    'status.bad':
      'CPU 去了 {a}，但 x 在 {actual}：錯誤！編譯時期綁定的程式碼只在它被編譯時假設的位址才能正確執行。',
    'panel.tour': '問題',
    'panel.compare': '比較',
    'tour.intro': '選一個問題，圖會顯示答案。',
    'cmp.aspect': '項目',
    'cmp.who': '由誰綁定',
    'cmp.movable': '行程執行中能搬移嗎？',
    'cmp.hardware': '需要特殊硬體嗎？',
    'cmp.recompile': '起始位址改變時要重新編譯嗎？',
    'cmp.compile': '編譯時期',
    'cmp.load': '載入時期',
    'cmp.exec': '執行時期',
  },
});

export type StringKey = keyof (typeof strings)['en'];
