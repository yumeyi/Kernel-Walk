import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which structure does the kernel read first when it mounts a volume?',
      'zh-TW': '核心掛載磁碟區（volume）時，最先讀取哪個結構？',
    },
    options: [
      { en: 'The superblock (volume control block)', 'zh-TW': 'superblock（磁碟區控制區塊）' },
      {
        en: 'The root directory’s inode, since every path starts there',
        'zh-TW': '根目錄的 inode，因為所有路徑都從那裡開始',
      },
      { en: 'The per-process open-file table', 'zh-TW': '每個行程的開啟檔案表' },
      { en: 'The directory cache', 'zh-TW': '目錄快取' },
    ],
    answer: 0,
    explanation: {
      en: 'It says what kind of file system this is, its block size and where the other structures start.',
      'zh-TW': '它說明這是哪一種檔案系統（file system）、區塊大小，以及其他結構從哪裡開始。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which layer translates “logical block k of file F” into a physical block number?',
      'zh-TW': '哪一層把「檔案 F 的邏輯區塊 k」轉成實體區塊編號？',
    },
    options: [
      { en: 'Application programs', 'zh-TW': '應用程式' },
      { en: 'File-organization module', 'zh-TW': '檔案組織模組' },
      { en: 'Device', 'zh-TW': '裝置' },
      { en: 'Logical file system (metadata)', 'zh-TW': '邏輯檔案系統（metadata）' },
    ],
    answer: 1,
    explanation: {
      en: 'It knows the allocation method and the free-space map. The basic file system then reads that block number through the cache and the driver.',
      'zh-TW': '它知道配置方法與空閒空間圖；基本檔案系統再透過快取與驅動程式讀取那個區塊編號。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these exists once per process rather than once per system?',
      'zh-TW': '下列哪一個是每個行程各有一份、而不是整個系統只有一份？',
    },
    options: [
      { en: 'Mount table', 'zh-TW': '掛載表' },
      { en: 'Directory cache', 'zh-TW': '目錄快取' },
      { en: 'File-descriptor table', 'zh-TW': '檔案描述子表' },
      { en: 'System-wide open-file table', 'zh-TW': '系統層級的開啟檔案表' },
    ],
    answer: 2,
    explanation: {
      en: 'Only the descriptor table is per process; its slots point into the shared system-wide open-file table.',
      'zh-TW': '只有描述子表屬於行程；它的欄位指向共用的系統層開啟檔案表（open-file table）。',
    },
  },
];

export default quiz;
