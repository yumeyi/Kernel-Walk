import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A directory stored as a linear list holds 1000 entries. How many name comparisons does a lookup of a name that does not exist need?',
      'zh-TW': '以線性串列儲存的目錄有 1000 個項目。查找一個不存在的名稱需要幾次名稱比較？',
    },
    answer: 1000,
    explanation: {
      en: 'A miss must rule out every entry, so the cost is n. (A hit averages about n/2.)',
      'zh-TW': '找不到時必須排除每個項目，所以成本是 n。（找得到時平均約 n/2。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main weakness of a hash-table directory compared with a B+ tree?',
      'zh-TW': '和 B+ 樹相比，雜湊表目錄的主要缺點是什麼？',
    },
    options: [
      { en: 'Lookups are slower', 'zh-TW': '查找較慢' },
      {
        en: 'Entries are not kept in sorted order, and the table must be resized as the directory grows',
        'zh-TW': '項目不是排序的，而且目錄成長時必須調整表的大小',
      },
      { en: 'It cannot find existing names', 'zh-TW': '找不到存在的名稱' },
      {
        en: 'Each lookup must read the whole table from disk, because hash buckets are not cached',
        'zh-TW': '每次查找都得從磁碟讀出整張表，因為雜湊桶不會被快取',
      },
    ],
    answer: 1,
    explanation: {
      en: 'Hashing gives near-constant exact-name lookup but destroys ordering (so `ls` must sort) and a fixed table size either wastes space or lengthens chains.',
      'zh-TW':
        '雜湊（hash）讓完全相符的名稱查找接近常數時間，但破壞了順序（所以 `ls` 要另外排序），而固定大小的表不是浪費空間就是讓鏈變長。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is a B+ tree directory’s lookup cost described as the number of levels?',
      'zh-TW': '為什麼 B+ 樹目錄的查找成本可以用層數來描述？',
    },
    options: [
      {
        en: 'One block is read per level, and wide nodes keep the tree shallow',
        'zh-TW': '每層讀一個區塊，節點分支多所以樹很淺',
      },
      { en: 'Every level is on a different disk', 'zh-TW': '每一層在不同的磁碟上' },
      { en: 'Levels are scanned sequentially', 'zh-TW': '各層是循序掃描的' },
      {
        en: 'Each level halves the remaining entries, like a binary search over the directory',
        'zh-TW': '每一層把剩下的項目砍半，就像對整個目錄做二分搜尋',
      },
    ],
    answer: 0,
    explanation: {
      en: 'With fanout 8, 256 entries need 3 levels; with real fanouts of hundreds, millions of entries need only 3–4.',
      'zh-TW': '扇出為 8 時，256 個項目需要 3 層；實際的扇出是數百，數百萬個項目也只要 3–4 層。',
    },
  },
];

export default quiz;
