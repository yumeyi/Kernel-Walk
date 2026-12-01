import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'How many conditions must hold at the same time for a deadlock to be possible?',
      'zh-TW': '要有可能發生死結（deadlock），必須同時成立的條件有幾個？',
    },
    answer: 4,
    explanation: {
      en: 'Mutual exclusion, hold and wait, no preemption, and circular wait (Coffman conditions). They are necessary: if even one is impossible, there can be no deadlock.',
      'zh-TW':
        '互斥（mutual exclusion）、持有並等待（hold and wait）、不可搶占（no preemption）與循環等待（Coffman 條件）。它們是必要條件：只要有一個不可能成立，就不會有死結。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does acquiring locks in a single global order prevent deadlock?',
      'zh-TW': '為什麼依單一的全域順序取得鎖，就能預防死結？',
    },
    options: [
      {
        en: 'A cycle would need someone holding a higher-numbered lock to wait for a lower one, which the order forbids',
        'zh-TW': '形成環需要有人持有較高編號的鎖卻等待較低編號的鎖，而順序禁止這樣',
      },
      {
        en: 'Each thread must then request all of its locks in one atomic step, which removes hold and wait',
        'zh-TW': '每個執行緒因此必須以一個不可分割的步驟要求所有的鎖，消除了持有並等待',
      },
      { en: 'It makes the locks faster', 'zh-TW': '它讓鎖變快' },
    ],
    answer: 0,
    explanation: {
      en: 'Compare the “Opposite order” and “Same order” versions in the simulator: with the same order T2 simply waits for a and the wait-for graph never closes into a cycle.',
      'zh-TW':
        '比較模擬器中的「相反順序」與「相同順序」：用相同順序時，T2 只是在 a 上等待，等待圖不會閉合成環。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'T1 holds lock a and waits for lock b, which T2 holds, while T2 is running normally. Is this a deadlock?',
      'zh-TW': 'T1 握著鎖 a，等待 T2 持有的鎖 b，而 T2 正在正常執行。這是死結嗎？',
    },
    options: [
      {
        en: 'No: T2 can finish and release b; there is no cycle yet',
        'zh-TW': '不是：T2 可以完成並釋放 b；目前還沒有環',
      },
      { en: 'Yes: hold and wait is enough', 'zh-TW': '是：持有並等待就夠了' },
      {
        en: 'Yes, once T1 has waited longer than T2’s time slice',
        'zh-TW': '是，只要 T1 等待的時間超過 T2 的時間配額',
      },
    ],
    answer: 0,
    explanation: {
      en: 'All four conditions must hold together. Hold-and-wait is present, but without a circular wait T2 is not waiting for T1, so it will release b eventually.',
      'zh-TW':
        '四個條件必須同時成立。這裡有持有並等待，但沒有循環等待：T2 並不在等 T1，所以它最後會釋放 b。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'The trylock version never deadlocks. Which condition does it remove?',
      'zh-TW': 'trylock 版本永遠不會死結。它拿掉了哪個條件？',
    },
    options: [
      {
        en: 'Hold and wait: a thread that fails to get its second lock releases the first',
        'zh-TW': '持有並等待：拿不到第二把鎖的執行緒會先放掉第一把',
      },
      {
        en: 'Mutual exclusion: trylock lets both threads hold the same lock at once',
        'zh-TW': '互斥：trylock 讓兩個執行緒可以同時持有同一把鎖',
      },
      {
        en: 'Circular wait: trylock makes every thread take the locks in the same order',
        'zh-TW': '循環等待：trylock 讓每個執行緒都以相同順序取得鎖',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A thread never waits while it holds a lock. (Arpaci-Dusseau’s and Silberschatz et al.’s textbooks file this protocol under no preemption instead: the thread preempts its own locks; see the Conventions tab.) It trades deadlock for a new risk: two threads can keep backing off in lock step (livelock), which is why real code adds randomized delays.',
      'zh-TW':
        '執行緒持有鎖時從不等待。（Arpaci-Dusseau 與 Silberschatz 等人的教科書則把這個協定歸在不可搶占：執行緒自己搶占手上的鎖，「約定」頁籤有說明。）它用新的風險取代了死結：兩個執行緒可能步調一致地不斷退避（活結，livelock），所以實際的程式會加上隨機延遲。',
    },
  },
];

export default quiz;
