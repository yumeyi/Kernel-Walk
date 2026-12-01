import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'stride', mode: 'stride' },
    prompt: {
      en: 'Using stride numerator `10,000`, what is the stride of a process holding `80` tickets?',
      'zh-TW': '若步幅常數分子為 `10,000`，持有 `80` 張彩券的行程其步幅（stride）是多少？',
    },
    answer: 125,
    tolerance: 0,
    explanation: {
      en: 'Stride = 10,000 / tickets = 10,000 / 80 = 125. More tickets produce a smaller stride, so its pass advances more slowly and it wins the CPU more often.',
      'zh-TW':
        '步幅 = 10,000 / 票數 = 10,000 / 80 = 125。票數越多、步幅越小，因此 pass 增加得較慢，能更常取得 CPU。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'fair-share-groups', mode: 'fair-share' },
    prompt: {
      en: 'In a Fair-Share scheduler with two equal-weight groups (50 vs 50), Group A has 1 process and Group B has 3 processes (all with 100 tickets). What percentage of CPU time does Group A’s single process receive?',
      'zh-TW':
        '在雙群組權重相等（50 vs 50）的公平分享排程器（scheduler）中，A 組有 1 個行程、B 組有 3 個行程（各持 100 張票）。A 組的單一行程會分到多少百分比的 CPU 時間？',
    },
    answer: 50,
    tolerance: 0.1,
    unit: '%',
    explanation: {
      en: 'Group A receives 50% of the CPU first, and its sole process receives 100% of Group A’s share = 50% (while each process in Group B gets 50% / 3 ≈ 16.7%).',
      'zh-TW':
        '群組層先依權重讓 A 組獲得 50% 的 CPU 時間，再由 A 組內唯一行程獨得該組全部配額，即 50%（B 組三個行程則各自平分 50%，約 16.7%）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does stride scheduling often beat lottery scheduling over short time intervals?',
      'zh-TW':
        '為什麼在較短的時間區間內，步幅排程（stride scheduling）通常比樂透排程（lottery scheduling）更準確？',
    },
    options: [
      {
        en: 'Stride is deterministic and keeps the error small at every step; lottery is only right on average',
        'zh-TW': '步幅排程是確定性的，每一步誤差都很小；樂透排程只在平均上正確',
      },
      {
        en: 'Lottery scheduling always starves processes with fewer than 50 tickets',
        'zh-TW': '樂透排程永遠會讓少於 50 張票的行程飢餓',
      },
      {
        en: 'Stride scheduling does not need any ticket or weight assignment',
        'zh-TW': '步幅排程完全不需要設定票數或權重',
      },
      {
        en: 'Lottery must redraw every ticket on each tick, so its overhead grows with the number of processes',
        'zh-TW': '樂透排程每個 tick 都要重抽所有彩券，成本隨行程數增加',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Random draws introduce variance over short runs (e.g. a 50/50 split can easily draw 8–4 over 12 ticks). Stride avoids randomness by advancing virtual pass counters.',
      'zh-TW':
        '隨機抽籤在短期內會有變異數（例如 1:1 比例在 12 次抽籤可能出現 8 比 4），步幅排程改以確定性的 pass 計數消除短期偏差。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which property makes lottery scheduling especially attractive when processes dynamically join or leave?',
      'zh-TW': '當行程頻繁動態加入或離開時，樂透排程的哪一項特性特別有利？',
    },
    options: [
      {
        en: 'There is no per-process pass value to initialize; only the ticket total changes',
        'zh-TW': '沒有需要初始化的 pass 值，只有彩券總數會改變',
      },
      {
        en: 'It guarantees zero context switches regardless of ticket ratios',
        'zh-TW': '不論票數比例為何都能保證零次 context switch',
      },
      {
        en: 'It prevents every child process from sharing memory',
        'zh-TW': '可防止任何子行程共享記憶體',
      },
      {
        en: 'Each process keeps its past winnings, so a newcomer is first compensated for the time it missed',
        'zh-TW': '每個行程會累積中獎次數，新加入者會先補回錯過的時間',
      },
    ],
    answer: 0,
    explanation: {
      en: 'With stride scheduling, a newly arriving process raises the question of what initial `pass` value to give it (setting `0` lets it monopolize CPU briefly). Lottery scheduling has no pass state to initialize.',
      'zh-TW':
        '步幅排程中，新加入的行程需要決定初始 `pass` 值（若直接設為 `0` 會先連續搶走 CPU）；樂透排程則完全沒有歷史狀態需要初始化。',
    },
  },
];

export default quiz;
