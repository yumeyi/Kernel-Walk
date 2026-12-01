import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'fill', mode: 'inout', size: '5' },
    prompt: {
      en: 'A ring buffer of 8 slots uses only the in and out indexes (full when (in + 1) % 8 == out). How many items can it hold at most?',
      'zh-TW':
        '一個 8 個位置的環狀緩衝區（buffer）只用 in 與 out 索引（(in + 1) % 8 == out 時為滿）。它最多能放幾個項目？',
    },
    answer: 7,
    explanation: {
      en: 'If all 8 slots were filled, in would equal out — the same as empty. One slot is sacrificed to tell full from empty.',
      'zh-TW': '如果 8 個位置都填滿，in 會等於 out，與「空」相同。犧牲一個位置才能分辨滿與空。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is shared memory the fastest form of IPC (interprocess communication)?',
      'zh-TW':
        '為什麼共享記憶體（shared memory）是最快的 IPC（interprocess communication，行程間通訊）？',
    },
    options: [
      {
        en: 'Once mapped, the region is ordinary memory: no system call per message',
        'zh-TW': '映射之後就是一般記憶體：每則訊息都不需系統呼叫',
      },
      { en: 'The kernel compresses the data', 'zh-TW': '核心會壓縮資料' },
      { en: 'It uses the network card', 'zh-TW': '它使用網路卡' },
      {
        en: 'The kernel synchronizes every access for you, so no locking code is ever needed',
        'zh-TW': '核心會替你同步每一次存取，所以完全不需要寫鎖的程式碼',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The price is that the processes must coordinate access themselves; shared memory gives no ordering or exclusion by itself.',
      'zh-TW': '代價是行程必須自己協調存取；共享記憶體本身不提供順序或互斥（mutual exclusion）。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'count', mode: 'count', size: '5' },
    prompt: {
      en: 'With the count variable added so that all B slots are usable, what new problem appears?',
      'zh-TW': '加上 count 變數使全部 B 個位置都能用之後，出現了什麼新問題？',
    },
    options: [
      {
        en: 'Both processes now modify count, so unsynchronized updates form a race condition',
        'zh-TW': '兩個行程現在都會修改 count，沒有同步的更新就構成競爭條件',
      },
      { en: 'The buffer becomes smaller', 'zh-TW': '緩衝區變小' },
      {
        en: 'Items can be delivered out of order, because count is read before the slot is filled',
        'zh-TW': '項目可能失序送達，因為 count 在格子填好之前就被讀取',
      },
      { en: 'Nothing; count is read-only', 'zh-TW': '沒有；count 是唯讀的' },
    ],
    answer: 0,
    explanation: {
      en: 'With in/out only, each index is written by one process and read by the other, which is safe with proper memory ordering. A shared counter written by both needs an atomic operation or a lock (see Race Condition).',
      'zh-TW':
        '只用 in／out 時，每個索引只由一個行程寫入、另一個讀取，在適當的記憶體順序下是安全的。由兩者都寫入的共享計數器需要原子操作（atomic operation）或鎖（見「競爭條件」）。',
    },
  },
];

export default quiz;
