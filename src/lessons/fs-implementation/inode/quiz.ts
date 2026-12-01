import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'classic' },
    prompt: {
      en: 'Blocks are 4 KiB and pointers 4 bytes. How many pointers fit in one indirect block?',
      'zh-TW': '區塊是 4 KiB、指標是 4 位元組。一個間接區塊能放幾個指標？',
    },
    answer: 1024,
    explanation: { en: '4096 ÷ 4 = 1024.', 'zh-TW': '4096 ÷ 4 = 1024。' },
  },
  {
    kind: 'number',
    prompt: {
      en: 'With 12 direct pointers and 4 KiB blocks, up to how many KiB of a file are reachable through the direct pointers alone?',
      'zh-TW': '有 12 個直接指標、區塊 4 KiB 時，單靠直接指標最多能涵蓋檔案的多少 KiB？',
    },
    answer: 48,
    explanation: {
      en: '12 × 4 KiB = 48 KiB, which is why small files need no index block at all.',
      'zh-TW': '12 × 4 KiB = 48 KiB，所以小檔案完全不需要索引區塊。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'classic' },
    prompt: {
      en: 'To read a byte in the double-indirect range (inode already in memory), how many disk reads are needed if nothing is cached?',
      'zh-TW':
        '要讀取雙層間接範圍內的一個位元組（inode 已在記憶體中），在完全沒有快取的情況下需要幾次磁碟讀取？',
    },
    options: [
      { en: '1', 'zh-TW': '1' },
      { en: '2', 'zh-TW': '2' },
      { en: '3', 'zh-TW': '3' },
      { en: '4', 'zh-TW': '4' },
    ],
    answer: 2,
    explanation: {
      en: 'Two index blocks (first and second level) plus the data block = 3. Caching the index blocks makes later reads cheaper.',
      'zh-TW': '兩個索引區塊（第一層與第二層）加上資料區塊 = 3。快取索引區塊會讓之後的讀取更便宜。',
    },
  },
];

export default quiz;
