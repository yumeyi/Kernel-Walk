import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'five-holes', policy: 'best' },
    prompt: {
      en: 'Free holes of 200, 600, 350, 250 and 700 KB. Which hole size does best fit choose for a 349 KB request?',
      'zh-TW':
        '空閒空洞大小為 200、600、350、250、700 KB。對 349 KB 的請求，best fit 會選擇多大的空洞？',
    },
    answer: 350,
    unit: 'KB',
    explanation: {
      en: 'Best fit picks the smallest hole that is big enough: 350 KB (leaving 1 KB). First fit would take the 600 KB hole, worst fit the 700 KB one.',
      'zh-TW':
        'Best fit 選擇夠大的空洞中最小的一個：350 KB（剩 1 KB）。First fit 會選 600 KB 的空洞，worst fit 則選 700 KB 的。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'five-holes', policy: 'first' },
    prompt: {
      en: 'Same holes, requests 349, 515, 155 and 429 KB in this order. How many of the four does first fit manage to place?',
      'zh-TW': '同樣的空洞，依序請求 349、515、155、429 KB。first fit 能成功配置四個中的幾個？',
    },
    answer: 3,
    explanation: {
      en: '349 → 600 KB hole, 515 → 700 KB hole, 155 → 200 KB hole. Then the largest hole is 350 KB, so 429 fails. Best fit places all four. Use the first preset and the Compare tab.',
      'zh-TW':
        '349 → 600 KB 的空洞、515 → 700 KB 的空洞、155 → 200 KB 的空洞。此時最大空洞只有 350 KB，所以 429 失敗。Best fit 四個都放得下。用第一個範例與「比較」頁籤驗證。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the difference between internal and external fragmentation?',
      'zh-TW': '內部碎片（internal fragmentation）與外部碎片（external fragmentation）有什麼差別？',
    },
    options: [
      {
        en: 'Internal: unused space inside a block. External: free holes too small to use.',
        'zh-TW': '內部：配置區塊內沒用到的空間。外部：太小而用不上的空閒洞。',
      },
      {
        en: 'Internal: holes between blocks. External: space lost at the end of memory.',
        'zh-TW': '內部：區塊之間的空洞。外部：記憶體尾端浪費掉的空間。',
      },
      { en: 'They are two names for the same thing', 'zh-TW': '它們是同一件事的兩個名稱' },
    ],
    answer: 0,
    explanation: {
      en: 'Variable partitions (this lesson) suffer from external fragmentation; rounding requests up to a unit, as paging does, gives internal fragmentation instead. The simulator shows both: red area = internal waste.',
      'zh-TW':
        '可變分割（本課）有外部碎片；像 paging（分頁）那樣把請求向上取整到某個單位，則會產生內部碎片。模擬器兩者都會顯示：紅色區域就是內部浪費。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Compaction removes external fragmentation. What does it require from the system?',
      'zh-TW': '緊縮可以消除外部碎片。它對系統有什麼要求？',
    },
    options: [
      {
        en: 'Execution-time binding (e.g. a base register), because processes are moved',
        'zh-TW': '執行時期綁定（例如基底暫存器），因為行程會被搬移',
      },
      {
        en: 'Nothing special, but it must run while every process is swapped out to disk',
        'zh-TW': '沒有特別要求，但必須在所有行程都換出到磁碟時才能執行',
      },
      { en: 'A larger disk', 'zh-TW': '更大的磁碟' },
    ],
    answer: 0,
    explanation: {
      en: 'If addresses were fixed at compile or load time, moving a process would break its pointers. Compaction also costs CPU time and memory bandwidth, which is why paging, which makes it unnecessary, won.',
      'zh-TW':
        '如果位址在編譯或載入時就固定了，移動行程會破壞它的指標。緊縮還要花費 CPU 時間與記憶體頻寬，這也是讓緊縮變得不必要的 paging 最後勝出的原因。',
    },
  },
];

export default quiz;
