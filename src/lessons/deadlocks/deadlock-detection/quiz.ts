import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'How does the detection algorithm differ from the Banker’s safety algorithm?',
      'zh-TW': "偵測演算法和銀行家演算法（banker's algorithm）的安全檢查有什麼不同？",
    },
    options: [
      {
        en: 'It checks current requests, not declared maximums, and finds deadlocks that already exist',
        'zh-TW': '它看的是目前的請求而非宣告的最大值，找出已經存在的死結',
      },
      {
        en: 'It needs every process to declare its maximum in advance',
        'zh-TW': '它需要每個行程事先宣告最大需求',
      },
      {
        en: 'It runs the same safety check, but only when a process asks for more than it declared',
        'zh-TW': '它執行同樣的安全性檢查，只是在行程要求超過宣告量時才執行',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Detection is optimistic: a process that can be satisfied now is assumed to finish. Avoidance (Banker’s) is pessimistic: it assumes processes may ask for their full maximum.',
      'zh-TW':
        '偵測是樂觀的：現在能被滿足的行程就假設它會完成。避免（銀行家演算法）則是悲觀的：假設行程可能要求到它的最大需求。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'deadlock' },
    prompt: {
      en: 'In the example where P1 asks for one more A, which processes are deadlocked?',
      'zh-TW': '在 P1 多要一個 A 的範例中，哪些行程死結（deadlock）？',
    },
    options: [
      { en: 'P0, P1, P2 and P4 (P3 can still finish)', 'zh-TW': 'P0、P1、P2、P4（P3 仍能完成）' },
      {
        en: 'Only P1, because it made the request that cannot be met',
        'zh-TW': '只有 P1，因為是它提出了無法滿足的請求',
      },
      { en: 'All five processes', 'zh-TW': '全部五個行程' },
    ],
    answer: 0,
    explanation: {
      en: 'P3 has an empty request, so it finishes and releases (1, 1, 2). Work is then (1, 1, 2): P0, P1 and P2 each need two A and P4 needs two B, so they wait for each other’s resources.',
      'zh-TW':
        'P3 的要求是空的，所以它能完成並釋放 (1, 1, 2)。此時 Work 是 (1, 1, 2)：P0、P1、P2 各需要兩個 A，P4 需要兩個 B，所以它們互相等待彼此持有的資源。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'abort-one' },
    prompt: {
      en: 'In the same deadlocked state, how many processes does “abort one at a time” (victim = most units held) have to abort?',
      'zh-TW': '同一個死結狀態中，「一次中止一個」（犧牲者＝持有最多單位者）必須中止幾個行程？',
    },
    answer: 1,
    explanation: {
      en: 'P0 holds the most (4 units). Aborting it releases (1, 1, 2); together with what P3 returns, Work becomes (2, 2, 4), enough for P1, then P2 and P4. Aborting all four deadlocked processes would be wasteful.',
      'zh-TW':
        'P0 持有最多（4 個單位）。中止它會釋放 (1, 1, 2)；加上 P3 歸還的資源，Work 變成 (2, 2, 4)，足夠讓 P1 完成，接著 P2 與 P4 也能完成。把四個死結的行程全部中止就太浪費了。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a system that runs detection need a policy for how often to run it?',
      'zh-TW': '為什麼執行偵測的系統需要決定多久執行一次？',
    },
    options: [
      {
        en: 'Running it often costs CPU time; running it rarely leaves deadlocks unresolved longer',
        'zh-TW': '常跑會耗費 CPU 時間；少跑則讓死結更久沒被處理',
      },
      { en: 'Detection only works once per boot', 'zh-TW': '偵測每次開機只能執行一次' },
      {
        en: 'Each run must freeze all processes, so it can only be done when the system is idle',
        'zh-TW': '每次執行都要凍結所有行程，所以只能在系統閒置時進行',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Typical triggers are “every few minutes”, “when CPU use drops” or “when a request cannot be granted immediately”.',
      'zh-TW': '常見的觸發時機有「每隔幾分鐘」、「CPU 使用率下降時」或「要求無法立刻滿足時」。',
    },
  },
];

export default quiz;
