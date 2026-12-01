import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'You call malloc(100) a thousand times. Roughly how many system calls does that cause?',
      'zh-TW': '你呼叫 malloc(100) 一千次。大約會造成多少次系統呼叫（system call）？',
    },
    options: [
      {
        en: 'A handful at most — the allocator grabs a big region once and carves it up in user space',
        'zh-TW': '頂多幾次：配置器一次取得一大塊區域，再在使用者空間把它切開',
      },
      {
        en: 'Exactly one thousand: every call to malloc() asks the kernel for fresh memory',
        'zh-TW': '剛好一千次：每次 malloc() 都會向核心要新的記憶體',
      },
      { en: 'Two thousand', 'zh-TW': '兩千次' },
      {
        en: 'Exactly zero, and it is impossible to ever need one',
        'zh-TW': '剛好零次，而且永遠不可能需要',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The heap grows through brk() in large steps; the individual allocations are bookkeeping in user space. That is the point of a library layer.',
      'zh-TW':
        'heap（堆積）透過 brk() 以大步幅成長；個別的配置只是使用者空間的帳務工作。這就是函式庫（library）這一層的意義。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a program that prints 10,000 lines to a file often make far fewer than 10,000 write() calls?',
      'zh-TW': '為什麼把 10,000 行印到檔案的程式，write() 呼叫常常遠少於 10,000 次？',
    },
    options: [
      {
        en: 'stdio buffers the output in user space and writes it in large blocks',
        'zh-TW': 'stdio 在使用者空間緩衝輸出，並以大區塊寫出',
      },
      {
        en: 'The kernel merges consecutive write() calls to the same file into one',
        'zh-TW': '核心會把對同一檔案的連續 write() 呼叫合併成一次',
      },
      { en: 'Files cannot hold that much text', 'zh-TW': '檔案放不下那麼多文字' },
      { en: 'printf ignores most lines', 'zh-TW': 'printf 會忽略大部分的行' },
    ],
    answer: 0,
    explanation: {
      en: 'Each system call has a fixed cost, so the library amortizes it over many bytes. (On a terminal, line buffering writes at each newline instead.)',
      'zh-TW':
        '每次系統呼叫都有固定成本，所以函式庫把它分攤到許多位元組上。（在終端機上則改為每個換行字元就寫出。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'time(NULL) usually causes no system call on Linux. Why?',
      'zh-TW': '在 Linux 上，time(NULL) 通常不會造成系統呼叫。為什麼？',
    },
    options: [
      {
        en: 'The kernel maps the time into user space (the vDSO), so no kernel entry is needed',
        'zh-TW': '核心把時間映射到使用者空間（vDSO），讀取時不必進入核心',
      },
      {
        en: 'The C library caches the time at startup and adds the elapsed CPU cycles itself',
        'zh-TW': 'C 函式庫在啟動時快取時間，之後自己加上經過的 CPU 週期數',
      },
      { en: 'Programs know the time at compile time', 'zh-TW': '程式在編譯時就知道時間' },
      { en: 'time() always returns zero', 'zh-TW': 'time() 永遠回傳零' },
    ],
    answer: 0,
    explanation: {
      en: 'A read-only page the kernel keeps updating plus a little user-space code is enough for read-only information such as the clock.',
      'zh-TW':
        '核心持續更新的唯讀 page（分頁），加上一點使用者空間的程式碼，就足以提供時鐘這類唯讀資訊。',
    },
  },
];

export default quiz;
