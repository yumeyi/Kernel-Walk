import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What do the three semaphores empty, full and mutex stand for?',
      'zh-TW': 'empty、full、mutex 三個號誌（semaphore）分別代表什麼？', // term-ok: the semaphore is named mutex
    },
    options: [
      {
        en: 'empty counts free slots, full counts filled slots, mutex gives exclusive access to the buffer',
        'zh-TW': 'empty 計算空格數、full 計算已填格數、mutex 讓緩衝區一次只被一方存取', // term-ok: the semaphore is named mutex
      },
      {
        en: 'empty and full are flags, mutex counts items',
        'zh-TW': 'empty 與 full 是旗標，mutex 計算項目數', // term-ok: the semaphore is named mutex
      },
      {
        en: 'empty and full count the sleeping producers and consumers, mutex counts the items in the buffer',
        'zh-TW': 'empty 與 full 計算睡著的生產者與消費者數，mutex 計算緩衝區中的項目數', // term-ok: the semaphore is named mutex
      },
    ],
    answer: 0,
    explanation: {
      en: 'empty starts at N and the producer waits on it; full starts at 0 and the consumer waits on it; mutex starts at 1. empty + full always equals N when nobody is in the middle of an operation.',
      'zh-TW':
        'empty 初始為 N，由生產者等待；full 初始為 0，由消費者等待；mutex 初始為 1。沒有人處於操作中途時，empty + full 恆等於 N。', // term-ok: the semaphore is named mutex
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'The buffer has 3 slots and the consumer is idle. The producer runs wait(empty) four times. What is the value of empty afterwards?',
      'zh-TW':
        '緩衝區（buffer）有 3 格，消費者閒置。生產者連續執行 wait(empty) 四次後，empty 的值是多少？',
    },
    answer: -1,
    explanation: {
      en: '3 − 4 = −1. The first three waits pass; the fourth finds no free slot, the value goes negative and the producer sleeps.',
      'zh-TW': '3 − 4 = −1。前三次 wait 通過；第四次找不到空格，值變成負數，生產者進入睡眠。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'deadlock' },
    prompt: {
      en: 'The producer calls wait(mutex) before wait(empty). Why can this deadlock?',
      'zh-TW': '生產者先呼叫 wait(mutex) 再呼叫 wait(empty)。為什麼可能死結（deadlock）？', // term-ok: the semaphore is named mutex
    },
    options: [
      {
        en: 'With a full buffer the producer sleeps on empty while holding the mutex the consumer needs',
        'zh-TW': '緩衝區滿時，生產者持有消費者需要的互斥鎖並睡在 empty 上',
      },
      {
        en: 'Two producers would enter the critical section together',
        'zh-TW': '兩個生產者會同時進入臨界區',
      },
      {
        en: 'The consumer may signal empty before the producer waits on it, so that wake-up is lost',
        'zh-TW': '消費者可能在生產者等待 empty 之前就先 signal，這次喚醒因此遺失',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The order of the signals does not matter, but the order of the waits does. Always wait for the resource (empty/full) first and only then take the mutex, so no one sleeps while holding it. The Verifier tab finds the schedule.',
      'zh-TW':
        'signal 的順序不重要，wait 的順序卻很重要。永遠先等資源（empty／full），再拿互斥鎖（mutex），這樣就不會有人握著它睡覺。「驗證器」頁籤能找出這個排程。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'overflow' },
    prompt: {
      en: 'What goes wrong if the producer never waits on an empty semaphore?',
      'zh-TW': '如果生產者從不對 empty 號誌做 wait，會發生什麼事？',
    },
    options: [
      {
        en: 'It can overwrite items the consumer has not read yet',
        'zh-TW': '它可能覆寫消費者還沒讀取的項目',
      },
      {
        en: 'Nothing: the full semaphore already limits it',
        'zh-TW': '沒事：full 號誌已經限制了它',
      },
      {
        en: 'The consumer can read the same slot twice before it is refilled',
        'zh-TW': '消費者可能在格子重新填入之前讀到同一格兩次',
      },
    ],
    answer: 0,
    explanation: {
      en: 'full only stops the consumer from reading an empty slot. Only empty stops the producer from writing into a full one.',
      'zh-TW': 'full 只是防止消費者讀空格；只有 empty 能防止生產者寫入已滿的格子。',
    },
  },
];

export default quiz;
