import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'two-opens' },
    prompt: {
      en: 'A process calls open("a.txt") twice and reads 10 bytes through the first descriptor. What does a read through the second descriptor return?',
      'zh-TW':
        '行程對 "a.txt" 呼叫兩次 open()，並從第一個描述子讀了 10 位元組。接著從第二個描述子讀取，會得到什麼？',
    },
    options: [
      {
        en: 'Bytes 10–19, because the offset is stored per file in the inode',
        'zh-TW': '第 10–19 位元組，因為位移量存在 inode 中、每個檔案一份',
      },
      {
        en: 'Bytes 0–9, because each open() creates its own entry with its own offset',
        'zh-TW': '第 0–9 位元組，因為每次 open() 都建立有自己位移量的新項目',
      },
      { en: 'An error, a file cannot be opened twice', 'zh-TW': '錯誤，檔案不能開兩次' },
      { en: 'End of file', 'zh-TW': '檔案結尾' },
    ],
    answer: 1,
    explanation: {
      en: 'The offset lives in the system-wide open-file table entry, and open() always makes a new entry. Only duplicating a descriptor (dup() and its relatives, or passing it over a UNIX socket) and fork() make two descriptors share one entry.',
      'zh-TW':
        '位移量存在系統層開啟檔案表（open-file table）的項目裡，而 open() 一定建立新項目。只有複製描述子（dup() 這類呼叫，或經 UNIX socket 傳遞）與 fork() 會讓兩個描述子共用同一個項目。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'fork' },
    prompt: {
      en: 'After fork(), the child reads 10 bytes from an inherited descriptor. What does the parent see on its next read from the same descriptor?',
      'zh-TW':
        'fork() 之後，子行程（child process）從繼承的描述子讀了 10 位元組。父行程（parent process）接著從同一個描述子讀取，會看到什麼？',
    },
    options: [
      {
        en: 'The same 10 bytes again, because the child got its own copy of the offset',
        'zh-TW': '同樣的 10 個位元組，因為子行程拿到的是位移量的副本',
      },
      {
        en: 'The next 10 bytes — parent and child share the offset',
        'zh-TW': '接下來的 10 位元組：父子共用位移量',
      },
      { en: 'Nothing; the child owns the file now', 'zh-TW': '什麼也沒有，檔案現在屬於子行程' },
      { en: 'It depends on the file size only', 'zh-TW': '只取決於檔案大小' },
    ],
    answer: 1,
    explanation: {
      en: 'fork() copies the descriptor table, not the system-table entries, so both tables point at one entry with one offset.',
      'zh-TW':
        'fork() 複製的是描述子表，不是系統表項目，所以兩邊的表指向同一個項目、同一個位移量。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A process opens a file (entry #1), calls dup() on it, and forks. How many descriptors in total point at entry #1?',
      'zh-TW': '行程開啟檔案（項目 #1），對它呼叫 dup()，然後 fork。總共有幾個描述子指向項目 #1？',
    },
    answer: 4,
    explanation: {
      en: 'Parent: the original and the dup (2). The child inherits a copy of both (2 more) = 4. The entry’s reference count is 4, and it is freed only after all four are closed.',
      'zh-TW':
        '父行程有原本的和 dup 出來的（2 個），子行程繼承兩者的副本（再 2 個），共 4 個。項目的參照計數（reference count）是 4，要四個都關閉後才會釋放。',
    },
  },
];

export default quiz;
