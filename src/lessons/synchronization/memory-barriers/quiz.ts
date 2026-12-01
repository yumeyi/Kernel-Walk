import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Store-buffering test (x = 1; r = y  ||  y = 1; r = x). How many different pairs (r in T1, r in T2) are possible under sequential consistency?',
      'zh-TW':
        'Store buffering 測試（x = 1; r = y  ||  y = 1; r = x）。在循序一致性下，（T1 的 r、T2 的 r）有幾種不同的組合？',
    },
    answer: 3,
    explanation: {
      en: '(0,1), (1,0) and (1,1). (0,0) would need both loads to run before both stores, which contradicts program order. With store buffers a fourth outcome, (0,0), appears: see the Verifier.',
      'zh-TW':
        '(0,1)、(1,0) 與 (1,1)。(0,0) 需要兩個 load 都在兩個 store 之前執行，這與程式順序矛盾。有了 store buffer，就會多出第四種結果 (0,0)：見驗證器。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which reordering does an x86 CPU make visible to other CPUs?',
      'zh-TW': 'x86 CPU 會讓其他 CPU 看到哪一種重排序？',
    },
    options: [
      {
        en: 'A later load may complete before an earlier store to another address is visible',
        'zh-TW': '較晚的 load 可能在較早、對其他位址的 store 變得可見之前就完成',
      },
      {
        en: 'Two stores to different addresses may become visible in the opposite order',
        'zh-TW': '對不同位址的兩個 store，其他 CPU 可能以相反的順序看見它們',
      },
      { en: 'Two loads can swap places', 'zh-TW': '兩個 load 可以交換位置' },
    ],
    answer: 0,
    explanation: {
      en: 'The store buffer delays the store while the following load goes ahead. That is the only reordering x86-TSO allows (apart from compiler reordering). ARM and POWER also reorder the other combinations.',
      'zh-TW':
        'store buffer 延遲了 store，而接下來的 load 先進行。這是 x86-TSO 唯一允許的重排序（編譯器重排序除外）。ARM 與 POWER 連其他組合也會重排序。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does `mfence` guarantee?',
      'zh-TW': '`mfence` 保證什麼？',
    },
    options: [
      {
        en: 'Earlier stores of this CPU become visible before any later load or store runs',
        'zh-TW': '這顆 CPU 先前的 store，在後續任何 load 或 store 執行前都會變得可見',
      },
      { en: 'The program runs faster', 'zh-TW': '程式跑得更快' },
      {
        en: 'Other CPUs pause until this CPU’s store buffer has been written to memory',
        'zh-TW': '其他 CPU 會暫停，直到這顆 CPU 的 store buffer 寫回記憶體為止',
      },
    ],
    answer: 0,
    explanation: {
      en: 'In the simulator it blocks until the store buffer is empty. A full barrier is expensive (tens of cycles), which is why code uses it sparingly or relies on cheaper acquire/release orderings.',
      'zh-TW':
        '在模擬器中，它會一直等到 store buffer 清空。完整屏障很貴（數十個週期），所以程式碼會少用，或改用較便宜的 acquire/release 順序。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Is declaring the shared variables `volatile` in C enough to make Peterson’s algorithm work on a multicore CPU?',
      'zh-TW':
        '在 C 中把共用變數宣告成 `volatile`，足以讓 Peterson 演算法在多核心（multicore） CPU 上正確運作嗎？',
    },
    options: [
      {
        en: 'No: volatile only stops some compiler optimizations; the CPU can still reorder store → load',
        'zh-TW': '不夠：volatile 只會阻止部分編譯器最佳化；CPU 仍然可以重排序 store → load',
      },
      {
        en: 'Yes: on x86, `volatile` accesses compile to locked instructions that act as fences',
        'zh-TW': '可以：在 x86 上，`volatile` 存取會編譯成帶 lock 的指令，具有屏障效果',
      },
      { en: 'Yes, but only on x86', 'zh-TW': '足夠，但只限 x86' },
    ],
    answer: 0,
    explanation: {
      en: 'Use C11 `_Atomic` (default seq_cst) or explicit fences. Lock operations such as pthread_mutex_lock and unlock already include the necessary barriers, which is one reason to use them instead of hand-made protocols.',
      'zh-TW':
        '請使用 C11 的 `_Atomic`（預設為 seq_cst）或明確的 fence。pthread_mutex_lock 與 unlock 等鎖操作本身就包含必要的記憶體屏障，這也是要用它們、而不是自己設計協定的原因之一。',
    },
  },
];

export default quiz;
