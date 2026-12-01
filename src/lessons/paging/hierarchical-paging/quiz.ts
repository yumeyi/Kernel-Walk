import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A 32-bit address space with 4 KB pages and 4-byte entries uses a two-level table (10 + 10 + 12 bits). A process uses 8 MB at the bottom of its address space (code, data, heap) and 1 MB at the top (stack). How many KB of page tables does it need?',
      'zh-TW':
        '32 位元位址空間（address space）、4 KB page（分頁）、每個項目 4 位元組，使用兩層 page table（頁表）（10 + 10 + 12 位元）。某行程用到位址空間底部的 8 MB（程式碼、資料、heap（堆積））與頂端的 1 MB（stack）。它的 page table 總共需要多少 KB？',
    },
    answer: 16,
    unit: 'KB',
    explanation: {
      en: 'Each second-level table has 1024 entries and covers 4 MB. The bottom 8 MB needs 2 of them, the stack 1, and the top-level table is one more 4 KB page: 4 × 4 KB = 16 KB, instead of the 4 MB a single-level table would need.',
      'zh-TW':
        '每張第二層表有 1024 個項目，涵蓋 4 MB。底部的 8 MB 需要 2 張，stack（堆疊）需要 1 張，再加上一個 4 KB page 的頂層表：4 × 4 KB = 16 KB，而單層 page table 則需要 4 MB。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'On x86-64 with four-level paging and a cold TLB (translation look-aside buffer), how many memory accesses does reading one byte of a normal 4 KB page take (page-table reads plus the data read)?',
      'zh-TW':
        '在 x86-64 四層 paging、TLB（translation look-aside buffer，轉譯後備緩衝區）沒有命中的情況下，讀取一個一般 4 KB page 中的一個位元組，總共要幾次記憶體存取（page table 讀取加資料讀取）？',
    },
    answer: 5,
    explanation: {
      en: 'One read per level (4) plus the data itself = 5. With five-level paging it would be 6, and with a 2 MB huge page 4 (three levels plus data).',
      'zh-TW':
        '每一層讀一次（4 次）再加上資料本身 = 5 次。五層 paging 會是 6 次；使用 2 MB huge page（大頁）則是 4 次（三層加資料）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a hierarchical page table use far less memory than a flat one for a typical process?',
      'zh-TW':
        '為什麼一般行程使用 hierarchical page table（階層式頁表），會比平坦的單層 page table 省下很多記憶體？',
    },
    options: [
      { en: 'It makes the pages themselves smaller', 'zh-TW': '它讓 page 本身變小' },
      {
        en: 'Lower-level tables exist only for regions in use; an empty upper entry covers a whole unused range',
        'zh-TW': '只有用到的區域才有下層表；上層的一個空項目就涵蓋整段未使用範圍',
      },
      {
        en: 'Each level is cached in the TLB, so only the top-level table has to be kept in memory',
        'zh-TW': '每一層都快取在 TLB 中，所以只有最上層的表需要留在記憶體',
      },
      { en: 'It removes the need for the offset bits', 'zh-TW': '它不再需要位移量位元' },
    ],
    answer: 1,
    explanation: {
      en: 'Address spaces are sparse. One absent entry in an upper table stands for all the tables (and pages) beneath it, so none of them has to exist.',
      'zh-TW':
        '位址空間是稀疏的。上層表中的一個不存在項目，就代表它底下所有的表（與 page），那些都不必存在。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does a page-directory entry with the PS (page size) bit set mean on x86-64?',
      'zh-TW': '在 x86-64，page directory（頁目錄，PD）項目設定了 PS（page size）位元代表什麼？',
    },
    options: [
      {
        en: 'It maps a 2 MB page directly; there is no page table below it and the offset is 21 bits',
        'zh-TW': '直接映射 2 MB 的 page；底下沒有 page table，位移量 21 位元',
      },
      { en: 'The entry is not present', 'zh-TW': '這個項目不存在' },
      { en: 'The page may only be read', 'zh-TW': '這個 page 只能讀取' },
      {
        en: 'The table below holds 1024 larger entries, so the next level covers 2 MB per entry',
        'zh-TW': '下一層的表改用 1024 個較大的項目，每個項目各自涵蓋 2 MB',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The walk ends one level early. Huge pages save a memory access per walk and let one TLB entry cover 512 times more memory.',
      'zh-TW':
        '走訪提早一層結束。huge page 讓每次走訪少一次記憶體存取，一個 TLB 項目也能涵蓋多 512 倍的記憶體。',
    },
  },
];

export default quiz;
