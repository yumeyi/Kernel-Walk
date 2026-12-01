import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A counting semaphore starts at 2 and three threads each call wait() once, with no signal. What is its value (textbook definition)?',
      'zh-TW':
        '計數號誌（counting semaphore）初始值為 2，三個執行緒各呼叫一次 wait()，沒有任何 signal。它的值是多少（教科書定義）？',
    },
    answer: -1,
    explanation: {
      en: '2 − 3 = −1. The first two waits pass; the third sees a negative value and sleeps. |value| = number of sleeping threads.',
      'zh-TW':
        '2 − 3 = −1。前兩次 wait 通過；第三次看到負值而睡眠。值的絕對值就是睡眠中的執行緒數。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'The value of a semaphore is −3. How many threads are asleep on it?',
      'zh-TW': '某個號誌（semaphore）的值是 −3。有幾個執行緒睡在上面？',
    },
    answer: 3,
    explanation: {
      en: 'With the blocking implementation, a negative value counts the waiters. (POSIX keeps a sem_t non-negative; sem_getvalue may report either 0 or minus the number of waiters — Linux reports 0.)',
      'zh-TW':
        '採用睡眠式實作時，負值代表等待者的數量。（POSIX 的 sem_t 本身不會是負值；sem_getvalue 可以回報 0，也可以回報負的等待者數量，Linux 回報 0。）',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'order' },
    prompt: {
      en: 'You want statement B in thread 2 to run only after statement A in thread 1. How should the semaphore be initialized?',
      'zh-TW': '你希望執行緒 2 的敘述 B 只在執行緒 1 的敘述 A 之後才執行。號誌該怎麼初始化？',
    },
    options: [
      {
        en: 'To 0: thread 2 waits first, thread 1 signals after A',
        'zh-TW': '設為 0：執行緒 2 先 wait，執行緒 1 在 A 之後 signal',
      },
      {
        en: 'To 1: thread 2 waits before B, and thread 1 signals after A',
        'zh-TW': '初始為 1：執行緒 2 在 B 之前等待，執行緒 1 在 A 之後 signal',
      },
      { en: 'To 2: one for each thread', 'zh-TW': '設為 2：每個執行緒一個' },
    ],
    answer: 0,
    explanation: {
      en: 'Initial value 0 means “the event has not happened yet”. With 1 the wait would pass immediately and B could run first.',
      'zh-TW': '初始值 0 表示「事件尚未發生」。若設為 1，wait 會立刻通過，B 就可能先執行。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'deadlock' },
    prompt: {
      en: 'Both threads take two semaphores, one in the order a, b and the other in the order b, a. What can go wrong?',
      'zh-TW': '兩個執行緒各取兩個號誌，一個依 a、b 的順序，另一個依 b、a 的順序。可能出什麼問題？',
    },
    options: [
      {
        en: 'Deadlock: each holds one semaphore and waits for the other',
        'zh-TW': '死結：各持有一個號誌，並等待對方持有的那一個',
      },
      { en: 'Nothing: semaphores are always safe', 'zh-TW': '沒問題：號誌永遠安全' },
      {
        en: 'Both enter the critical section together, because each holds one of the semaphores',
        'zh-TW': '兩者同時進入臨界區，因為各自都拿到了一個號誌',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Semaphores give mutual exclusion but not deadlock freedom. Acquire several semaphores in one global order. The Verifier tab finds a schedule that deadlocks.',
      'zh-TW':
        '號誌提供互斥（mutual exclusion），但不保證不會死結（deadlock）。取得多個號誌時應遵循同一個全域順序。「驗證器」頁籤可以找出造成死結的排程。',
    },
  },
];

export default quiz;
