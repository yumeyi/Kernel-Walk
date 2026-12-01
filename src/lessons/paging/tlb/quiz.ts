import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'TLB (translation look-aside buffer) lookup 10 ns, memory access 80 ns, hit ratio 75%. What is the effective access time?',
      'zh-TW':
        'TLB（translation look-aside buffer，轉譯後備緩衝區）查詢 10 ns、記憶體存取 80 ns、命中率（hit ratio） 75%。有效存取時間（effective access time）是多少？',
    },
    answer: 110,
    unit: 'ns',
    explanation: {
      en: 'A hit costs 10 + 80 = 90 ns and a miss 10 + 80 + 80 = 170 ns, so 0.75 × 90 + 0.25 × 170 = 67.5 + 42.5 = 110 ns.',
      'zh-TW':
        '命中花 10 + 80 = 90 ns，未命中花 10 + 80 + 80 = 170 ns，所以 0.75 × 90 + 0.25 × 170 = 67.5 + 42.5 = 110 ns。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Same times, but the hit ratio is 98%. What is the effective access time? (one decimal)',
      'zh-TW': '同樣的時間，但命中率是 98%。有效存取時間是多少？（取一位小數）',
    },
    answer: 91.6,
    unit: 'ns',
    tolerance: 0.05,
    explanation: {
      en: '0.98 × 90 + 0.02 × 170 = 88.2 + 3.4 = 91.6 ns: only about 14.5% slower than a system without paging (80 ns), compared with 100% slower (160 ns) if every access needed a page-table read.',
      'zh-TW':
        '0.98 × 90 + 0.02 × 170 = 88.2 + 3.4 = 91.6 ns，只比沒有 paging（分頁）的系統（80 ns）慢約 14.5%；若每次存取都要多讀一次 page table（頁表）則是 160 ns，慢 100%。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'switch' },
    prompt: {
      en: 'Why does a context switch to another process normally flush the TLB if there are no ASIDs (address-space identifiers)?',
      'zh-TW':
        '沒有 ASID（address-space identifier，位址空間識別碼）時，為什麼切換到另一個行程通常要清空 TLB？',
    },
    options: [
      {
        en: 'Its entries belong to the old address space; the same page maps elsewhere in the new process',
        'zh-TW': '項目屬於舊的位址空間；同一個 page 在新行程中映射到別的 frame',
      },
      {
        en: 'The TLB is too small to keep two processes’ entries, so it must make room for the new one',
        'zh-TW': 'TLB 太小，放不下兩個行程的項目，必須替新行程騰出空間',
      },
      { en: 'The TLB only works for the kernel', 'zh-TW': 'TLB 只供核心使用' },
    ],
    answer: 0,
    explanation: {
      en: 'Without a tag saying which process an entry belongs to, a stale entry would let the new process access the old one’s memory. ASIDs tag entries and avoid most flushes; x86 calls them PCIDs (process-context identifiers).',
      'zh-TW':
        '如果沒有標籤標示項目屬於哪個行程，過時的項目會讓新行程存取到舊行程的記憶體。ASID 替項目加上標籤，可避免大部分清空；x86 稱為 PCID（process-context identifier，行程情境識別碼）。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'scan' },
    prompt: {
      en: 'A loop cycles over 5 pages and the TLB has 4 entries (LRU, least recently used). What happens?',
      'zh-TW':
        '一個迴圈反覆走訪 5 個 page（分頁），而 TLB 只有 4 個項目（LRU，least recently used，最近最少使用）。結果會如何？',
    },
    options: [
      { en: 'Every reference misses after warm-up', 'zh-TW': '暖機之後每次參照都未命中' },
      { en: 'Four of the five references hit', 'zh-TW': '五次參照中有四次命中' },
      { en: 'It behaves as if the TLB had 5 entries', 'zh-TW': '行為等同 TLB 有 5 個項目' },
    ],
    answer: 0,
    explanation: {
      en: 'The page that is needed next is always the one that was evicted most recently: LRU and FIFO (first in, first out) are the worst case for a cyclic access pattern one larger than the cache.',
      'zh-TW':
        '下一個需要的 page，永遠是剛被逐出（evict）的那個：對比快取大一點點的循環存取模式，LRU 與 FIFO（first in, first out，先進先出）是最糟的情況。',
    },
  },
];

export default quiz;
