import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A program is compiled assuming it is loaded at address 1000, but the OS loads it at 2000. With compile-time binding, what happens?',
      'zh-TW':
        '某程式編譯時假設會載入在位址 1000，但作業系統把它載入在 2000。若是編譯時期綁定，會發生什麼事？',
    },
    options: [
      {
        en: 'It runs correctly; the loader adjusts the addresses',
        'zh-TW': '正確執行；載入器會調整位址',
      },
      {
        en: 'It uses wrong addresses and must be recompiled',
        'zh-TW': '使用了錯誤的位址，必須重新編譯',
      },
      { en: 'The MMU corrects it automatically', 'zh-TW': 'MMU 會自動修正' },
      {
        en: 'The OS moves it back to 1000 while it runs',
        'zh-TW': '作業系統在執行中把它搬回 1000',
      },
    ],
    answer: 1,
    explanation: {
      en: 'Absolute addresses are fixed in the code at compile time, so they are only right at the assumed start address (firmware linked to fixed addresses works this way).',
      'zh-TW':
        '絕對位址在編譯時就寫死在程式碼裡，所以只有在假設的起始位址才是對的（連結到固定位址的韌體就是這樣）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which binding time allows the OS to move a running process to a different part of memory?',
      'zh-TW': '哪一種綁定時期，才允許作業系統把執行中的行程搬到記憶體的另一處？',
    },
    options: [
      { en: 'Compile time', 'zh-TW': '編譯時期' },
      { en: 'Load time', 'zh-TW': '載入時期' },
      { en: 'Execution time', 'zh-TW': '執行時期' },
      { en: 'All three', 'zh-TW': '三種都可以' },
    ],
    answer: 2,
    explanation: {
      en: 'With execution-time binding the image still holds logical addresses and the MMU (memory-management unit) adds the base on every access, so moving the process means copying it and changing the base register. After load-time binding the image holds physical addresses, so a move needs a reload.',
      'zh-TW':
        '執行時期綁定下，映像裡仍是邏輯位址，MMU（memory-management unit，記憶體管理單元）每次存取都加上 base，所以搬移行程只要複製它並改 base 暫存器（register）。載入時期綁定之後，映像裡是實體位址，搬移就得重新載入。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Relocatable code has the operand +14. The loader places the module at 3000 (load-time binding). What number does the instruction in memory contain?',
      'zh-TW':
        '可重定位的程式碼，運算元是 +14。載入器（loader）把模組放在 3000（載入時期綁定）。記憶體中的指令裡放的是什麼數字？',
    },
    answer: 3014,
    explanation: {
      en: 'The loader adds the start address to every relocatable field: 3000 + 14 = 3014.',
      'zh-TW': '載入器把起始位址加到每個可重定位的欄位：3000 + 14 = 3014。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which binding time needs special hardware support?',
      'zh-TW': '哪一種綁定時期需要特殊硬體支援？',
    },
    options: [
      { en: 'Execution-time binding', 'zh-TW': '執行時期綁定' },
      { en: 'Load-time binding', 'zh-TW': '載入時期綁定' },
      { en: 'Compile-time binding', 'zh-TW': '編譯時期綁定' },
      { en: 'None of them', 'zh-TW': '都不需要' },
    ],
    answer: 0,
    explanation: {
      en: 'Only execution-time binding delays the translation to run time, so hardware must perform it on every reference.',
      'zh-TW': '只有執行時期綁定把轉換延後到執行時，所以硬體必須在每次參照時完成它。',
    },
  },
];

export default quiz;
