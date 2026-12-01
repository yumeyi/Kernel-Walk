import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is priority inversion?',
      'zh-TW': '什麼是優先權反轉（priority inversion）？',
    },
    options: [
      {
        en: 'A high-priority task waits for a lock held by a low one, which a medium task keeps off the CPU',
        'zh-TW': '高優先權任務等待低優先權任務持有的鎖，而中優先權任務讓持鎖者無法執行',
      },
      {
        en: 'The scheduler accidentally sorts the ready queue in reverse, running low priorities first',
        'zh-TW': '排程器不小心把就緒佇列反向排序，於是先執行低優先權的任務',
      },
      { en: 'Two tasks wait for each other forever', 'zh-TW': '兩個工作永遠互相等待' },
    ],
    answer: 0,
    explanation: {
      en: 'Nobody broke a rule: H waits for L’s lock, and M, which does not use the lock at all, has a higher priority than L. The effective priority order of H and M is inverted. It famously caused resets on the Mars Pathfinder lander in 1997.',
      'zh-TW':
        '沒有人違反規則：H 在等 L 的鎖，而完全不用這把鎖的 M，優先權比 L 高。H 與 M 的有效優先權就被顛倒了。它曾造成 1997 年火星探路者號登陸器反覆重新啟動。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the priority-inversion preset without inheritance, at which time does H finish? (With inheritance: 6.)',
      'zh-TW': '在「優先權反轉」範例中，沒有繼承時，H 在哪個時間結束？（有繼承時是 6。）',
    },
    answer: 12,
    explanation: {
      en: 'H blocks at 2, M runs ticks 3–8 (6 ticks) and finishes at 9, L runs tick 9 and releases the lock at time 10, and H runs ticks 10 and 11: it finishes at 12 instead of 6.',
      'zh-TW':
        'H 在 2 被阻塞（blocked），M 執行第 3–8 個 tick（共 6 個）並在時間 9 結束，L 執行第 9 個 tick，在時間 10 離開臨界區（critical section）並釋放鎖，H 執行第 10、11 個 tick：結束時間是 12，而不是 6。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does priority inheritance fix the problem?',
      'zh-TW': '優先權繼承（priority inheritance）如何解決這個問題？',
    },
    options: [
      {
        en: 'While H waits, L runs at H’s priority, so M cannot preempt it before it releases the lock',
        'zh-TW': 'H 等待期間，L 以 H 的優先權執行，M 無法在它釋放鎖之前搶占',
      },
      {
        en: 'H takes the lock away from L, and L redoes its critical section later at its own priority',
        'zh-TW': 'H 直接從 L 手上拿走鎖，L 之後再以自己的優先權重做臨界區',
      },
      { en: 'M is terminated', 'zh-TW': '把 M 終止' },
    ],
    answer: 0,
    explanation: {
      en: 'The borrowed priority lasts only while the lock is held and someone more important waits. Real-time mutexes (`PTHREAD_PRIO_INHERIT`, Linux `rt_mutex`) implement it, including chains of waiting.',
      'zh-TW':
        '借來的優先權只在持有鎖、而且有更重要的工作在等待時才存在。即時系統（real-time system）的互斥鎖（mutex；`PTHREAD_PRIO_INHERIT`、Linux 的 `rt_mutex`）都實作了它，也包含連鎖等待的情況。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does aging do against starvation?',
      'zh-TW': '老化（aging）如何對付飢餓（starvation）？',
    },
    options: [
      {
        en: 'It raises the priority of a task the longer it waits, until it gets the CPU',
        'zh-TW': '工作等得越久，優先權就越高，直到拿到 CPU',
      },
      {
        en: 'It lowers the priority of long-running tasks until they stop competing for the CPU',
        'zh-TW': '它降低長時間執行任務的優先權，直到它們不再搶 CPU',
      },
      { en: 'It removes the lock', 'zh-TW': '拿掉鎖' },
    ],
    answer: 0,
    explanation: {
      en: 'In the Starvation preset L waits until tick 12; with aging its priority passes that of the others at tick 8. Aging trades strict priority order for a guarantee that everybody eventually runs.',
      'zh-TW':
        '在「飢餓」範例中，L 要等到第 12 個 tick；用了老化，它的優先權在第 8 個 tick 就超過其他工作。老化犧牲了嚴格的優先順序，換來「每個人最終都會執行」的保證。',
    },
  },
];

export default quiz;
