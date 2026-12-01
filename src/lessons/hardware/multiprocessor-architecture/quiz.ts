import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'producer' },
    prompt: {
      en: 'Core 1 holds a cache line in the Shared state and writes to it. What must happen first?',
      'zh-TW':
        'CPU 核心 1 以 Shared 狀態持有一條 cache line（快取行）並要寫入它。首先必須發生什麼？',
    },
    options: [
      {
        en: 'It broadcasts an upgrade/invalidate so other copies become Invalid',
        'zh-TW': '它廣播升級／失效要求，讓其他副本變成 Invalid',
      },
      {
        en: 'Nothing: it writes immediately, and the other caches pick up the new value on their next read',
        'zh-TW': '不用：直接寫入，其他快取下次讀取時自然會拿到新值',
      },
      { en: 'Main memory is flushed to disk', 'zh-TW': '把主記憶體寫回磁碟' },
      { en: 'The other core must write first', 'zh-TW': '另一個 CPU 核心必須先寫' },
    ],
    answer: 0,
    explanation: {
      en: 'A writer must be the only valid copy. Otherwise another core could keep reading the old value.',
      'zh-TW': '寫入者必須是唯一有效的副本，否則另一個 CPU 核心可能繼續讀到舊的值。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'pingpong' },
    prompt: {
      en: 'Two threads on different cores update two different variables that happen to share one cache line. What is the problem called, and why is it slow?',
      'zh-TW':
        '不同 CPU 核心上的兩個執行緒，更新兩個碰巧在同一條 cache line 上的不同變數。這個問題叫什麼？為什麼會慢？',
    },
    options: [
      {
        en: 'False sharing: each write invalidates the line in the other core’s cache',
        'zh-TW': '偽共享：每次寫入都讓另一個 CPU 核心快取中的那一行失效',
      },
      { en: 'A deadlock', 'zh-TW': '死結' },
      { en: 'A page fault', 'zh-TW': 'page fault' },
      {
        en: 'Priority inversion: the core that wrote last keeps the line and starves the other',
        'zh-TW': '優先權反轉：最後寫入的 CPU 核心保留該行，讓另一個 CPU 核心飢餓',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Coherence works per cache line (typically 64 bytes), not per variable. Padding hot variables onto separate lines removes the traffic.',
      'zh-TW':
        '一致性是以 cache line（通常 64 位元組）為單位，而不是以變數為單位。把常用的變數用 padding（填補）分到不同的 cache line 上，就能消除這些流量。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does NUMA (non-uniform memory access) mean for an OS scheduler?',
      'zh-TW':
        'NUMA（non-uniform memory access，非均勻記憶體存取）對作業系統排程器（scheduler）意味著什麼？',
    },
    options: [
      {
        en: 'Memory attached to the CPU’s own socket is faster, so run a thread near the memory it uses',
        'zh-TW': '接在 CPU 自己插槽上的記憶體比較快，所以要讓執行緒靠近它使用的記憶體',
      },
      { en: 'All memory is equally fast', 'zh-TW': '所有記憶體一樣快' },
      {
        en: 'Threads must stay on the socket where they started, because their memory cannot move',
        'zh-TW': '執行緒必須永遠留在一開始的處理器插槽上，因為它們的記憶體無法搬移',
      },
      { en: 'Caches are not needed', 'zh-TW': '不需要快取' },
    ],
    answer: 0,
    explanation: {
      en: 'Remote accesses cost more (and use interconnect bandwidth); NUMA-aware placement of pages and threads keeps most accesses local.',
      'zh-TW':
        '遠端存取成本較高（也占用互連頻寬）；具 NUMA 意識地放置 page（分頁）與執行緒，能讓大部分存取留在本地。',
    },
  },
];

export default quiz;
