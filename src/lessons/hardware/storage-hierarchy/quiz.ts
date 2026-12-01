import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A cache hit costs 1 ns; a miss takes 100 ns in total (99 ns more than a hit). With a 95% hit rate, what is the average access time in ns?',
      'zh-TW':
        '快取命中（cache hit）花 1 ns；未命中總共要花 100 ns（比命中多 99 ns）。命中率（hit ratio）為 95% 時，平均存取時間是多少 ns？',
    },
    answer: 5.95,
    tolerance: 0.1,
    unit: 'ns',
    explanation: {
      en: '0.95 × 1 + 0.05 × 100 = 5.95 ns, the same as AMAT (average memory access time) = 1 + 0.05 × 99. Even 5% misses dominate the average, which is why hit rate matters so much.',
      'zh-TW':
        '0.95 × 1 + 0.05 × 100 = 5.95 ns，與 AMAT（average memory access time，平均記憶體存取時間）= 1 + 0.05 × 99 相同。即使只有 5% 的未命中，也主導了平均值，這就是命中率如此重要的原因。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do caches work for most programs?',
      'zh-TW': '為什麼快取對大多數程式有效？',
    },
    options: [
      {
        en: 'Locality: data used recently, or stored nearby, is likely to be used soon',
        'zh-TW': '區域性：最近用過或位置相近的資料，很可能馬上又會用到',
      },
      { en: 'Caches are larger than memory', 'zh-TW': '快取比記憶體大' },
      { en: 'Programs only use registers', 'zh-TW': '程式只用暫存器' },
      {
        en: 'The OS preloads each program’s files into the cache before the program starts',
        'zh-TW': '作業系統會在程式啟動前，先把它的檔案預先載入快取',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A scan that never returns to a block (try the second pattern) gets almost no benefit from a cache.',
      'zh-TW': '從不回頭使用同一區塊的掃描（試試第二種模式）幾乎得不到快取的好處。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In a write-back cache, a block was written in L1. Until it is evicted, what is true of the copy in main memory?',
      'zh-TW':
        '在 write-back（寫回）快取中，某個區塊在 L1 被寫入。在它被逐出之前，主記憶體（main memory）中的那份副本是什麼狀況？',
    },
    options: [
      { en: 'It is stale — it still holds the old value', 'zh-TW': '它是過期的：仍然是舊的值' },
      {
        en: 'It is already updated, because every write goes to both levels',
        'zh-TW': '已經更新了，因為每次寫入都會寫到兩層',
      },
      { en: 'It has been deleted', 'zh-TW': '它已被刪除' },
      { en: 'It is encrypted', 'zh-TW': '它被加密了' },
    ],
    answer: 0,
    explanation: {
      en: 'That is the price of write-back: it saves memory traffic but creates inconsistent copies. With several CPUs this needs a coherence protocol (see Multiprocessors and Cache Coherence).',
      'zh-TW':
        '這就是 write-back 的代價：節省了記憶體流量，卻造成副本不一致。有多顆 CPU 時，需要快取一致性（cache coherence）協定（見「多處理器架構與快取一致性」）。',
    },
  },
];

export default quiz;
