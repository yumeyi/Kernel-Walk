import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Right after mmap() returns, how many pages of the file have been read from disk?',
      'zh-TW': 'mmap() 剛回傳時，檔案已經有幾頁從磁碟讀進來了？', // term-ok: quantifier 頁 (how many pages)
    },
    options: [
      { en: 'All of them', 'zh-TW': '全部' },
      {
        en: 'Only the first page, which the kernel reads so it can check the file’s format',
        'zh-TW': '只有第一頁，核心會先讀它來檢查檔案格式',
      },
      {
        en: 'None: pages are loaded by page faults on first access',
        'zh-TW': '一頁也沒有：等到第一次存取才載入',
      },
      { en: 'It depends on the file size only', 'zh-TW': '只取決於檔案大小' },
    ],
    answer: 2,
    explanation: {
      en: 'mmap() only records a region. The first load or store to a page faults, and the kernel reads that page (or finds it in the page cache). The kernel may read ahead, but nothing happens up front.',
      'zh-TW':
        'mmap() 只是記錄一個區域。第一次對某個 page（分頁）載入或寫入時才會發生 page fault（分頁錯誤），核心才讀入該頁（或在 page cache（分頁快取）中找到它）。核心可能預讀（read-ahead），但一開始不會做任何事。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Process A has the file mapped MAP_SHARED, process B maps it MAP_PRIVATE. B stores to page 2. Which statement is correct?',
      'zh-TW':
        '行程 A 以 MAP_SHARED 映射檔案，行程 B 以 MAP_PRIVATE 映射。B 寫入第 2 頁。哪個敘述正確？',
    },
    options: [
      {
        en: 'A sees the new data and the file is updated on disk',
        'zh-TW': 'A 看到新資料，檔案也被更新',
      },
      {
        en: 'A sees the new data at once, but the file on disk is updated only after msync()',
        'zh-TW': 'A 立刻看到新資料，但磁碟上的檔案要等 msync() 後才更新',
      },
      {
        en: 'Neither A nor the file sees it: B writes to a private copy',
        'zh-TW': 'A 與檔案都看不到：B 寫的是私有副本',
      },
      { en: 'The store fails with SIGSEGV', 'zh-TW': '這次寫入會以 SIGSEGV 失敗' },
    ],
    answer: 2,
    explanation: {
      en: 'A private mapping is copy-on-write: the first store faults, the kernel copies the page, and B changes only its copy. The page cache page, the file and A are unaffected.',
      'zh-TW':
        '私有映射採寫入時複製（copy-on-write）：第一次寫入發生 page fault，核心複製該頁，B 只改到自己的副本。page cache 中的那一頁、檔案與 A 都不受影響。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A program reads the same mapped page 1,000 times after it has been faulted in (and never writes). How many system calls does this cost?',
      'zh-TW':
        '某程式在 page 載入之後，對同一個已映射的 page 讀取 1,000 次（且從不寫入）。這需要多少次系統呼叫（system call）？',
    },
    answer: 0,
    explanation: {
      en: 'Zero. Once the page-table entry is filled in, loads are ordinary memory accesses. Doing it with read() would cost 1,000 system calls and 1,000 buffer copies.',
      'zh-TW':
        '零次。page-table entry（頁表項目）一填好，載入就是一般的記憶體存取。若改用 read()，則需要 1,000 次系統呼叫與 1,000 次緩衝區（buffer）複製。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the kernel map a clean shared page read-only first, even if the process intends to write?',
      'zh-TW': '即使行程打算寫入，為什麼核心一開始仍把乾淨的 shared page 映射成唯讀？',
    },
    options: [
      {
        en: 'To detect the first store and mark the page dirty (needed for write-back)',
        'zh-TW': '為了偵測第一次寫入並把該頁標為 dirty page（寫回時需要）',
      },
      { en: 'Because the file is read-only', 'zh-TW': '因為檔案是唯讀的' },
      { en: 'To prevent other processes from mapping it', 'zh-TW': '為了防止其他行程映射它' },
      {
        en: 'Because writable entries cannot point into the page cache until the file is opened for writing',
        'zh-TW': '在檔案以寫入模式開啟之前，可寫的項目不能指向 page cache',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Write-protection turns the first store into a cheap fault so the kernel can track which pages are dirty and must be written back; after msync it protects them again for the same reason. (Even on CPUs with a hardware dirty bit, Linux still uses write protection to track dirty pages of shared mappings of files that the kernel writes back, not tmpfs.)',
      'zh-TW':
        '寫入保護讓第一次寫入變成一個便宜的 page fault，核心才知道哪些 page 已被修改、必須寫回（write-back）；msync 之後出於同樣理由再次保護。（即使 CPU 有硬體修改位元〔dirty bit〕，Linux 對需要寫回的檔案〔不含 tmpfs〕的共享映射，仍用寫入保護來追蹤被修改的 page。）',
    },
  },
];

export default quiz;
