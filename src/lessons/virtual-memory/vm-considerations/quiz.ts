import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'An `int a[1024][1024]` array (4-byte ints) is stored row by row, so each row fills exactly one 4 KB page. The program has one frame for the array and clears it column by column. How many page faults occur?',
      'zh-TW':
        '陣列 `int a[1024][1024]`（每個 int 4 位元組）以列為主序儲存，所以每一列剛好占滿一個 4 KB page（分頁）。程式只有一個 frame（頁框）給這個陣列，並逐欄將它清為零。會發生幾次 page fault（分頁錯誤）？',
    },
    answer: 1048576,
    explanation: {
      en: 'Each step down a column moves to a different row, i.e. another page, and with one frame every access replaces the previous page: 1024 × 1024 = 1,048,576 faults. Row by row it would be only 1,024.',
      'zh-TW':
        '沿著一欄往下，每一步都換到另一列（也就是另一頁），而只有一個 frame 時，每次存取都會逐出前一頁：1024 × 1024 = 1,048,576 次 page fault。若逐列走訪則只有 1,024 次。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must the page that is the target of a DMA (direct memory access) transfer be pinned (locked)?',
      'zh-TW':
        '為什麼 DMA（direct memory access，直接記憶體存取）傳輸的目標 page 必須被釘住（鎖定）？',
    },
    options: [
      {
        en: 'Otherwise page replacement may give its frame to another page before the device writes it',
        'zh-TW': '否則置換演算法可能在裝置寫入前，把它的 frame 給別的 page',
      },
      {
        en: 'DMA cannot reach pages that might be swapped out, because they have no physical address yet',
        'zh-TW': 'DMA 無法存取可能被換出的 page，因為它們還沒有實體位址',
      },
      { en: 'To keep the TLB entry valid', 'zh-TW': '為了讓 TLB 項目保持有效' },
      { en: 'To speed up the copy', 'zh-TW': '為了加快複製' },
    ],
    answer: 0,
    explanation: {
      en: 'The DMA controller works with physical addresses and does not know about page replacement. The process that issued the I/O sleeps, so its buffer looks idle and may be chosen as victim. A pin bit makes the replacement skip the frame until the transfer ends.',
      'zh-TW':
        'DMA 控制器使用實體位址，不知道 page replacement（分頁置換）的存在。發出 I/O 的行程在睡眠，緩衝區（buffer）看起來是閒置的，可能被選為犧牲者（victim）。釘住位元讓置換演算法在傳輸結束前跳過該 frame。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A TLB (translation look-aside buffer) has 64 entries and the system uses 2 MB huge pages. What is the TLB reach in MB?',
      'zh-TW':
        '某 TLB（translation look-aside buffer，轉譯後備緩衝區）有 64 個項目，系統使用 2 MB 的 huge page（大頁）。TLB 涵蓋範圍是多少 MB？',
    },
    answer: 128,
    unit: 'MB',
    explanation: {
      en: 'Reach = entries × page size = 64 × 2 MB = 128 MB. With 4 KB pages the same 64 entries would cover only 256 KB.',
      'zh-TW':
        '涵蓋範圍 = 項目數 × page size = 64 × 2 MB = 128 MB。若用 4 KB 的 page，同樣 64 個項目只能涵蓋 256 KB。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which change does NOT reduce the page faults of a program that scans a large 2-D array?',
      'zh-TW': '下列哪一項改變「無法」減少走訪大型二維陣列的程式的 page fault？',
    },
    options: [
      {
        en: 'Reordering the loops to follow the storage order',
        'zh-TW': '調整迴圈順序以符合儲存順序',
      },
      {
        en: 'Blocking (tiling) the loops to reuse a few pages',
        'zh-TW': '把迴圈分塊以重複使用少數幾頁', // term-ok: quantifier 頁 (a few pages)
      },
      {
        en: 'Declaring the variables in a different order in the source file',
        'zh-TW': '改變原始碼中宣告變數的先後順序',
      },
      {
        en: 'More frames, so every row’s page stays resident during a column scan',
        'zh-TW': '給更多 frame，讓逐欄掃描時每一列的 page 都留在記憶體中',
      },
    ],
    answer: 2,
    explanation: {
      en: 'What matters is the order of accesses to the array’s memory, not the order of declarations. Loop order and tiling change how many distinct pages are live at once; with a column-by-column scan, enough frames to keep one page per row resident removes the repeated faults too.',
      'zh-TW':
        '重點在於對陣列記憶體的存取順序，而不是宣告順序。迴圈順序與分塊（tiling）會改變同一時間需要的不同 page 數；逐欄（column）掃描時，若 frame 足以讓每一列（row）各留一頁在記憶體中，重複的 page fault 也會消失。',
    },
  },
];

export default quiz;
