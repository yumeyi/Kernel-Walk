import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'In a copy-on-write tree of depth 3 (root, one inner level, leaves), how many new blocks does updating one leaf write?',
      'zh-TW':
        '在深度為 3（根、一層內部節點、葉）的寫入時複製（copy-on-write）樹中，更新一個葉區塊要寫幾個新區塊？',
    },
    answer: 3,
    explanation: {
      en: 'The new leaf, a new copy of its parent and a new root: one block per level. Everything else is shared with the old tree.',
      'zh-TW': '新的葉、它的父節點的新副本，以及新的根：每一層一個區塊。其餘都與舊的樹共用。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is taking a snapshot nearly free in a copy-on-write file system?',
      'zh-TW': '為什麼在寫入時複製的檔案系統（file system）中，建立快照幾乎不花成本？',
    },
    options: [
      {
        en: 'The old tree is never modified, so a snapshot only has to remember its root',
        'zh-TW': '舊的樹永遠不會被修改，所以快照只需要記住它的根',
      },
      { en: 'It copies the data to a faster disk', 'zh-TW': '它把資料複製到較快的磁碟' },
      { en: 'It compresses the whole file system', 'zh-TW': '它壓縮整個檔案系統' },
      {
        en: 'The snapshot is written lazily in the background, so taking it costs nothing up front',
        'zh-TW': '快照在背景中慢慢寫出，所以建立當下完全不用付出成本',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Space is consumed only as the live tree diverges from the snapshot: each update keeps the old path alive.',
      'zh-TW': '只有在使用中的樹與快照分歧時才會消耗空間：每次更新都讓舊的路徑繼續存在。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a log-structured file system need a segment cleaner?',
      'zh-TW':
        // term-ok: the gloss covers the whole term, as in the glossary
        '為什麼 log-structured 檔案系統（日誌結構檔案系統）需要清理程式來清理 segment（區段）？',
    },
    options: [
      {
        en: 'Rewrites leave dead blocks in old segments; live blocks must be copied out to free them',
        'zh-TW': '改寫會在舊 segment 留下死區塊，必須搬走仍有效的區塊才能釋放 segment',
      },
      {
        en: 'Each segment must be compacted after every write so that the log always stays in sorted order',
        'zh-TW': '每次寫入後都必須壓縮 segment，讓日誌維持在依位址排序的狀態',
      },
      { en: 'To check permissions', 'zh-TW': '檢查權限' },
      { en: 'To flush the TLB', 'zh-TW': '清空 TLB' },
    ],
    answer: 0,
    explanation: {
      en: 'Cleaning costs extra writes (write amplification), and the cost rises steeply when the disk is nearly full and segments contain mostly live data.',
      'zh-TW':
        '清理要多付寫入成本（寫入放大），當磁碟幾乎全滿、segment 裡大多是存活資料時，成本會急遽上升。',
    },
  },
];

export default quiz;
