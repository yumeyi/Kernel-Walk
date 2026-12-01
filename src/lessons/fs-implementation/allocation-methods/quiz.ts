import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A file uses linked allocation. How many disk accesses does it take to read its logical block 10 (counting from 0), if the directory gives the first block?',
      'zh-TW':
        '某個檔案使用鏈結配置（linked allocation）。如果目錄給的是第一個區塊，要讀它的邏輯區塊 10（從 0 算起）需要幾次磁碟存取？',
    },
    answer: 11,
    explanation: {
      en: 'Each block holds the number of the next one, so blocks 0, 1, …, 10 must be read in turn: 11 accesses. Load the first preset to see it for block 8.',
      'zh-TW':
        '每個區塊都存著下一個區塊的編號，所以必須依序讀區塊 0、1、…、10：共 11 次。載入第一個範例可以看到讀區塊 8 的情況。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'The same read on an indexed file (index block not cached). How many disk accesses?',
      'zh-TW':
        '同樣的讀取，但對象是索引配置（indexed allocation）的檔案（索引區塊沒有快取）。需要幾次磁碟存取？',
    },
    answer: 2,
    explanation: {
      en: 'One access for the index block, one for the data block, regardless of k.',
      'zh-TW': '一次讀索引區塊、一次讀資料區塊，與 k 無關。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which method has external fragmentation problems for new files?',
      'zh-TW': '哪一種方法在建立新檔案時有外部碎片（external fragmentation）的問題？',
    },
    options: [
      { en: 'Contiguous allocation', 'zh-TW': '連續配置' },
      { en: 'Linked allocation with a FAT', 'zh-TW': '使用 FAT 的鏈結配置' },
      { en: 'Indexed allocation', 'zh-TW': '索引配置' },
    ],
    answer: 0,
    explanation: {
      en: 'A contiguous file needs one run of free blocks; free space split into small holes cannot be used (see the second preset). Linked, FAT (File Allocation Table) and indexed files can use any free block.',
      'zh-TW':
        '連續的檔案需要一整段空閒區塊；被切成小空洞的空閒空間就用不了（見第二個範例）。鏈結、FAT（File Allocation Table，檔案配置表）與索引的檔案可以使用任何空閒區塊。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is random access to a FAT file much cheaper than to a linked file with pointers inside the blocks?',
      'zh-TW': '為什麼隨機存取 FAT 檔案比存取「指標放在區塊裡」的鏈結檔案便宜得多？',
    },
    options: [
      {
        en: 'The chain lives in one table cached in memory, so following it needs no disk reads',
        'zh-TW': '鏈結集中在一張快取於記憶體的表中，走訪時不需讀磁碟',
      },
      {
        en: 'FAT stores each file’s blocks next to each other, so the offset gives the block directly',
        'zh-TW': 'FAT 把每個檔案的區塊放在一起，由位移量就能直接算出區塊位置',
      },
      { en: 'FAT files need no data blocks', 'zh-TW': 'FAT 檔案不需要資料區塊' },
    ],
    answer: 0,
    explanation: {
      en: 'The chain is the same, but the hops happen in memory. The price is that the table must be loaded and cached: for a large disk the FAT itself is big.',
      'zh-TW':
        '串列本身相同，但跳躍發生在記憶體中。代價是這張表必須載入並快取：磁碟很大時 FAT 本身也很大。',
    },
  },
];

export default quiz;
