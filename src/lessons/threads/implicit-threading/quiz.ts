import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Why can a thread pool be better than creating a new thread for every request?',
      'zh-TW': '為什麼執行緒池（thread pool）可能比「每個請求建立一個新執行緒」更好？',
    },
    options: [
      {
        en: 'Threads are created once and reused, and the pool size caps how many exist at the same time',
        'zh-TW': '執行緒只建立一次、重複使用，而且池的大小限制了同時存在的執行緒數量',
      },
      {
        en: 'Pool threads keep their stacks warm in the cache, so each request runs much faster',
        'zh-TW': '執行緒池的執行緒 stack 一直在快取中，每個請求都跑得快很多',
      },
      { en: 'A pool removes the need for a queue', 'zh-TW': '池讓佇列變得不必要' },
      { en: 'A pool lets requests skip waiting', 'zh-TW': '池讓請求不必等待' },
    ],
    answer: 0,
    explanation: {
      en: 'Creation costs time and memory, and unbounded threads can exhaust the system under load. The price is that requests may queue when all workers are busy.',
      'zh-TW':
        '建立執行緒要花時間與記憶體，而且負載高時不受限的執行緒可能耗盡系統資源。代價是所有工作執行緒都忙時，請求可能得排隊。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A pool has 2 workers. 8 requests of 3 ticks each arrive at the same moment. What is the total time to finish them?',
      'zh-TW': '池有 2 個工作執行緒。8 個各需 3 單位時間的請求同時到達。全部完成共需多少時間？',
    },
    options: [
      { en: '12 ticks', 'zh-TW': '12 單位時間' },
      { en: '24 ticks', 'zh-TW': '24 單位時間' },
      { en: '3 ticks', 'zh-TW': '3 單位時間' },
      { en: '8 ticks', 'zh-TW': '8 單位時間' },
    ],
    answer: 0,
    explanation: {
      en: '8 requests ÷ 2 workers = 4 rounds of 3 ticks = 12 ticks. The last two requests wait 9 ticks before they even start.',
      'zh-TW':
        '8 個請求 ÷ 2 個工作執行緒 = 4 輪，每輪 3 單位時間 = 12。最後兩個請求要等 9 單位時間才開始。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'When does OpenMP’s schedule(dynamic) beat schedule(static)?',
      'zh-TW': 'OpenMP 的 schedule(dynamic) 何時比 schedule(static) 更好？',
    },
    options: [
      {
        en: 'When iterations take very different amounts of time, so fixed blocks leave some threads idle',
        'zh-TW': '當各次迭代所需時間差異很大，固定區塊會讓部分執行緒閒置時',
      },
      { en: 'When every iteration costs the same', 'zh-TW': '當每次迭代的成本都相同時' },
      {
        en: 'Always, because threads take iterations from a shared queue at no extra cost',
        'zh-TW': '總是比較好，因為執行緒從共用佇列取工作不需額外成本',
      },
      { en: 'Only with a single thread', 'zh-TW': '只有在單一執行緒時' },
    ],
    answer: 0,
    explanation: {
      en: 'Dynamic scheduling balances the load at the price of a shared queue; with uniform iterations static is simpler and just as fast.',
      'zh-TW':
        '動態排程以共用佇列的代價來平衡負載；如果各次迭代成本均勻，static 更簡單，速度也一樣快。',
    },
  },
];

export default quiz;
