import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'classic' },
    prompt: {
      en: 'Page size 1 KB, page 2 is in frame 6. What physical address does logical address 2348 (page 2, offset 300) map to?',
      'zh-TW':
        'page size 1 KB，page（分頁）2 位於 frame（頁框）6。邏輯位址 2348（page 2、位移 300）映射到哪個實體位址？',
    },
    answer: 6444,
    explanation: {
      en: '2348 = 2 × 1024 + 300. Physical = 6 × 1024 + 300 = 6444. Load the first preset and step through it.',
      'zh-TW':
        '2348 = 2 × 1024 + 300。實體位址 = 6 × 1024 + 300 = 6444。載入第一個範例並逐步執行就能看到。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A 16-bit logical address with 1 KB pages. How many entries does a single-level page table need?',
      'zh-TW': '16 位元的邏輯位址、1 KB page。單層 page table（頁表）需要幾個項目？',
    },
    answer: 64,
    explanation: {
      en: '1 KB = 2¹⁰ bytes, so the offset has 10 bits and the page number has 16 − 10 = 6 bits: 2⁶ = 64 entries.',
      'zh-TW':
        '1 KB = 2¹⁰ 位元組，位移有 10 位元，page number 有 16 − 10 = 6 位元：2⁶ = 64 個項目。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What happens to the offset bits during translation?',
      'zh-TW': '轉換過程中，位移（offset）位元會怎麼處理？',
    },
    options: [
      {
        en: 'They are copied unchanged into the physical address',
        'zh-TW': '原封不動複製到實體位址',
      },
      {
        en: 'They are looked up in the page table along with the page number',
        'zh-TW': '它們和 page number 一起拿去查 page table',
      },
      { en: 'They are replaced by the frame number', 'zh-TW': '被 frame number 取代' },
    ],
    answer: 0,
    explanation: {
      en: 'Pages and frames have the same size, so a byte keeps its position inside the page. Only the page number is replaced by a frame number.',
      'zh-TW':
        'page 與 frame 一樣大，所以位元組在 page 內的位置不變。被取代的只有 page number，換成 frame number。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does paging avoid external fragmentation?',
      'zh-TW': '為什麼 paging（分頁）不會有外部碎片（external fragmentation）？',
    },
    options: [
      {
        en: 'Any free frame can hold any page, because pages and frames have the same fixed size',
        'zh-TW': 'page 與 frame 大小固定且相同，任何空閒 frame 都能放任何 page',
      },
      {
        en: 'The OS compacts memory in the background whenever free frames become scattered',
        'zh-TW': '每當空閒 frame 變得分散時，作業系統就會在背景自動緊縮記憶體',
      },
      { en: 'Paging wastes no memory at all', 'zh-TW': 'paging 完全不浪費記憶體' },
    ],
    answer: 0,
    explanation: {
      en: 'Frames need not be contiguous. The cost is internal fragmentation: on average half of a process’s last page is wasted.',
      'zh-TW':
        'frame 不需要連續。代價是內部碎片（internal fragmentation）：平均而言行程最後一個 page 有一半被浪費。',
    },
  },
];

export default quiz;
