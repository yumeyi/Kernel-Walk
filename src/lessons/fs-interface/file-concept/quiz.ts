import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'You rename a file with `mv a.txt b.txt` inside one directory. What happens to its inode number and its data blocks?',
      'zh-TW': '在同一個目錄中用 `mv a.txt b.txt` 改名，檔案的 inode 編號與資料區塊會怎樣？',
    },
    options: [
      {
        en: 'Both stay the same; the directory entry is rewritten',
        'zh-TW': '兩者都不變，改寫的是目錄項目',
      },
      {
        en: 'A new inode number; the data blocks stay',
        'zh-TW': '換新的 inode 編號，資料區塊不動',
      },
      { en: 'The same inode; the data blocks are copied', 'zh-TW': 'inode 不變，資料區塊被複製' },
      {
        en: 'Both change, since the name is in the inode',
        'zh-TW': '兩者都變，因為名稱存在 inode 裡',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The name lives in the directory entry, which maps it to an inode number. Renaming within a file system rewrites that entry; the inode number and data blocks stay. Timestamps do change: the directory’s mtime and ctime, and on Linux file systems also the file’s ctime (its metadata changed), but not its mtime.',
      'zh-TW':
        '名稱存在目錄項目（directory entry）裡，由它對應到 inode 編號。同一檔案系統（file system）內改名只會改寫那個項目；inode 編號與資料區塊都不動。時間戳記則會變：目錄的 mtime 與 ctime，以及在 Linux 檔案系統上檔案本身的 ctime，因為它的 metadata（中繼資料）變了，但檔案的 mtime 不變。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A program decides a file is a directory by checking whether its name ends in “/”. Why is that wrong on UNIX?',
      'zh-TW': '某個程式用「名稱是否以 / 結尾」判斷檔案是不是目錄。為什麼這在 UNIX 上不對？',
    },
    options: [
      {
        en: 'Directories are marked by a “.dir” extension that the kernel adds, not by a slash',
        'zh-TW': '目錄的標記是核心加上的「.dir」副檔名，而不是結尾的斜線',
      },
      {
        en: 'The type is stored in the inode and returned in st_mode; the name says nothing reliable',
        'zh-TW': '類型存在 inode 並由 st_mode 回傳；名稱無法可靠地說明類型',
      },
      {
        en: 'Only the shell knows which files are directories',
        'zh-TW': '只有 shell 知道哪些是目錄',
      },
      { en: 'Directories are identified by their size', 'zh-TW': '目錄是用大小來辨識的' },
    ],
    answer: 1,
    explanation: {
      en: 'Use `stat()` and `S_ISDIR(st.st_mode)`. Names and extensions are conventions that the kernel never relies on.',
      'zh-TW':
        '應該用 `stat()` 加上 `S_ISDIR(st.st_mode)`。名稱與副檔名只是慣例，核心從不依賴它們。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: '`stat` reports Size: 5321 and Blocks: 16 (512-byte units). What does the difference mean?',
      'zh-TW': '`stat` 顯示 Size: 5321、Blocks: 16（以 512 位元組為單位）。兩者的差異代表什麼？',
    },
    options: [
      { en: 'The file is corrupted', 'zh-TW': '檔案已損毀' },
      {
        en: 'Space is allocated in whole blocks, so 5321 bytes occupy two 4 KiB blocks',
        'zh-TW': '空間以整個區塊配置，5321 位元組占用兩個 4 KiB 區塊',
      },
      {
        en: 'Blocks counts the sectors written since creation, including overwritten ones',
        'zh-TW': 'Blocks 計算的是建立後寫入過的磁區數，連覆寫過的也算在內',
      },
      {
        en: 'Size includes metadata but Blocks does not',
        'zh-TW': 'Size 含有 metadata，Blocks 則否',
      },
    ],
    answer: 1,
    explanation: {
      en: 'With 4 KiB blocks, 5321 bytes need two blocks = 8 KiB = 16 sectors. The reverse can happen too: a sparse file can have a large size but few blocks.',
      'zh-TW':
        '區塊為 4 KiB 時，5321 位元組需要兩個區塊 = 8 KiB = 16 個磁區（sector）。也可能反過來：稀疏檔案（sparse file）的大小很大，但配置的區塊很少。',
    },
  },
];

export default quiz;
