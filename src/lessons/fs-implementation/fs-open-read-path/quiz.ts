import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'With completely cold caches, opening /home/me/a.txt (depth 3) takes how many disk reads in this model? Count directory inodes, directory blocks and the file’s inode.',
      'zh-TW':
        '快取完全是冷的，在這個模型中開啟 /home/me/a.txt（深度 3）需要幾次磁碟讀取？請計算目錄 inode、目錄區塊與檔案的 inode。',
    },
    answer: 7,
    explanation: {
      en: 'Root, home and me each need an inode read and a directory-block read (6), plus the inode of a.txt (1) = 7. Reading the data block afterwards makes 8.',
      'zh-TW':
        'root、home、me 各需一次 inode 讀取與一次目錄區塊讀取（6 次），再加上 a.txt 的 inode（1 次）= 7。之後讀取資料區塊則為 8。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the second open() of the same path usually cost almost no disk I/O?',
      'zh-TW': '為什麼同一路徑的第二次 open() 通常幾乎不需要磁碟 I/O？',
    },
    options: [
      {
        en: 'The directory and inode caches already hold the lookups',
        'zh-TW': '目錄快取與 inode 快取已經保存了查找結果',
      },
      {
        en: 'The kernel keeps every opened file open until reboot, so no lookup is needed',
        'zh-TW': '核心會讓每個開過的檔案一直開到重新開機，所以不必再查找',
      },
      { en: 'The disk remembers the last request', 'zh-TW': '磁碟記得上一次的請求' },
      {
        en: 'Paths are converted to inode numbers by the shell',
        'zh-TW': '路徑由 shell 轉成 inode 編號',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Caching name → inode lookups and the inode itself is what makes deep paths affordable.',
      'zh-TW': '快取「名稱 → inode」的查找結果與 inode 本身，深層路徑才負擔得起。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does read() use to find which disk block holds byte offset 5000 of a file with 4 KiB blocks?',
      'zh-TW': '區塊 4 KiB 時，read() 靠什麼找出位移量 5000 位於哪個磁碟區塊？',
    },
    options: [
      {
        en: 'The inode’s block pointers, indexed by 5000 / 4096 = logical block 1',
        'zh-TW': 'inode 的區塊指標，以 5000 / 4096 = 邏輯區塊 1 為索引',
      },
      { en: 'The directory entry', 'zh-TW': '目錄項目' },
      {
        en: 'The descriptor table entry, which stores the disk block of the current offset',
        'zh-TW': '檔案描述子表的項目，裡面直接記錄著目前位移量所對應的磁碟區塊編號',
      },
      { en: 'The superblock', 'zh-TW': 'superblock' },
    ],
    answer: 0,
    explanation: {
      en: 'The offset is divided by the block size to get the logical block; the inode (or its indirect blocks) maps it to a disk block.',
      'zh-TW': '位移量除以區塊大小得到邏輯區塊；inode（或它的間接區塊）把它對應到磁碟區塊。',
    },
  },
];

export default quiz;
