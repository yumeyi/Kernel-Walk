import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'blocking', model: 'manyToOne' },
    prompt: {
      en: 'In the many-to-one model, one user thread calls a blocking read(). What happens?',
      'zh-TW':
        '在多對一模型中，某個使用者執行緒（user thread）呼叫了阻塞式的 read()。會發生什麼事？',
    },
    options: [
      {
        en: 'The whole process blocks, because its only kernel thread is blocked',
        'zh-TW': '整個行程都被阻塞，因為它唯一的核心執行緒被阻塞了',
      },
      {
        en: 'Only that thread blocks; the others keep running on other cores',
        'zh-TW': '只有那個執行緒被阻塞，其他的繼續在別的 CPU 核心上執行',
      },
      {
        en: 'The library creates a new kernel thread automatically',
        'zh-TW': '函式庫會自動建立新的核心執行緒',
      },
      { en: 'The system call fails with an error', 'zh-TW': '系統呼叫會失敗並回傳錯誤' },
    ],
    answer: 0,
    explanation: {
      en: 'The kernel only sees one schedulable entity. It also means a many-to-one process can never use more than one core.',
      'zh-TW': '核心只看得到一個可排程的實體；這也表示多對一的行程永遠只能用到一個 CPU 核心。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do Linux, Windows and macOS use one-to-one even though it needs a kernel thread per user thread?',
      'zh-TW':
        '為什麼 Linux、Windows 與 macOS 採用一對一模型，即使每個使用者執行緒都需要一個核心執行緒（kernel thread）？',
    },
    options: [
      {
        en: 'Threads can run on several cores and one blocking call stops only one thread',
        'zh-TW': '執行緒能在多核心上平行執行，一個阻塞呼叫只會停住一個執行緒',
      },
      {
        en: 'It is the only model that supports system calls',
        'zh-TW': '它是唯一支援系統呼叫的模型',
      },
      {
        en: 'It uses less memory, because user threads no longer need their own stacks',
        'zh-TW': '它用的記憶體較少，因為使用者執行緒不再需要自己的 stack',
      },
      { en: 'It avoids all synchronization problems', 'zh-TW': '它能避免所有同步問題' },
    ],
    answer: 0,
    explanation: {
      en: 'The downside is that the number of threads is limited by kernel resources, which is why servers with huge numbers of tasks use thread pools or user-level schedulers on top (see Implicit Threading).',
      'zh-TW':
        '缺點是執行緒數量受核心資源限制，所以需要大量工作的伺服器會在上面再使用執行緒池（thread pool）或使用者層級的排程器（見隱式執行緒）。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'bound', model: 'twoLevel' },
    prompt: {
      en: 'What does the two-level model add to many-to-many?',
      'zh-TW': '雙層模型相對於多對多多了什麼？',
    },
    options: [
      {
        en: 'It lets chosen user threads be bound to their own kernel thread',
        'zh-TW': '它可以讓指定的使用者執行緒綁定到自己專屬的核心執行緒',
      },
      { en: 'It removes the kernel threads entirely', 'zh-TW': '它完全不需要核心執行緒' },
      { en: 'It runs every thread on two cores', 'zh-TW': '它讓每個執行緒在兩個 CPU 核心上執行' },
      {
        en: 'It makes blocking system calls non-blocking by handing them to a helper thread',
        'zh-TW': '它把阻塞式系統呼叫交給輔助執行緒，讓呼叫變成非阻塞',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A bound thread (for example a UI or real-time thread) never waits for a free pool thread.',
      'zh-TW': '被綁定的執行緒（例如介面或即時執行緒）永遠不必等待池中有空閒的核心執行緒。',
    },
  },
];

export default quiz;
