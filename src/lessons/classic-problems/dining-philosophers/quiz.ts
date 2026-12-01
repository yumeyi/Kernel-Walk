import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Five philosophers and five chopsticks; each needs two adjacent chopsticks to eat. What is the largest number of philosophers that can eat at the same time?',
      'zh-TW': '五位哲學家、五支筷子，每個人要拿到相鄰的兩支才能吃。最多可以有幾位同時用餐？',
    },
    answer: 2,
    explanation: {
      en: 'Each eater uses two chopsticks and there are only five, so at most ⌊5 / 2⌋ = 2 can eat. This is also why many philosophers are always waiting.',
      'zh-TW':
        '每位用餐者用掉兩支，而總共只有五支，所以最多 ⌊5 / 2⌋ = 2 位。這也是為什麼總有很多哲學家在等待。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'naive' },
    prompt: {
      en: 'Why does the naive solution (left, then right) deadlock?',
      'zh-TW': '為什麼天真的解法（先左後右）會死結（deadlock）？',
    },
    options: [
      {
        en: 'If all five take their left chopstick, each holds one and waits for its neighbor’s: a circular wait',
        'zh-TW': '如果五個人都拿起左筷子，每個人都握著一支，並等待鄰居手上的那一支：形成循環等待',
      },
      {
        en: 'Each philosopher keeps both chopsticks while thinking, so the neighbors can never get one',
        'zh-TW': '每位哲學家在思考時也一直握著左右兩支筷子不放，所以相鄰的人永遠拿不到筷子',
      },
      { en: 'Chopsticks cannot be released', 'zh-TW': '筷子無法被放下' },
    ],
    answer: 0,
    explanation: {
      en: 'All four Coffman conditions hold: mutual exclusion, hold and wait, no preemption and a circular wait. Each prevention strategy removes one of them. Use the first preset to see it.',
      'zh-TW':
        '四個 Coffman 條件全部成立：互斥（mutual exclusion）、持有並等待（hold and wait）、不可搶占（no preemption）與循環等待（circular wait）。每一種預防策略都拿掉其中一個。用第一個範例就能看到。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'ordered' },
    prompt: {
      en: 'Resource ordering (always take the lower-numbered chopstick first) prevents deadlock by removing which condition?',
      'zh-TW': '資源排序（永遠先拿編號較小的筷子）藉由拿掉哪一個條件來預防死結？',
    },
    options: [
      { en: 'Circular wait', 'zh-TW': '循環等待' },
      { en: 'Mutual exclusion', 'zh-TW': '互斥' },
      { en: 'Hold and wait', 'zh-TW': '持有並等待' },
    ],
    answer: 0,
    explanation: {
      en: 'If every thread acquires resources in increasing order, a cycle of waits would need some thread to wait for a smaller number than the one it holds, which never happens. This is the usual way to avoid lock-order deadlocks in real programs.',
      'zh-TW':
        '如果每個執行緒都依遞增順序取得資源，等待形成環就得有人去等比手上更小的編號，這永遠不會發生。這是實際程式中避免鎖順序死結的常用方法。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Does a deadlock-free solution also guarantee that nobody starves?',
      'zh-TW': '沒有死結的解法，是否也保證沒有人會飢餓？',
    },
    options: [
      {
        en: 'No: with repeated meals, an unlucky philosopher may be passed over forever',
        'zh-TW': '不保證：若重複用餐，倒楣的哲學家可能永遠被跳過',
      },
      {
        en: 'Yes: once deadlock is impossible, every hungry philosopher is guaranteed to eat eventually',
        'zh-TW': '會：只要不可能死結，每位飢餓的哲學家最後一定吃得到',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Deadlock means nobody can progress; starvation means somebody never does although others do. Fixing the second needs fairness, e.g. FIFO (first in, first out) waiting queues or a monitor-based solution that serves the hungriest first.',
      'zh-TW':
        '死結是沒有人能前進；飢餓是別人都在前進、唯獨某個人永遠沒有。要解決後者需要公平性，例如 FIFO（first in, first out，先進先出）等待佇列（wait queue），或以 monitor（監視器）讓最餓的人優先。',
    },
  },
];

export default quiz;
