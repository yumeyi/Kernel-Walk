import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A 32-bit virtual address space uses 4 KB pages and 4-byte page-table entries. How big is a flat (single-level) page table, in MB?',
      'zh-TW':
        '32 位元虛擬位址空間（virtual address space）、4 KB page（分頁）、每個 page-table entry（頁表項目）4 位元組。單層 page table（頁表）有多大（單位 MB）？',
    },
    answer: 4,
    unit: 'MB',
    explanation: {
      en: '2^32 / 2^12 = 2^20 pages × 4 B = 4 MB. The table itself occupies 1,024 frames.',
      'zh-TW': '2^32 / 2^12 = 2^20 頁 × 4 B = 4 MB。這張表本身就占 1,024 個 frame（頁框）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A process is 2 MB and each page-table entry is 4 bytes. Using overhead = s·e/P + P/2, what page size (in KB) minimizes the overhead?',
      'zh-TW':
        '一個行程大小 2 MB，每個 page-table entry 4 位元組。用「overhead = s·e/P + P/2」，使 overhead（額外負擔）最小的 page size 是多少（單位 KB）？',
    },
    answer: 4,
    unit: 'KB',
    explanation: {
      en: 'P = √(2·s·e) = √(2 × 2^21 × 2^2) = √2^24 = 2^12 = 4,096 bytes = 4 KB, which happens to be the common 4 KB page size.',
      'zh-TW':
        'P = √(2·s·e) = √(2 × 2^21 × 2^2) = √2^24 = 2^12 = 4,096 位元組 = 4 KB，剛好是常見的 4 KB page size。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'You double the page size. What happens, on average, for a given process?',
      'zh-TW': '把 page size 加倍。對一個給定的行程，平均來說會發生什麼事？',
    },
    options: [
      {
        en: 'The page table halves, but the average space wasted in the last page doubles',
        'zh-TW': 'page table 縮小一半，但最後一個 page 平均浪費的空間加倍',
      },
      {
        en: 'Both the page table and the wasted space halve, because there are fewer pages',
        'zh-TW': 'page table 與浪費的空間都減半，因為 page 數變少了',
      },
      {
        en: 'The page table doubles and the wasted space halves',
        'zh-TW': 'page table 加倍，浪費的空間減半',
      },
      { en: 'Neither changes', 'zh-TW': '兩者都不變' },
    ],
    answer: 0,
    explanation: {
      en: 'Half as many pages are needed (half the entries), but on average half a page is wasted in the last one, and a page is now twice as large. This opposition creates the minimum at √(2·s·e).',
      'zh-TW':
        // term-ok: quantifier 半頁
        '需要的頁數減半（項目數減半），但最後一個 page 平均浪費半頁，而一個 page 現在大了一倍。這兩者相反的趨勢，使最小值出現在 √(2·s·e)。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A 48-bit virtual address space with 4 KB pages and 8-byte entries would need how large a flat page table, in GB?',
      'zh-TW':
        '48 位元虛擬位址空間、4 KB page、8 位元組項目，單層 page table 需要多大（單位 GB）？',
    },
    answer: 512,
    unit: 'GB',
    explanation: {
      en: '2^48 / 2^12 = 2^36 pages × 8 B = 2^39 B = 512 GB per process — far too big, which is why hierarchical page tables exist.',
      'zh-TW':
        '2^48 / 2^12 = 2^36 頁 × 8 B = 2^39 B = 512 GB（每個行程），實在太大，所以才有 hierarchical page table（階層式頁表）。',
    },
  },
];

export default quiz;
