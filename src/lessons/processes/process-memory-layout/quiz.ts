import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Where does each live? A local variable inside a function, memory from malloc(), and a global variable initialized to 42.',
      'zh-TW':
        '各自放在哪裡？函式內的區域變數、malloc() 取得的記憶體，以及初始值為 42 的全域變數。',
    },
    options: [
      { en: 'stack, heap, data', 'zh-TW': 'stack、heap、data' },
      { en: 'heap, stack, bss', 'zh-TW': 'heap、stack、bss' },
      { en: 'data, heap, stack', 'zh-TW': 'data、heap、stack' },
      { en: 'text, stack, heap', 'zh-TW': 'text、stack、heap' },
    ],
    answer: 0,
    explanation: {
      en: 'Locals live in the function’s stack frame; malloc’d blocks on the heap; initialized globals in the data section (zero or uninitialized globals in bss).',
      'zh-TW':
        '區域變數在函式的 stack frame（堆疊框）；malloc 的區塊在 heap（堆積）；有初始值的全域變數在 data 區段（為零或沒有初始值的全域變數在 bss）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the difference between a program and a process?',
      'zh-TW': '程式與行程的差別是什麼？',
    },
    options: [
      {
        en: 'A program is a passive file; a process is a program running, with its own memory and CPU state',
        'zh-TW': '程式是被動的檔案；行程是執行中的程式，有自己的記憶體與 CPU 狀態',
      },
      { en: 'They are the same thing', 'zh-TW': '它們是同一個東西' },
      {
        en: 'A process is the part of a program that is currently loaded in memory, so it is smaller',
        'zh-TW': '行程只是程式中目前已經載入記憶體的那一部分，所以一定比程式小',
      },
      { en: 'A program can only be run once', 'zh-TW': '程式只能執行一次' },
    ],
    answer: 0,
    explanation: {
      en: 'Running the same program twice gives two processes with separate stacks, heaps and data.',
      'zh-TW': '同一個程式執行兩次，會得到兩個各有獨立 stack、heap 與資料的行程。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'After free(p), the program reads *p. What is this called?',
      'zh-TW': '執行 free(p) 之後，程式又讀取 *p。這叫做什麼？',
    },
    options: [
      {
        en: 'Use after free through a dangling pointer — undefined behavior',
        'zh-TW': '透過懸空指標的 use after free，屬於未定義行為',
      },
      {
        en: 'A stack overflow, because the freed block is returned to the stack',
        'zh-TW': 'Stack 溢位：被釋放的區塊會歸還給 stack，再讀取就會越界',
      },
      { en: 'A system call', 'zh-TW': '系統呼叫' },
      { en: 'Copy-on-write', 'zh-TW': '寫入時複製' },
    ],
    answer: 0,
    explanation: {
      en: 'The pointer variable still holds the old address, but the block belongs to the allocator again and may be reused.',
      'zh-TW': '指標變數仍存著舊位址，但那個區塊已經歸還給配置器，可能被重複使用。',
    },
  },
];

export default quiz;
