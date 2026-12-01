import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A context switch costs 3 µs. How long (in µs) must the lock stay taken before sleeping becomes cheaper than spinning?',
      'zh-TW':
        '一次 context switch（內容切換）要 3 µs。鎖要被占用多久（µs），睡眠才會比自旋（spin）便宜？',
    },
    answer: 6,
    unit: 'µs',
    explanation: {
      en: 'Sleeping costs two context switches, 2 × 3 = 6 µs. Spinning costs as long as the wait, so beyond 6 µs sleeping wins.',
      'zh-TW':
        '睡眠要花兩次 context switch，2 × 3 = 6 µs。自旋的成本等於等待時間（waiting time），所以超過 6 µs 就是睡眠比較划算。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'With spin-then-block, what is the largest possible ratio of its cost to the cost of the best choice made in hindsight?',
      'zh-TW':
        '使用「先自旋再睡眠」時，它的成本與事後諸葛選出的最佳成本相比，最大的可能比值是多少？',
    },
    answer: 2,
    explanation: {
      en: 'The worst case is any wait above the threshold 2c: the hybrid wastes 2c spinning plus 2c for sleeping = 4c, while sleeping right away would have cost 2c. Ratio 2. Try the “just past the break-even point” preset.',
      'zh-TW':
        '只要等待時間超過門檻 2c，就是最壞情況：混合策略花 2c 自旋，再加 2c 睡眠 = 4c，而一開始就睡只要 2c。比值為 2。可試試「剛好超過損益平衡點」範例。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'On a single-CPU system, is a pure spinlock useful in user space?',
      'zh-TW': '在單一 CPU 的系統上，純自旋鎖（spinlock）在使用者空間有用嗎？',
    },
    options: [
      {
        en: 'No: the holder cannot run while the waiter spins, so the spin lasts until the slice ends',
        'zh-TW': '沒用：等待者自旋時持有者無法執行，所以會一直轉到時間配額結束',
      },
      { en: 'Yes: it is always the fastest lock', 'zh-TW': '有：它永遠是最快的鎖' },
      {
        en: 'Yes, if the critical section is shorter than a context switch, as on a multiprocessor',
        'zh-TW': '有用，只要臨界區比一次 context switch 還短，就跟在多處理器上一樣',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Try the “holder was preempted” preset: spinning costs a whole time slice. That is why uniprocessor kernels turn spinlocks into “disable preemption” and user-space code should block.',
      'zh-TW':
        '試試「持有者被搶占」範例：自旋要花掉整個時間配額（time quantum）。這也是為什麼單處理器核心把自旋鎖變成「關閉搶占」，而使用者空間的程式碼應該改用阻塞（blocking）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which critical sections are good candidates for a spinlock?',
      'zh-TW': '哪些臨界區（critical section）適合使用自旋鎖？',
    },
    options: [
      {
        en: 'Very short ones, on a multiprocessor, where the holder is not preempted',
        'zh-TW': '在多處理器上、持有者不會被搶占的非常短的臨界區',
      },
      {
        en: 'Ones that wait for disk or network I/O, since the wait is spent spinning instead of sleeping',
        'zh-TW': '會等待磁碟或網路 I/O 的區段，因為等待時用自旋代替睡眠',
      },
      {
        en: 'Any critical section, since spinning avoids context switches',
        'zh-TW': '任何臨界區，因為自旋可以避免 context switch',
      },
    ],
    answer: 0,
    explanation: {
      en: 'If the wait is likely to be shorter than the cost of sleeping and waking, spinning wins. A thread must never sleep or wait for I/O while holding a spinlock.',
      'zh-TW':
        '如果等待時間很可能比睡眠加喚醒的成本還短，自旋就划算。持有自旋鎖的執行緒絕不能睡眠或等待 I/O。',
    },
  },
];

export default quiz;
