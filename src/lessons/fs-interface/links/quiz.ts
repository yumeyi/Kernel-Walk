import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'hard' },
    prompt: {
      en: 'A file has one name. You run ln to give it a second hard link, then rm one of the two names. What is the inode’s link count now?',
      'zh-TW':
        '一個檔案原本有一個名稱。你執行 ln 再建立一個硬連結（hard link），然後 rm 掉兩個名稱之一。這時 inode 的連結數是多少？',
    },
    answer: 1,
    explanation: {
      en: '1 + 1 = 2 names, minus 1 = 1. The data is freed only when the count reaches 0, as the preset’s final rm shows.',
      'zh-TW':
        '1 + 1 = 2 個名稱，再減 1 = 1。連結數降到 0 才會釋放資料，範例最後一次 rm 就會看到。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'dangling' },
    prompt: {
      en: 'You `ln -s a s`, then `mv a b`. What does `cat s` do?',
      'zh-TW': '你執行 `ln -s a s`，再執行 `mv a b`。`cat s` 會怎樣？',
    },
    options: [
      {
        en: 'Prints the file — the link follows the inode',
        'zh-TW': '印出檔案內容：連結會跟著 inode',
      },
      {
        en: 'Fails with ENOENT: the link still stores the old name “a”',
        'zh-TW': '以 ENOENT 失敗：連結裡仍存著舊名稱「a」',
      },
      {
        en: 'Fails with EPERM, because the link now points into another directory',
        'zh-TW': '以 EPERM 失敗，因為連結現在指向另一個目錄',
      },
      {
        en: 'mv refuses because a symbolic link points at the file',
        'zh-TW': 'mv 會拒絕，因為有符號連結指向該檔案',
      },
    ],
    answer: 1,
    explanation: {
      en: 'A symbolic link stores a path, not an inode, and the path is resolved at each use. A hard link would still work because it points at the inode.',
      'zh-TW':
        '符號連結（symbolic link）存的是路徑，不是 inode，而路徑在每次使用時才解析。硬連結則仍有效，因為它指向 inode。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can a hard link not cross file systems?',
      'zh-TW': '為什麼硬連結不能跨檔案系統（file system）？',
    },
    options: [
      {
        en: 'Inode numbers are only meaningful inside one file system',
        'zh-TW': 'inode 編號只在同一個檔案系統內有意義',
      },
      { en: 'Hard links are stored in the superblock', 'zh-TW': '硬連結存在 superblock 裡' },
      {
        en: 'A hard link stores the target’s path, which another file system cannot resolve',
        'zh-TW': '硬連結存的是目標的路徑，另一個檔案系統無法解析它',
      },
      {
        en: 'The kernel forbids copying data between disks',
        'zh-TW': '核心禁止在磁碟之間複製資料',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A directory entry holds just an inode number, which names an inode in the same file system. A path (symbolic link) can lead anywhere, including other file systems.',
      'zh-TW':
        '目錄項目（directory entry）只存 inode 編號，而它指的是同一個檔案系統中的 inode。路徑（符號連結）則可以通往任何地方，包括其他檔案系統。',
    },
  },
];

export default quiz;
