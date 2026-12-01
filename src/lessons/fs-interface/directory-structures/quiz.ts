import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which problem does a two-level directory solve compared with a single-level directory?',
      'zh-TW': '和單層目錄相比，兩層目錄解決了什麼問題？',
    },
    options: [
      { en: 'Different users can use the same file name', 'zh-TW': '不同使用者可以使用相同的檔名' },
      {
        en: 'Files can be shared under several names by different users',
        'zh-TW': '不同使用者可以用多個名稱共用同一個檔案',
      },
      { en: 'Directories can be nested to any depth', 'zh-TW': '目錄可以巢狀到任意深度' },
      { en: 'Cycles can be detected', 'zh-TW': '可以偵測環' },
    ],
    answer: 0,
    explanation: {
      en: 'Each user gets a private namespace, which removes the naming collisions. Grouping files and sharing need the tree and graph structures.',
      'zh-TW':
        '每位使用者有自己的 namespace（命名空間），解決了名稱衝突。要分組與共享，則需要樹狀與圖狀結構。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'The current directory is /usr. Which path names /usr/bin/ls?',
      'zh-TW': '目前目錄是 /usr。哪一個路徑指的是 /usr/bin/ls？',
    },
    options: [
      { en: '/bin/ls', 'zh-TW': '/bin/ls' },
      { en: 'bin/ls', 'zh-TW': 'bin/ls' },
      { en: '/usr/usr/bin/ls', 'zh-TW': '/usr/usr/bin/ls' },
      { en: 'usr/bin/ls', 'zh-TW': 'usr/bin/ls' },
    ],
    answer: 1,
    explanation: {
      en: 'A relative path (no leading “/”) is looked up starting at the current directory: /usr, then bin, then ls. Absolute paths always start at the root.',
      'zh-TW':
        '相對路徑（開頭沒有 /）從目前目錄開始查找：/usr，再 bin，再 ls。絕對路徑（absolute path）一律從根目錄（root directory）開始。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is reference counting alone not enough to reclaim files in a general-graph directory?',
      'zh-TW': '為什麼在一般圖目錄中，只靠參照計數（reference count）無法回收檔案？',
    },
    options: [
      { en: 'Link counts can be negative', 'zh-TW': '連結數可能變成負的' },
      {
        en: 'A cycle keeps every member’s count above 0 even when nothing outside can reach it',
        'zh-TW': '環會讓每個成員的計數都大於 0，即使外面已經沒有任何路徑到得了它',
      },
      { en: 'Directories do not have link counts', 'zh-TW': '目錄沒有連結數' },
      {
        en: 'A file’s count can drop to 0 while it is still open, so it would be freed too early',
        'zh-TW': '檔案還在開啟使用中時，連結數就可能先降為 0，因此會被過早釋放',
      },
    ],
    answer: 1,
    explanation: {
      en: 'A garbage collector that marks everything reachable from the root and sweeps the rest solves it, but it is expensive on disk — which is why Linux and most UNIX systems do not let users create hard links to directories (only the kernel-maintained `.` and `..` entries).',
      'zh-TW':
        '標記從根目錄可到達的節點、再清除其餘節點的垃圾回收（garbage collection）可以解決，但在磁碟上代價很高，所以 Linux 與大多數 UNIX 不讓使用者對目錄建立硬連結（hard link），只有核心自己維護的 `.` 與 `..`。',
    },
  },
];

export default quiz;
