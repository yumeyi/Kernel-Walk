import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A 16 TiB disk has 4 KiB blocks. How many MiB does a bit vector with one bit per block occupy?',
      'zh-TW': '16 TiB 的磁碟、區塊 4 KiB。每個區塊一個位元的位元向量（bit vector）要占多少 MiB？',
    },
    answer: 512,
    explanation: {
      en: '16 TiB / 4 KiB = 2⁴⁴ / 2¹² = 2³² blocks; 2³² bits = 2²⁹ bytes = 512 MiB. File systems such as ext4 therefore keep one bitmap per block group and read only the pieces they need.',
      'zh-TW':
        '16 TiB / 4 KiB = 2⁴⁴ / 2¹² = 2³² 個區塊；2³² 位元 = 2²⁹ 位元組 = 512 MiB。因此 ext4 等檔案系統為每個區塊群組（block group）各存一份 bitmap（位元圖），只讀入需要的部分。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main cost of the linked free list when allocating many blocks?',
      'zh-TW': '配置很多區塊時，鏈結空閒串列的主要成本是什麼？',
    },
    options: [
      {
        en: 'The whole list must be loaded into memory and sorted before any block can be handed out',
        'zh-TW': '必須先把整個串列載入記憶體並排序，才能配出任何一個區塊',
      },
      {
        en: 'Finding the next free block means reading the current one: one disk read per block',
        'zh-TW': '要找下一個空閒區塊就得讀目前這個：每個區塊一次磁碟讀取',
      },
      { en: 'It cannot free blocks', 'zh-TW': '它無法釋放區塊' },
      { en: 'It wastes half of the disk', 'zh-TW': '它浪費一半的磁碟' },
    ],
    answer: 1,
    explanation: {
      en: 'The pointers live inside the free blocks themselves, which costs no extra space but makes allocation sequential and I/O-bound. Grouping reads one block per G addresses.',
      'zh-TW':
        '指標存在空閒區塊本身，不需要額外空間，卻讓配置變成循序且受 I/O 限制。分組則是每讀一個區塊就得到 G 個位址。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'For the same amount of free space, when does the counting scheme (start, length pairs) need the fewest entries?',
      'zh-TW': '在空閒空間總量相同時，計數（起點、長度成對）在什麼情況下需要的項目最少？',
    },
    options: [
      {
        en: 'When free space is made of a few long contiguous runs',
        'zh-TW': '空閒空間由少數幾段很長的連續區塊組成時',
      },
      { en: 'When free blocks are scattered one by one', 'zh-TW': '空閒區塊零星分散時' },
      { en: 'When every request asks for a single block', 'zh-TW': '每次請求都只要一個區塊時' },
      {
        en: 'When most blocks are free but no two free blocks are adjacent',
        'zh-TW': '大多數區塊空閒、但沒有任何兩個空閒區塊相鄰的時候',
      },
    ],
    answer: 0,
    explanation: {
      en: 'One pair describes a whole run. If free blocks are isolated, each pair covers one block and the list is larger than a bitmap.',
      'zh-TW':
        '一對資料就能描述一整段。若空閒區塊都是孤立的，每一對只涵蓋一個區塊，串列反而比 bitmap（位元圖）大。',
    },
  },
];

export default quiz;
