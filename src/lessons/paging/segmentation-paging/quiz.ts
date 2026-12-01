import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'The selector 0x2B = 0010 1011 in binary. Which descriptor-table index does it select? (bits 3–15)',
      'zh-TW': '選擇子 0x2B 的二進位是 0010 1011。它選出描述子表的哪個索引？（位元 3–15）',
    },
    answer: 5,
    explanation: {
      en: '0x2B >> 3 = 5. The low three bits are 011: TI (table indicator) = 0 (GDT, global descriptor table) and RPL (requested privilege level) = 3 (user mode).',
      'zh-TW':
        '0x2B >> 3 = 5。低三位元是 011：TI（table indicator，表格指示位元）= 0（GDT，global descriptor table，全域描述子表）、RPL（requested privilege level，請求特權等級）= 3（使用者模式）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A segment has base 4096 and the logical offset is 100. What is the linear address (decimal)?',
      'zh-TW':
        '某個 segment（段）的基底是 4096，邏輯位移（offset）是 100。線性位址是多少？（十進位）',
    },
    answer: 4196,
    explanation: {
      en: 'Linear address = base + offset = 4096 + 100 = 4196. Paging then translates this value.',
      'zh-TW': '線性位址 = 基底 + 位移 = 4096 + 100 = 4196。接著由 paging（分頁）翻譯這個值。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can an operating system use a “flat” model with segment base 0 and limit 4 GB?',
      'zh-TW': '為什麼作業系統可以使用基底 0、界限 4 GB 的「平坦」模型？',
    },
    options: [
      {
        en: 'The CPU skips the segmentation unit whenever the limit is 4 GB',
        'zh-TW': '只要界限是 4 GB，CPU 就會略過 segmentation 單元',
      },
      { en: 'Paging does not need a linear address', 'zh-TW': 'paging 不需要線性位址' },
      {
        en: 'The linear address then equals the offset, leaving the real work to paging',
        'zh-TW': '線性位址就等於位移，把實際工作留給 paging',
      },
    ],
    answer: 2,
    explanation: {
      en: 'In protected mode the segmentation unit always runs, but with base 0 and the largest limit it passes every address through unchanged (see the Flat model scenario), so the linear address equals the offset and paging does the real work.',
      'zh-TW':
        '保護模式下 segmentation（分段）單元一定會運作，但基底 0 加上最大界限之後，位址會原封不動地通過（見「平坦模型」情境），所以線性位址等於位移，實際工作由 paging 負責。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'An offset above the segment limit is detected…',
      'zh-TW': '位移超過 segment 的界限，會在哪裡被偵測到？',
    },
    options: [
      { en: 'by the paging unit, as a page fault', 'zh-TW': '由 paging 單元偵測，成為 page fault' },
      {
        en: 'by the segmentation unit, before paging is used',
        'zh-TW': '由 segmentation 單元偵測，在用到 paging 之前',
      },
      {
        en: 'by the TLB, which stores each segment’s limit with the translation',
        'zh-TW': '由 TLB 偵測，TLB 會把每個 segment 的界限和轉換一起存起來',
      },
    ],
    answer: 1,
    explanation: {
      en: 'The limit check belongs to the segmentation unit and raises #GP; only a linear address that passed it reaches the paging unit.',
      'zh-TW':
        '界限檢查屬於 segmentation 單元，發出 #GP；只有通過檢查的線性位址才會進入 paging 單元。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Ignoring the TLB (translation look-aside buffer) and the descriptor cache, how many memory accesses does one data read need with a two-level page table, counting the GDT read?',
      'zh-TW':
        '不考慮 TLB（translation look-aside buffer，轉譯後備緩衝區）與描述子快取，兩層 page table（頁表）下讀取一筆資料需要幾次記憶體存取？（包含讀取 GDT）',
    },
    answer: 4,
    explanation: {
      en: 'GDT entry, page-directory entry, page-table entry, data. Real CPUs cache the descriptor in a hidden part of the segment register and the translation in the TLB, so a typical access needs only the data read.',
      'zh-TW':
        'GDT 項目、page-directory entry（頁目錄項目）、page-table entry（頁表項目）、資料。真實 CPU 會把描述子快取在 segment 暫存器（register）的隱藏部分，把轉換結果快取在 TLB，所以一般的存取只需要讀資料本身。',
    },
  },
];

export default quiz;
