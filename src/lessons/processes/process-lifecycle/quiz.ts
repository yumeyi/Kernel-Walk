import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A program runs `fork(); fork(); fork();` and then prints one line. How many lines are printed in total?',
      'zh-TW': '一個程式執行 `fork(); fork(); fork();` 之後印出一行。總共會印出幾行？',
    },
    answer: 8,
    explanation: {
      en: 'Each fork doubles the number of processes: 1 → 2 → 4 → 8, and every process prints once.',
      'zh-TW': '每次 fork 都使行程數加倍：1 → 2 → 4 → 8，而每個行程都印一次。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is a zombie process?',
      'zh-TW': '殭屍行程（zombie）是什麼？',
    },
    options: [
      {
        en: 'A terminated process whose parent has not yet collected its status with wait()',
        'zh-TW': '已經終止、但父行程還沒用 wait() 取走結束狀態的行程',
      },
      { en: 'A process that is stuck in an infinite loop', 'zh-TW': '卡在無窮迴圈中的行程' },
      {
        en: 'A process whose parent has died, so nobody will ever call wait() for it',
        'zh-TW': '父行程已經結束的行程，因此永遠不會有人為它呼叫 wait()',
      },
      { en: 'A process that uses a lot of memory', 'zh-TW': '使用大量記憶體的行程' },
    ],
    answer: 0,
    explanation: {
      en: 'It uses almost no resources, only a process-table entry. A process whose parent died is an orphan, adopted by init.',
      'zh-TW':
        '它幾乎不用資源，只占行程表的一個項目。父行程（parent process）已死亡的行程是孤兒，由 init 收養。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does exec() do?',
      'zh-TW': 'exec() 做什麼？',
    },
    options: [
      {
        en: 'Replaces the program running in the current process; it does not create a new process',
        'zh-TW': '取代目前行程中正在執行的程式；它不會建立新的行程',
      },
      {
        en: 'Creates a new process running the given program, like fork() followed by a load',
        'zh-TW': '建立一個執行指定程式的新行程，就像 fork() 之後再載入',
      },
      { en: 'Waits for a child', 'zh-TW': '等待子行程' },
      { en: 'Terminates the parent', 'zh-TW': '終止父行程' },
    ],
    answer: 0,
    explanation: {
      en: 'fork() creates the process, exec() loads a new program into it. A shell does fork(), then exec() in the child.',
      'zh-TW':
        'fork() 建立行程，exec() 在其中載入新程式。shell 先 fork()，再在子行程（child process）中 exec()。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'After fork(), the child changes a variable. What does the parent see?',
      'zh-TW': 'fork() 之後，子行程修改了一個變數。父行程看到什麼？',
    },
    options: [
      {
        en: 'The old value: parent and child have separate address spaces (copy-on-write)',
        'zh-TW': '舊的值：父子行程各有自己的位址空間（寫入時複製）',
      },
      {
        en: 'The new value, because the child shares the parent’s pages until exec()',
        'zh-TW': '新的值，因為子行程在 exec() 之前與父行程共用 page',
      },
      { en: 'A segmentation fault', 'zh-TW': 'segmentation fault' },
      { en: 'It depends on the compiler', 'zh-TW': '取決於編譯器' },
    ],
    answer: 0,
    explanation: {
      en: 'To communicate, processes need IPC (interprocess communication) such as pipes or shared memory, not shared variables.',
      'zh-TW':
        '行程要溝通，需要 IPC（interprocess communication，行程間通訊），例如 pipe（管道）或共享記憶體，而不是共享變數。',
    },
  },
];

export default quiz;
