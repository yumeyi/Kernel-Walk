import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which pages need swap space to be reclaimed?',
      'zh-TW': '哪一類 page（分頁）要被回收時，需要交換空間（swap space）？',
    },
    options: [
      { en: 'Clean pages of an executable’s code', 'zh-TW': '執行檔程式碼的乾淨 page' },
      { en: 'Anonymous pages such as the heap and stack', 'zh-TW': 'Heap、stack 這類匿名 page' },
      {
        en: 'Pages of the page cache that are unmodified',
        'zh-TW': 'Page cache 中沒被修改的 page',
      },
      { en: 'Dirty pages of a shared mapped file', 'zh-TW': '共享映射檔案的 dirty page' },
    ],
    answer: 1,
    explanation: {
      en: 'Anonymous pages have no file behind them, so swap space is their only backing store. Clean file pages are dropped, and dirty shared file pages are written back to their own file.',
      'zh-TW':
        '匿名 page 背後沒有檔案，交換空間是它們唯一的後援。乾淨的檔案 page 直接丟棄，共享映射檔案的 dirty page（髒分頁）則寫回（write-back）自己的檔案。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A swapped-out page is shared by a parent, a child and a grandchild after two fork() calls. What is the swap map counter of its slot?',
      'zh-TW':
        '被換出（swap out）的 page，在兩次 fork() 之後由父、子、孫三個行程共用。它的槽在交換映射表中的計數是多少？',
    },
    answer: 3,
    explanation: {
      en: 'Three page table entries refer to the slot, so its counter is 3. The counter drops by one per swap-in or exit; at 0 the slot can be reused (Linux may keep it a while in the swap cache).',
      'zh-TW':
        '有三個 page-table entry（頁表項目）指向這個槽，所以計數是 3。每次換入（swap in）或行程結束，計數就減一；降到 0 時槽就可以重用（Linux 可能還會在交換快取中保留一陣子）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main advantage of a swap file over a swap partition?',
      'zh-TW': '交換檔（swap file）相對於交換分割區（swap partition）的主要優點是什麼？',
    },
    options: [
      {
        en: 'It is always faster, because file-system caching speeds up swap I/O',
        'zh-TW': '一定比較快，因為檔案系統的快取會加速交換 I/O',
      },
      { en: 'It needs no operating system support', 'zh-TW': '它不需要作業系統支援' },
      { en: 'It protects against bad blocks', 'zh-TW': '它能防範壞區塊' },
      {
        en: 'It can be created, resized or removed without repartitioning the disk',
        'zh-TW': '可以在不重新分割磁碟的情況下建立、調整大小或移除',
      },
    ],
    answer: 3,
    explanation: {
      en: 'A swap file is an ordinary file, so it can be managed at run time. A partition can be slightly faster on systems that go through the file system for swap I/O (on Linux the difference is negligible), but its size is fixed.',
      'zh-TW':
        '交換檔是普通檔案，所以可以在執行時管理。在交換 I/O 要經過檔案系統（file system）的系統上，分割區可能稍快一些（Linux 上差異微乎其微），但大小是固定的。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the kernel not write a program’s unmodified code pages to swap space?',
      'zh-TW': '為什麼核心不會把程式沒被修改的程式碼 page 寫到交換空間？',
    },
    options: [
      { en: 'Swap space is read-only', 'zh-TW': '交換空間是唯讀的' },
      {
        en: 'Code pages are locked in memory for as long as the program runs',
        'zh-TW': '程式執行期間，程式碼 page 一直被鎖在記憶體中',
      },
      {
        en: 'The executable already holds an identical copy that can be re-read',
        'zh-TW': '執行檔裡已有一模一樣的內容，可以重新讀回',
      },
      { en: 'Code is always compressed', 'zh-TW': '程式碼一律是壓縮的' },
    ],
    answer: 2,
    explanation: {
      en: 'Evicting an unmodified file-backed page costs nothing: it is dropped and read back from the file on the next fault.',
      'zh-TW':
        '逐出沒被修改的檔案 page 不花任何成本：直接丟棄，下一次 page fault（分頁錯誤）時再從檔案讀回。',
    },
  },
];

export default quiz;
