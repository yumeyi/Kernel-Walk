import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which of the four conditions is the one that ordinary lock-based programs break in practice?',
      'zh-TW': '以鎖為基礎的一般程式，實務上打破的是四個條件中的哪一個？',
    },
    options: [
      {
        en: 'Circular wait, by acquiring locks in a global order',
        'zh-TW': '循環等待，透過依全域順序取鎖',
      },
      { en: 'Mutual exclusion, by making every lock shared', 'zh-TW': '互斥，把每把鎖都變成共用' },
      {
        en: 'No preemption, by killing the thread that holds the lock',
        'zh-TW': '不可搶占，把持有鎖的執行緒殺掉',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A mutex must stay exclusive, locks cannot be taken away safely, and requesting everything at once wastes resources. A fixed order costs almost nothing at run time.',
      'zh-TW':
        '互斥鎖（mutex）必須維持獨占、鎖不能被安全地搶走，而一次要求全部資源又浪費資源。固定的順序在執行時期幾乎沒有成本。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Thread A takes locks a then b. Thread B takes b then c. Thread C takes c then a. Is there a potential deadlock?',
      'zh-TW':
        '執行緒 A 先取 a 再取 b；B 先取 b 再取 c；C 先取 c 再取 a。有潛在的死結（deadlock）嗎？',
    },
    options: [
      { en: 'Yes: a → b → c → a is a cycle', 'zh-TW': '有：a → b → c → a 是一個環' },
      {
        en: 'No: no two threads use the locks in opposite order',
        'zh-TW': '沒有：沒有任兩個執行緒以相反順序使用鎖',
      },
      { en: 'Only if there are more than three CPUs', 'zh-TW': '只有 CPU 超過三個時才有' },
    ],
    answer: 0,
    explanation: {
      en: 'If each thread takes its first lock, each waits for the next one’s lock. Cycles can involve any number of locks, so checking pairs is not enough (see the “Three-lock ring” case).',
      'zh-TW':
        '如果每個執行緒都拿到第一把鎖，就會各自等待下一個執行緒手上的鎖。環可以包含任意多把鎖，所以只檢查兩兩配對是不夠的（見「三把鎖的環」案例）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A thread takes four locks nested, a, b, c, d, in this order and holds each until the end. How many edges does it contribute to the lock-order graph (one for every lock taken while another is held)?',
      'zh-TW':
        '一個執行緒依序巢狀取得 a、b、c、d 四把鎖，並且各自持有到最後。它在鎖順序圖中貢獻幾條邊（每次在持有另一把鎖時取得一把鎖就算一條）？',
    },
    answer: 6,
    explanation: {
      en: 'Every earlier lock points to every later one: 3 + 2 + 1 = 6 edges (see the “Deep nesting” case). Whether you store all six or only the direct ones, the same locks stay reachable from each other.',
      'zh-TW':
        '每一把較早的鎖都指向每一把較晚的鎖：3 + 2 + 1 = 6 條邊（見「深層巢狀」案例）。不論儲存全部六條或只存直接相鄰的邊，鎖之間可到達的關係都一樣。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can a “trylock, and release everything on failure” protocol replace the lock order but introduce another problem?',
      'zh-TW': '為什麼「trylock，失敗就放掉全部」的協定可以取代鎖順序，卻會帶來另一個問題？',
    },
    options: [
      {
        en: 'Threads may retry in lock step forever (livelock)',
        'zh-TW': '執行緒可能步調一致地永遠重試（活結）',
      },
      { en: 'It makes the critical section unsafe', 'zh-TW': '它讓臨界區變得不安全' },
      {
        en: 'Each failed trylock turns the mutex into a spinlock for the rest of the program',
        'zh-TW': '每次 trylock 失敗，都會讓這個互斥鎖在程式其餘部分變成自旋鎖',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Never waiting while holding removes hold-and-wait (Arpaci-Dusseau’s and Silberschatz et al.’s textbooks file this protocol under no preemption instead; see the Conventions tab), but without a random or asymmetric back-off both threads can keep giving way to each other. See the Livelock lesson.',
      'zh-TW':
        '持有鎖時絕不等待，解除了持有並等待（hold and wait）；Arpaci-Dusseau 與 Silberschatz 等人的教科書則把這個協定歸在不可搶占，「約定」頁籤有說明。但如果沒有隨機或不對稱的退避，兩個執行緒可能一直彼此讓路。見活結（livelock）那一課。',
    },
  },
];

export default quiz;
