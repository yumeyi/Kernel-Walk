import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Process P2 has Lamport clock 1 and receives a message stamped 4. What is its clock after the receive?',
      'zh-TW': '行程 P2 的 Lamport 時鐘是 1，收到一個時間戳記為 4 的訊息。接收之後它的時鐘是多少？',
    },
    answer: 5,
    explanation: {
      en: 'L = max(1, 4) + 1 = 5. Receiving must produce a timestamp larger than the send’s (4), so the slow clock jumps forward. See the “slow process jumps ahead” scenario.',
      'zh-TW':
        'L = max(1, 4) + 1 = 5。接收必須產生比傳送（4）更大的時間戳記，所以慢的時鐘往前跳。請看「慢的行程在收到訊息時一口氣跳上去」情境。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'If L(a) < L(b), what can you conclude?',
      'zh-TW': '如果 L(a) < L(b)，能下什麼結論？',
    },
    options: [
      {
        en: 'Only that b did not happen before a; a may have happened before b, or they may be concurrent',
        'zh-TW': '只能說 b 沒有先於 a 發生；a 可能先於 b，也可能兩者是並行的',
      },
      {
        en: 'a happened before b, because clocks only grow along causal chains',
        'zh-TW': 'a 發生在 b 之前，因為時鐘只會沿著因果鏈增加',
      },
      {
        en: 'a happened at an earlier real time, because Lamport clocks follow physical time',
        'zh-TW': 'a 在真實時間上比較早發生，因為 Lamport 時鐘會跟著實體時間走',
      },
      { en: 'a caused b', 'zh-TW': 'a 導致了 b' },
    ],
    answer: 0,
    explanation: {
      en: 'The rule is one-directional: a → b implies L(a) < L(b), not the reverse. Vector clocks are needed to recognize concurrency (see the “concurrent events” scenario).',
      'zh-TW':
        '這條規則是單向的：a → b 蘊含 L(a) < L(b)，反過來則不成立。要辨認並行（concurrency），需要向量時鐘（見「並行的事件還是被排出了順序」情境）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can Lamport timestamps give a total order of all events, and why is it arbitrary for concurrent events?',
      'zh-TW': '為什麼 Lamport 時間戳記能給出所有事件的全序，而且對並行事件而言這個順序是任意的？',
    },
    options: [
      {
        en: 'Ties go to the lower process id; concurrent events have no causal order to respect',
        'zh-TW': '同值時以行程編號決勝；並行事件之間沒有必須遵守的因果順序',
      },
      {
        en: 'The clocks are periodically synchronized to real time, which makes simultaneous events rare',
        'zh-TW': '時鐘會定期與真實時間同步，使同時發生的事件很少見，所以順序自然唯一',
      },
      { en: 'Because messages arrive instantly', 'zh-TW': '因為訊息瞬間抵達' },
      { en: 'It is not a total order', 'zh-TW': '它不是全序' },
    ],
    answer: 0,
    explanation: {
      en: 'Every process computes the same order from the same timestamps, which is what protocols such as distributed mutual exclusion need — and the next lesson uses exactly this.',
      'zh-TW':
        '每個行程從同樣的時間戳記算出相同的順序，這正是分散式互斥（mutual exclusion）這類協定所需要的——下一課就是用這個。',
    },
  },
];

export default quiz;
