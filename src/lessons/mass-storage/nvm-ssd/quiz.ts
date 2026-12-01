import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'overwrite' },
    prompt: {
      en: 'Why can an SSD (solid-state drive) not simply overwrite a page in place?',
      'zh-TW': '為什麼 SSD（solid-state drive，固態硬碟）不能直接原地覆寫一個頁（page）？',
    },
    options: [
      {
        en: 'Flash must be erased (a whole block at a time) before a page can be programmed again',
        'zh-TW': '快閃記憶體必須先抹除（以整個區塊為單位），頁才能再次被寫入',
      },
      { en: 'The controller is too slow', 'zh-TW': '控制器太慢' },
      { en: 'Pages are write-protected by the OS', 'zh-TW': '頁被作業系統寫入保護' },
      {
        en: 'Each page can be written only once in its lifetime, so new data needs a new page',
        'zh-TW': '每一頁一生只能寫一次，所以新資料必須寫到新的頁',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A flash page can only change from erased to programmed. To rewrite it, its whole block must be erased first, which is slow and wears the cells. So the FTL (flash translation layer) writes the new data to a fresh page and marks the old one invalid.',
      'zh-TW':
        '快閃記憶體（flash memory）的頁只能從已抹除變成已寫入。要重寫它，必須先抹除整個區塊，既慢又會損耗記憶體單元。所以 FTL（flash translation layer，快閃記憶體轉譯層）把新資料寫到一個全新的頁，並把舊的標為無效。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'During garbage collection the SSD copies 3 valid pages out of a block to free it for the 1 page the host wanted to write. How many flash page writes happened for that one host write? (Count the host’s page too.)',
      'zh-TW':
        '垃圾回收（garbage collection）時，SSD 為了騰出一個區塊，先把其中 3 個有效頁複製出去，才有空間寫主機想寫的 1 頁。這一次主機寫入共造成幾次快閃頁寫入？（主機那一頁也要算。）',
    },
    answer: 4,
    explanation: {
      en: '3 copies + 1 host page = 4 page writes for 1 host write: write amplification of 4 for this operation.',
      'zh-TW':
        '3 次複製 + 1 個主機頁 = 4 次頁寫入，換來 1 次主機寫入：這次操作的寫入放大（write amplification）倍率為 4。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'trim' },
    prompt: {
      en: 'What does the TRIM command tell the SSD?',
      'zh-TW': 'TRIM 指令告訴 SSD 什麼？',
    },
    options: [
      {
        en: 'Erase these blocks right now, so the next write to them is fast',
        'zh-TW': '立刻把這些區塊抹除乾淨，好讓下一次寫入它們時速度更快',
      },
      { en: 'Compress the data of a file', 'zh-TW': '壓縮某個檔案的資料' },
      {
        en: 'These logical blocks are unused, so garbage collection need not keep their pages',
        'zh-TW': '這些邏輯區塊已不再使用，垃圾回收不必保留它們的頁',
      },
      { en: 'Move hot data to faster blocks', 'zh-TW': '把熱資料搬到較快的區塊' },
    ],
    answer: 2,
    explanation: {
      en: 'A file system that deletes a file normally only updates its own metadata; the SSD would keep copying the dead data during garbage collection. TRIM lets the SSD treat those pages as garbage immediately, which lowers write amplification.',
      'zh-TW':
        '檔案系統（file system）刪除檔案時，通常只更新自己的 metadata（中繼資料）；SSD 在垃圾回收時還會繼續複製那些已死的資料。TRIM 讓 SSD 立刻把那些頁當成垃圾，降低寫入放大。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'no-wear' },
    prompt: {
      en: 'What is the purpose of wear leveling?',
      'zh-TW': '損耗平均（wear leveling）的目的是什麼？',
    },
    options: [
      { en: 'Make reads faster', 'zh-TW': '讓讀取更快' },
      {
        en: 'Spread erases evenly over all blocks so none wears out early',
        'zh-TW': '讓抹除均勻分散到所有區塊，避免某些區塊提早壞掉',
      },
      {
        en: 'Keep write amplification at 1 by never moving data that is already stored',
        'zh-TW': '從不搬動已存的資料，讓寫入放大維持在 1',
      },
      { en: 'Keep the file system defragmented', 'zh-TW': '讓檔案系統保持沒有碎片' },
    ],
    answer: 1,
    explanation: {
      en: 'Each block survives a limited number of erases. Without leveling, hot data would wear out a few blocks while others stay fresh. Leveling spreads the wear, sometimes by moving cold data, at the cost of a little extra copying.',
      'zh-TW':
        '每個區塊能承受的抹除次數有限。沒有損耗平均時，熱資料會把少數區塊磨壞，其他區塊卻還很新。損耗平均讓損耗分散，有時要搬動冷資料，代價是多一點複製。',
    },
  },
];

export default quiz;
