import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which file system keeps the chain of clusters of every file in one global table at the start of the volume?',
      'zh-TW':
        '哪一種檔案系統（file system）把每個檔案的叢集（cluster）鏈，放在磁碟區（volume）開頭的一張全域表中？',
    },
    options: [
      { en: 'FAT', 'zh-TW': 'FAT' },
      { en: 'ext4', 'zh-TW': 'ext4' },
      { en: 'NTFS', 'zh-TW': 'NTFS' },
      { en: 'All of them', 'zh-TW': '全部都是' },
    ],
    answer: 0,
    explanation: {
      en: 'The table is the heart of FAT (File Allocation Table): entry n holds the cluster after n. ext4 uses extents in inodes and NTFS uses runs in MFT (master file table) records.',
      'zh-TW':
        '這張表是 FAT（File Allocation Table，檔案配置表）的核心：項目 n 存放 n 之後的叢集。ext4 在 inode 中用 extent，NTFS 在 MFT（master file table，主檔案表）記錄中用 run。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can a FAT volume not have hard links?',
      'zh-TW': '為什麼 FAT 磁碟區不可能有硬連結（hard link）？',
    },
    options: [
      {
        en: 'Metadata lives in the directory entry; there is no inode for two names to share',
        'zh-TW': 'metadata 存在目錄項目裡，沒有可讓兩個名稱共用的 inode',
      },
      { en: 'FAT is read-only', 'zh-TW': 'FAT 是唯讀的' },
      { en: 'Hard links need a journal', 'zh-TW': '硬連結需要日誌' },
      {
        en: 'Its 32-bit cluster numbers fill the directory entry, leaving no room for a link count',
        'zh-TW': '32 位元的叢集編號占滿了目錄項目，沒有空間再放連結數',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A hard link is a second name for one inode. Without inodes, sharing a file would need a different mechanism.',
      'zh-TW': '硬連結是同一個 inode 的第二個名稱。沒有 inode，要共享檔案就需要別的機制。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What do ext4 and NTFS have in common that FAT lacks?',
      'zh-TW': 'ext4 與 NTFS 有哪項共同點是 FAT 沒有的？',
    },
    options: [
      {
        en: 'A metadata journal for crash recovery and per-file permissions',
        'zh-TW': '用於當機復原的 metadata 日誌，以及每個檔案的權限',
      },
      {
        en: 'A copy-on-write tree, so old versions of every file stay available',
        'zh-TW': '寫入時複製的樹狀結構，讓每個檔案的舊版本都保留下來',
      },
      { en: 'A boot sector', 'zh-TW': '開機磁區' },
      { en: 'Linear directories only', 'zh-TW': '只有線性目錄' },
    ],
    answer: 0,
    explanation: {
      en: 'Both journal their metadata and keep owners and permissions per file; FAT has neither (hence its use on removable media where simplicity and portability matter).',
      'zh-TW':
        '兩者都對 metadata（中繼資料）做日誌（journal），並為每個檔案保存擁有者與權限；FAT 兩者皆無（所以才用在重視簡單與可攜性的卸除式媒體上）。',
    },
  },
];

export default quiz;
