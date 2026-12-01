import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'classic' },
    prompt: {
      en: 'Segment 2 has base 5200 and limit 900. What physical address does the logical address (2, 75) map to?',
      'zh-TW': 'segment（段）2 的基底是 5200、界限是 900。邏輯位址（2, 75）映射到哪個實體位址？',
    },
    answer: 5275,
    explanation: {
      en: '75 < 900, so the access is legal: 5200 + 75 = 5275.',
      'zh-TW': '75 < 900，存取合法：5200 + 75 = 5275。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'boundary' },
    prompt: {
      en: 'A segment has limit 16. Which offsets are legal?',
      'zh-TW': '某個 segment 的界限是 16。哪些位移（offset）是合法的？',
    },
    options: [
      { en: '0 to 16', 'zh-TW': '0 到 16' },
      { en: '0 to 15', 'zh-TW': '0 到 15' },
      { en: '1 to 16', 'zh-TW': '1 到 16' },
    ],
    answer: 1,
    explanation: {
      en: 'The limit is the size of the segment, so the offsets run from 0 to limit − 1. Load the Boundary example to see offset 16 trap.',
      'zh-TW':
        '界限是 segment 的大小，所以位移從 0 到界限 − 1。載入「邊界」範例，就能看到位移 16 陷入。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main difference between a logical address in paging and in segmentation?',
      'zh-TW': 'paging（分頁）與 segmentation（分段）的邏輯位址主要差在哪裡？',
    },
    options: [
      { en: 'Segmentation needs no table', 'zh-TW': 'segmentation 不需要任何表' },
      {
        en: 'Paging needs a base and limit per page, while segmentation needs only one table entry per process',
        'zh-TW': 'paging 的每一頁都需要基底與界限，segmentation 則每個行程只需一個表項',
      },
      {
        en: 'Segmentation addresses are (segment, offset) pairs of varying size; paging splits addresses into equal pages',
        'zh-TW': 'segmentation 的位址是（segment，位移）且大小不一；paging 則由硬體切成等大的 page',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Segments follow the program’s structure (code, stack, heap …) and vary in size; pages are an invisible fixed-size slicing.',
      'zh-TW':
        'segment 依程式的結構（程式碼、stack（堆疊）、heap（堆積）……）劃分且大小不一；page 則是看不見的固定大小切割。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which problem returns when segments are placed in physical memory without paging?',
      'zh-TW':
        '不搭配 paging、直接把 segment 放進實體記憶體（physical memory）時，會重新出現哪個問題？',
    },
    options: [
      { en: 'Internal fragmentation in every segment', 'zh-TW': '每個 segment 都有內部碎片' },
      { en: 'External fragmentation', 'zh-TW': '外部碎片' },
      { en: 'Page faults', 'zh-TW': 'Page fault' },
    ],
    answer: 1,
    explanation: {
      en: 'Segments have different sizes, so freeing and allocating them leaves holes, exactly as in contiguous allocation. Combining segmentation with paging (the next lessons) removes this.',
      'zh-TW':
        '各 segment 大小不同，釋放與配置後會留下空洞，與連續配置（contiguous allocation）一樣。把 segmentation 與 paging 結合（後續課程）就能解決。',
    },
  },
];

export default quiz;
