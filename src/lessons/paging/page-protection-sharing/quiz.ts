import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Process A has a page-table length register of 3 and accesses page 5. What happens?',
      'zh-TW':
        '行程 A 的 page table（頁表）長度暫存器（register）是 3，卻存取 page（分頁）5。會發生什麼事？',
    },
    options: [
      {
        en: 'An addressing error, raised before any page table entry is read',
        'zh-TW': '位址錯誤，讀任何 page-table entry 之前就發出',
      },
      {
        en: 'The valid bit of entry 5 is checked, and the page is loaded if it is invalid',
        'zh-TW': '先檢查第 5 項的有效位元，無效就把該 page 載入',
      },
      { en: 'The access succeeds in frame 5', 'zh-TW': '存取成功，落在 frame 5' },
    ],
    answer: 0,
    explanation: {
      en: 'The PTLR (page-table length register) marks how many entries are in use, so a small process does not need a full-size table. Page 5 ≥ 3 is out of range. Try the second preset.',
      'zh-TW':
        'PTLR（page-table length register，頁表長度暫存器）標示 page table 有幾項在使用，所以小行程不需要完整大小的 page table。page 5 ≥ 3 就是超出範圍。可以載入第二個範例試試。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A page is valid and mapped read-only (r--). The process writes to it. Which trap is raised?',
      'zh-TW': '某 page 有效且唯讀（r--），行程寫入該 page。會發出哪種 trap（陷阱）？',
    },
    options: [
      { en: 'A protection fault', 'zh-TW': '保護錯誤' },
      {
        en: 'A page fault because the valid bit is 0',
        'zh-TW': '因有效位元為 0 而發生的 page fault',
      },
      { en: 'None: the write is silently ignored', 'zh-TW': '沒有：寫入被默默忽略' },
    ],
    answer: 0,
    explanation: {
      en: 'The valid bit is 1, so the entry is used; but the write permission is missing. The hardware traps and the OS decides what to do (usually it terminates the process).',
      'zh-TW':
        '有效位元（valid bit）是 1，所以會使用該項目；但缺少寫入權限。硬體陷入核心，由作業系統決定如何處理（通常終止行程）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can many processes share one physical copy of an editor’s code?',
      'zh-TW': '為什麼許多行程可以共用同一份編輯器程式碼的實體副本？',
    },
    options: [
      {
        en: 'The code is never modified, so every process can map the same frames read-only',
        'zh-TW': '程式碼不會被修改，所以每個行程都能以唯讀方式映射同一批 frame',
      },
      {
        en: 'The OS copies the code into each process on every context switch',
        'zh-TW': '作業系統在每次 context switch 時，都把程式碼複製到目前執行的行程中',
      },
      {
        en: 'Page tables cannot map the same frame twice',
        'zh-TW': 'page table 不能把同一個 frame 映射兩次',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Each process has its own page table, and several tables may point to the same frame. Per-process data goes in separate private frames, as in the first preset.',
      'zh-TW':
        '每個行程有自己的 page table，多張 page table 可以指向同一個 frame（頁框）。各行程的私有資料則放在不同的 frame，如第一個範例。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'With 256-byte pages, process B’s page 1 is in frame 6. What physical address does B’s logical address 300 map to?',
      'zh-TW':
        'page size 256 位元組，行程 B 的 page 1 在 frame 6。B 的邏輯位址 300 映射到哪個實體位址？',
    },
    answer: 1580,
    explanation: {
      en: '300 = 1 × 256 + 44, so the physical address is 6 × 256 + 44 = 1580.',
      'zh-TW': '300 = 1 × 256 + 44，所以實體位址 = 6 × 256 + 44 = 1580。',
    },
  },
];

export default quiz;
