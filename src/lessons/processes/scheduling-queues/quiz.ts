import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'long-term' },
    prompt: {
      en: 'Which scheduler controls the degree of multiprogramming (how many processes are in memory)?',
      'zh-TW':
        '哪一種排程器（scheduler）控制 degree of multiprogramming（多元程式程度，也就是記憶體中有多少行程）？',
    },
    options: [
      { en: 'The long-term (job) scheduler', 'zh-TW': '長程（工作）排程器' },
      { en: 'The short-term (CPU) scheduler', 'zh-TW': '短程（CPU）排程器' },
      { en: 'The disk scheduler', 'zh-TW': '磁碟排程器' },
      { en: 'The dispatcher', 'zh-TW': '派送器' },
    ],
    answer: 0,
    explanation: {
      en: 'It decides which jobs are admitted into memory. The medium-term scheduler adjusts it later by swapping processes out and in.',
      'zh-TW':
        '它決定哪些工作被接納進記憶體。中程排程器（medium-term scheduler）之後再透過換出（swap out）與換入（swap in）來調整。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must the short-term scheduler be very fast?',
      'zh-TW': '為什麼短程排程器（short-term scheduler）必須非常快？',
    },
    options: [
      {
        en: 'It runs every few milliseconds, so its time is overhead taken from every process',
        'zh-TW': '它每隔幾毫秒就執行一次，所以它花的時間是從每個行程身上拿走的 overhead',
      },
      { en: 'It runs only once per day', 'zh-TW': '它一天只執行一次' },
      { en: 'It manages the disk', 'zh-TW': '它管理磁碟' },
      {
        en: 'It must finish before the next disk interrupt, or the disk request is lost',
        'zh-TW': '它必須在下一個磁碟中斷到來之前完成工作，否則那個磁碟請求就會遺失',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The long-term scheduler runs seconds or minutes apart and can afford to be slow and careful.',
      'zh-TW': '長程排程器（long-term scheduler）的執行間隔是數秒或數分鐘，可以慢而仔細。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'cpu-io' },
    prompt: {
      en: 'Where does a process go when its disk request finishes?',
      'zh-TW': '行程的磁碟要求完成後，它去哪裡？',
    },
    options: [
      { en: 'Back to the ready queue', 'zh-TW': '回到就緒佇列' },
      { en: 'Directly onto the CPU', 'zh-TW': '直接放到 CPU 上' },
      { en: 'To the job pool', 'zh-TW': '到工作池' },
      { en: 'It terminates', 'zh-TW': '它結束' },
    ],
    answer: 0,
    explanation: {
      en: 'It must compete for the CPU again; the short-term scheduler decides when it runs.',
      'zh-TW': '它必須再次競爭 CPU；何時執行由短程排程器決定。',
    },
  },
];

export default quiz;
