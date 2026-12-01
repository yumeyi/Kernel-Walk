import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'How does the VFS (virtual file system) call the right read function for ext4, FAT (File Allocation Table) or NFS without knowing the file-system type?',
      'zh-TW':
        'VFS（virtual file system，虛擬檔案系統）如何在不知道檔案系統（file system）類型的情況下，呼叫 ext4、FAT（File Allocation Table，檔案配置表）或 NFS 正確的讀取函式？',
    },
    options: [
      {
        en: 'A big switch on the file-system type in every system call',
        'zh-TW': '每個系統呼叫裡都有一個針對檔案系統類型的大 switch',
      },
      {
        en: 'Through a table of function pointers (f_op) filled in when the file is opened',
        'zh-TW': '透過在開啟檔案時填好的函式指標表（f_op）',
      },
      {
        en: 'Each file system registers a system call of its own, and libc picks the right one',
        'zh-TW': '每個檔案系統各自註冊一個系統呼叫，由 libc 選擇正確的那個',
      },
      { en: 'The disk firmware decides', 'zh-TW': '由磁碟韌體決定' },
    ],
    answer: 1,
    explanation: {
      en: 'It is object-oriented design in C: each file-system type supplies its own operations table, and generic code calls through the pointer.',
      'zh-TW':
        '這是用 C 實作的物件導向設計：每種檔案系統提供自己的操作表，通用程式碼透過指標呼叫。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which VFS object represents one open file with its current position?',
      'zh-TW': '哪一個 VFS 物件代表一個開啟的檔案及其目前位置？',
    },
    options: [
      { en: 'superblock', 'zh-TW': 'superblock' },
      { en: 'inode', 'zh-TW': 'inode' },
      { en: 'dentry', 'zh-TW': 'dentry' },
      { en: 'file', 'zh-TW': 'file' },
    ],
    answer: 3,
    explanation: {
      en: 'The superblock is the volume, the inode is the file’s metadata, the dentry links a name to an inode; the file object is per open().',
      'zh-TW':
        'superblock 是磁碟區（volume），inode 是檔案的 metadata（中繼資料），dentry 把名稱連到 inode；file 物件則是每次 open() 一個。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can the same cp command copy from an NFS share to a FAT USB stick?',
      'zh-TW': '為什麼同一個 cp 指令可以把檔案從 NFS 共享複製到 FAT 隨身碟？',
    },
    options: [
      {
        en: 'cp detects both formats and switches to a copy routine written for each file system',
        'zh-TW': 'cp 會偵測兩邊的格式，並切換成為每種檔案系統各自撰寫的專用複製程式',
      },
      {
        en: 'It uses only generic open/read/write; the VFS routes each call to the right file system',
        'zh-TW': '它只用通用的 open/read/write；VFS 把每個呼叫轉給正確的檔案系統',
      },
      { en: 'FAT and NFS are the same format', 'zh-TW': 'FAT 與 NFS 是相同的格式' },
      { en: 'The shell converts the data', 'zh-TW': '由 shell 轉換資料' },
    ],
    answer: 1,
    explanation: {
      en: 'Applications are written against the VFS interface, so any mounted file system works with any program.',
      'zh-TW': '應用程式是針對 VFS 介面寫的，所以任何已掛載的檔案系統都能搭配任何程式使用。',
    },
  },
];

export default quiz;
