import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'With Ricart–Agrawala and n = 5 processes, how many messages does one entry into the critical section cost?',
      'zh-TW':
        '使用 Ricart–Agrawala 且 n = 5 個行程時，進入臨界區（critical section）一次要花幾個訊息？',
    },
    answer: 8,
    explanation: {
      en: '2(n − 1) = 8: four REQUESTs and four OK replies. The centralized scheme needs only 3 messages, but depends on one coordinator.',
      'zh-TW':
        '2(n − 1) = 8：四個 REQUEST 與四個 OK 回覆。集中式只需要 3 個訊息，但倚賴單一協調者（coordinator）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which weakness do the centralized scheme and the token ring share?',
      'zh-TW': '集中式與權杖環（token ring）共有的弱點是什麼？',
    },
    options: [
      {
        en: 'If the coordinator or the token holder crashes, everything stops until recovery',
        'zh-TW': '協調者或持有權杖的行程當機時，整個機制停擺直到復原',
      },
      {
        en: 'They allow two processes in the section',
        'zh-TW': '它們允許兩個行程同時進入臨界區',
      },
      { en: 'They need synchronized clocks', 'zh-TW': '它們需要同步的時鐘' },
      {
        en: 'Each entry needs a message to every other process, so cost grows with the group size',
        'zh-TW': '每次進入都要傳訊息給其他所有行程，成本隨群組大小增加',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Both need a recovery protocol: an election for the coordinator (bully), regeneration of a lost token. Ricart–Agrawala has no special element but needs every process to answer.',
      'zh-TW':
        '兩者都需要復原協定：為協調者做選舉（霸道選舉演算法，bully algorithm）、重新產生遺失的權杖。Ricart–Agrawala 沒有特殊元素，但需要每個行程都回答。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In the bully algorithm, why does the highest-numbered live process always win?',
      'zh-TW': '在霸道選舉演算法中，為什麼編號最高的存活行程永遠獲勝？',
    },
    options: [
      {
        en: 'A process that hears ELECTION from a lower one answers OK and takes over; only the top one gets no OK',
        'zh-TW': '收到較低者的 ELECTION 就回 OK 並接手；只有最高者收不到 OK',
      },
      { en: 'It has the fastest CPU', 'zh-TW': '它的 CPU 最快' },
      { en: 'It is chosen at random', 'zh-TW': '它是隨機選出的' },
      {
        en: 'The election message travels around the ring, and the largest number seen on the way is kept',
        'zh-TW': '選舉訊息沿著環傳遞一整圈，沿途看到的最大編號會被保留並成為協調者',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Run the bully scenario: P2 starts, P3 and P4 answer OK, P4 finds nobody above it (P5 is down) and announces itself.',
      'zh-TW':
        '請執行「選舉：協調者當機」情境：P2 開始，P3 與 P4 回答 OK，P4 發現它上面沒有任何行程（P5 當機了），便宣告自己。',
    },
  },
];

export default quiz;
