import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'When there are more parameters than registers, how are they usually passed?',
      'zh-TW': '參數比暫存器（register）還多時，通常如何傳遞？',
    },
    options: [
      {
        en: 'Stored in a block (or structure) in memory, with its address passed in a register',
        'zh-TW': '存放在記憶體中的一個區塊（或結構），並把它的位址放在暫存器傳遞',
      },
      { en: 'They are dropped', 'zh-TW': '多的就丟掉' },
      { en: 'The kernel guesses them', 'zh-TW': '核心自己猜' },
      {
        en: 'They are pushed onto the kernel stack by the program before the trap',
        'zh-TW': '程式在陷入核心之前，先把多出的參數直接推入核心的 stack',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Pointer-to-structure is the standard solution (`execve`, `ioctl`, `clone3`). The kernel must validate the pointer and copy the data safely.',
      'zh-TW':
        '指向結構的指標是標準的做法（`execve`、`ioctl`、`clone3`）。核心必須驗證指標並安全地複製資料。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which category do `pipe()` and `shm_open()` belong to?',
      'zh-TW': '`pipe()` 與 `shm_open()` 屬於哪一類？',
    },
    options: [
      { en: 'Communications', 'zh-TW': '通訊' },
      { en: 'Protection', 'zh-TW': '保護' },
      { en: 'Information maintenance', 'zh-TW': '資訊維護' },
      { en: 'Process control', 'zh-TW': '行程控制' },
    ],
    answer: 0,
    explanation: {
      en: 'Both create channels through which processes exchange data (see the chapter on interprocess communication, IPC). Strictly, `pipe()` is a system call while `shm_open()` is a libc function that opens a file under /dev/shm with `openat()`; the category is the same.',
      'zh-TW':
        '兩者都建立讓行程交換資料的通道（見行程間通訊那一章）。嚴格來說，`pipe()` 是系統呼叫（system call），`shm_open()` 則是 libc 函式，以 `openat()` 開啟 /dev/shm 下的檔案；兩者類別相同。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must the kernel treat a pointer passed in a system call with suspicion?',
      'zh-TW': '為什麼核心必須對系統呼叫傳入的指標保持懷疑？',
    },
    options: [
      {
        en: 'It may point to invalid memory or to kernel memory the program should not read or write',
        'zh-TW': '它可能指向無效的記憶體，或指向程式不該讀寫的核心記憶體',
      },
      { en: 'Pointers are always encrypted', 'zh-TW': '指標一定是加密的' },
      { en: 'Pointers are too short', 'zh-TW': '指標太短' },
      {
        en: 'The pointer may be a user-space address that the kernel cannot reach at all',
        'zh-TW': '指標可能是核心根本無法存取的使用者空間位址',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A trusted-looking pointer is a classic attack vector. Linux checks ranges and uses `copy_from_user`/`copy_to_user`, which fail with `EFAULT` instead of crashing the kernel.',
      'zh-TW':
        '看似可信的指標是經典的攻擊途徑。Linux 檢查範圍並使用 `copy_from_user`／`copy_to_user`，它們失敗時回傳 `EFAULT`，而不會讓核心當掉。',
    },
  },
];

export default quiz;
