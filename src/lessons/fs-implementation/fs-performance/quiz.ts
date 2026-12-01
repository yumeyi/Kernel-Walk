import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Why can read-ahead make a sequential scan much faster even though it does not reduce the number of blocks read from disk?',
      'zh-TW': '為什麼預讀（read-ahead）沒有減少從磁碟讀取的區塊數，卻能讓循序掃描快很多？',
    },
    options: [
      {
        en: 'Reads run in the background while the program works, so it rarely waits for a block',
        'zh-TW': '讀取在背景與程式的工作重疊進行，程式很少需要等區塊',
      },
      { en: 'It compresses the data', 'zh-TW': '它壓縮資料' },
      { en: 'It skips unused blocks', 'zh-TW': '它跳過沒用到的區塊' },
      {
        en: 'The prefetched blocks go straight into the CPU cache, which is faster than main memory',
        'zh-TW': '預先讀取的區塊直接放進 CPU 快取，比主記憶體更快',
      },
    ],
    answer: 0,
    explanation: {
      en: 'It hides latency, not work. If the access pattern is not really sequential, the prefetched blocks are wasted I/O — which is why the kernel prefetches only when the access looks sequential (for example a read from the start of the file, or the next block after the previous one) and adapts the window.',
      'zh-TW':
        '它隱藏的是延遲，不是工作量。若存取模式其實不是循序的，預讀的區塊就是白費的 I/O，所以核心只在存取看起來是循序時才預讀（例如從檔案開頭讀起，或緊接著上一個區塊），並動態調整視窗。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main risk of write-back (asynchronous) caching compared with write-through?',
      'zh-TW': '和 write-through（寫通）相比，write-back（寫回，非同步）快取的主要風險是什麼？',
    },
    options: [
      {
        en: 'Data that was reported as written can be lost in a crash before the dirty block reaches the disk',
        'zh-TW': '已回報完成的寫入，可能在 dirty block 寫回前因當機遺失',
      },
      { en: 'Writes become slower', 'zh-TW': '寫入變慢' },
      {
        en: 'Reads may return old data, because the cache is not updated until the block is written',
        'zh-TW': '讀取可能拿到舊資料，因為區塊寫到磁碟前快取都不會更新',
      },
      { en: 'The cache must be smaller', 'zh-TW': '快取必須變小' },
    ],
    answer: 0,
    explanation: {
      en: 'That is the trade-off: speed and write merging against durability. fsync() forces the data out when the application needs the guarantee.',
      'zh-TW':
        '這就是取捨：犧牲耐久性，換取速度與寫入合併。應用程式需要保證時，用 fsync() 強制把資料寫出。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a unified page cache avoid “double caching” of memory-mapped files?',
      'zh-TW':
        '為什麼統一的 page cache（分頁快取）能避免記憶體映射檔案（memory-mapped file）的「雙重快取」？',
    },
    options: [
      {
        en: 'read()/write() and mmap() use the same cached pages, so each block is in memory once',
        'zh-TW': 'read()/write() 與 mmap() 共用同一批快取的 page，每個區塊只存一份',
      },
      {
        en: 'mmap() turns off the page cache for that file',
        'zh-TW': 'mmap() 會關閉該檔案的 page cache，改由行程自己管理資料',
      },
      {
        en: 'Each process that maps the file gets its own private copy of every page',
        'zh-TW': '每個映射該檔案的行程都拿到每一頁各自的私有副本，彼此互不干擾也不必同步',
      },
      { en: 'Pages are never evicted', 'zh-TW': 'page 永遠不會被逐出' },
    ],
    answer: 0,
    explanation: {
      en: 'Without unification, a mapped file would sit once in the page cache and once in the buffer cache, with extra copying and consistency problems.',
      'zh-TW':
        '沒有統一的話，被映射的檔案會同時存在於 page cache 與緩衝快取（buffer cache）中，造成額外複製與一致性問題。',
    },
  },
];

export default quiz;
