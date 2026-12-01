import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which requirement does strict alternation (`while (turn != i) ;` … `turn = j;`) violate?',
      'zh-TW': '嚴格輪替（`while (turn != i) ;` … `turn = j;`）違反了哪一項要求？',
    },
    options: [
      {
        en: 'Mutual exclusion: both can be inside when turn changes',
        'zh-TW': '互斥：turn 改變時兩者可能同時在裡面',
      },
      {
        en: 'Progress: an idle process can block the other one',
        'zh-TW': '前進性：閒置的行程可以擋住另一個行程',
      },
      { en: 'Nothing: it is a correct solution', 'zh-TW': '都沒有違反：它是正確的解法' },
    ],
    answer: 1,
    explanation: {
      en: 'It is safe, but the processes are forced to take turns. If P1 stays in its remainder section, P0 can enter only once and then waits forever. Use the “Strict alternation” preset to see it.',
      'zh-TW':
        '它是安全的，但行程被迫輪流進入。如果 P1 一直留在剩餘區，P0 只能進入一次，之後就永遠等待。可用「嚴格輪替」範例觀察。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In Peterson’s algorithm both processes set their flag and then write `turn = j`. Why is this enough to decide who goes first?',
      'zh-TW': 'Peterson 演算法中兩個行程都先舉旗，再寫入 `turn = j`。為什麼這樣就能決定誰先進入？',
    },
    options: [
      {
        en: 'Each gives the turn to the other; the one who writes `turn` last waits, since its write survives',
        'zh-TW': '雙方都把機會讓給對方；最後寫入 `turn` 的那個會等待，因為它的寫入留了下來',
      },
      {
        en: 'The one who writes `turn` last goes first, because the newest write wins the race',
        'zh-TW': '最後寫入 `turn` 的那個先進入，因為最新的寫入贏得了競爭',
      },
      { en: 'The flags alone already decide it', 'zh-TW': '光靠兩個旗標就決定了' },
    ],
    answer: 0,
    explanation: {
      en: 'If both want in, `turn` ends up as the value written last, which says “the *other* one goes first” for the process that wrote last. That process waits; the one who wrote earlier passes.',
      'zh-TW':
        '兩者都想進入時，`turn` 最後是較晚寫入的值，對較晚寫入的那個行程而言就是「對方先」。它去等待，先寫入的那個通過。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the bakery algorithm P0 and P1 both hold ticket 3. Which process id enters the critical section first?',
      'zh-TW':
        'Bakery 演算法中，P0 與 P1 都拿到號碼 3。哪個編號的行程先進入臨界區（critical section）？',
    },
    answer: 0,
    explanation: {
      en: 'Ties are broken by process id: the pair (3, 0) is smaller than (3, 1), so P0 goes first.',
      'zh-TW': '號碼相同時以行程編號決勝負：(3, 0) 小於 (3, 1)，所以 P0 先進入。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can Peterson’s algorithm fail on a modern multicore CPU if it is written with plain variables?',
      'zh-TW':
        '若只用普通變數實作，為什麼 Peterson 演算法在現代多核心（multicore） CPU 上可能失效？',
    },
    options: [
      {
        en: 'Store buffers let a load pass an earlier store, so each may read the other’s flag before its own is visible',
        'zh-TW': 'store buffer 讓 load 超越較早的 store，雙方可能在自己的 flag 可見前就讀到對方的',
      },
      {
        en: 'Plain variables cannot be shared between cores',
        'zh-TW': '普通變數無法在 CPU 核心之間共用',
      },
      {
        en: 'Plain variables are cached per core, and caches are never kept coherent without locks',
        'zh-TW':
          '一般變數是每個 CPU 核心各自快取的，沒有鎖的話這些快取永遠不會保持一致，所以讀到舊值',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The proof assumes sequential consistency. Real hardware relaxes it, so the algorithm needs memory barriers or atomic operations (see the lesson on memory models and barriers).',
      'zh-TW':
        '證明假設的是循序一致性，真實硬體並不保證它，所以演算法需要記憶體屏障或原子操作（見後面的「記憶體模型與記憶體屏障」一課）。',
    },
  },
];

export default quiz;
