import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A file has fixed-size records, 4 records per block. With sequential access starting from the beginning, how many block reads are needed to fetch record 75?',
      'zh-TW':
        '檔案有固定長度的記錄，每個區塊 4 筆。從頭開始循序存取（sequential access），要取得第 75 筆記錄需要讀幾個區塊？',
    },
    answer: 19,
    explanation: {
      en: 'Record 75 is at index 74, i.e. in block ⌊74 / 4⌋ = 18 (counting from 0). Blocks 0…18 are 19 blocks.',
      'zh-TW': '第 75 筆的索引是 74，位在區塊 ⌊74 / 4⌋ = 18（從 0 算起），區塊 0…18 共 19 個。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does direct (relative) access require from the file?',
      'zh-TW': '直接（相對）存取對檔案有什麼要求？',
    },
    options: [
      {
        en: 'Records of fixed length (or another way to compute their position)',
        'zh-TW': '記錄長度固定（或有其他方式算出位置）',
      },
      {
        en: 'The whole file must be kept in memory so that any byte can be reached',
        'zh-TW': '整個檔案必須放在記憶體中，才能存取到任何位元組',
      },
      { en: 'A separate index file', 'zh-TW': '要有獨立的索引檔' },
      { en: 'The file must be on an SSD', 'zh-TW': '檔案必須放在 SSD 上' },
    ],
    answer: 0,
    explanation: {
      en: 'With fixed-size records, record k starts at byte (k − 1) × size, so lseek() can jump to it. With variable-length records you need an index or must scan.',
      'zh-TW':
        '記錄長度固定時，第 k 筆從位元組「(k − 1) × 長度」開始，lseek() 就能直接跳過去；記錄長度不一時，就需要索引或只能掃描。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do most operating systems offer only a byte stream with lseek() rather than built-in indexed files?',
      'zh-TW': '為什麼大多數作業系統只提供位元組串流與 lseek()，而不內建索引檔？',
    },
    options: [
      {
        en: 'Indexed files would require every disk to support records of a single fixed size',
        'zh-TW': '索引檔案需要每顆磁碟都支援單一固定大小的記錄',
      },
      {
        en: 'Databases can build indexes on top of direct access, keeping the kernel simple',
        'zh-TW': '資料庫可以在直接存取之上自己建索引，讓核心保持簡單',
      },
      { en: 'lseek() already sorts records by key', 'zh-TW': 'lseek() 已經會依鍵值排序記錄' },
      { en: 'Sequential access is always faster', 'zh-TW': '循序存取永遠比較快' },
    ],
    answer: 1,
    explanation: {
      en: 'Indexed organizations such as B-trees live in user space (databases, key–value stores). They use exactly the direct-access primitive shown here.',
      'zh-TW':
        'B-tree 這類索引結構存在使用者空間（資料庫、鍵值儲存），它們用的正是這裡示範的直接存取（direct access）原語。',
    },
  },
];

export default quiz;
