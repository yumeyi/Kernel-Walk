import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main benefit of loadable kernel modules?',
      'zh-TW': '可載入核心模組（loadable kernel module）的主要好處是什麼？',
    },
    options: [
      {
        en: 'Drivers and features can be added or removed at run time without rebuilding or rebooting the kernel',
        'zh-TW': '不必重新編譯或重新開機，就能在執行時期新增或移除驅動程式與功能',
      },
      {
        en: 'Each module runs in its own protected address space, so a buggy driver cannot crash the kernel',
        'zh-TW': '每個模組在自己受保護的位址空間中執行，有錯的驅動程式不會讓核心當機',
      },
      { en: 'Modules make function calls faster', 'zh-TW': '模組讓函式呼叫更快' },
      { en: 'Modules need no memory', 'zh-TW': '模組不需要記憶體' },
    ],
    answer: 0,
    explanation: {
      en: 'A module is linked into the running kernel and runs in kernel mode with full privileges, so a bug in it can still crash the system.',
      'zh-TW':
        '模組會被連結進執行中的核心，並以完整特權在核心模式（kernel mode）下執行，所以其中的錯誤仍然可能讓系統當機。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does `rmmod` refuse to remove a module whose device is still open?',
      'zh-TW': '為什麼 `rmmod` 會拒絕移除裝置仍被開啟的模組？',
    },
    options: [
      {
        en: 'The open file still points at the module’s code; freeing it would leave dangling function pointers',
        'zh-TW': '已開啟的檔案仍指向模組的程式碼；釋放它會留下懸空的函式指標',
      },
      {
        en: 'The module’s code is still in the CPU cache, and freeing it would corrupt the cache lines',
        'zh-TW': '模組的程式碼還在 CPU 快取中，釋放它會破壞快取中的資料',
      },
      { en: 'Because the module is signed', 'zh-TW': '因為模組有簽章' },
      { en: 'Because the log is full', 'zh-TW': '因為記錄滿了' },
    ],
    answer: 0,
    explanation: {
      en: 'The kernel keeps a reference count (via the `owner` field) and only allows removal at zero.',
      'zh-TW': '核心維護一個參照計數（透過 `owner` 欄位），只有在零的時候才允許移除。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A module calls a kernel function that is not exported. What happens at insmod?',
      'zh-TW': '模組呼叫了核心沒有匯出的函式。insmod 時會發生什麼事？',
    },
    options: [
      {
        en: 'Symbol resolution fails and the load is rejected with “Unknown symbol”',
        'zh-TW': '符號解析失敗，載入被以「Unknown symbol」拒絕',
      },
      { en: 'The module loads and crashes later', 'zh-TW': '模組載入，之後才當機' },
      {
        en: 'The kernel looks the address up in /proc/kallsyms and links the module against it anyway',
        'zh-TW': '核心會到 /proc/kallsyms 查出位址，照樣完成連結',
      },
      { en: 'The kernel is rebuilt automatically', 'zh-TW': '核心自動重新編譯' },
    ],
    answer: 0,
    explanation: {
      en: 'Exported symbols form the module-facing kernel API; anything else cannot be linked.',
      'zh-TW': '匯出的符號構成面向模組的核心 API；其他東西都無法連結。',
    },
  },
];

export default quiz;
