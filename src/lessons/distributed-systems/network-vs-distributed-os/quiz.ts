import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What distinguishes a distributed operating system from a network operating system?',
      'zh-TW': '分散式作業系統與網路作業系統的差別在哪？',
    },
    options: [
      {
        en: 'Programs need not know which machine holds a resource: it looks like one system',
        'zh-TW': '程式不必知道資源在哪台機器上：整體看起來像一個系統',
      },
      { en: 'It uses a faster network', 'zh-TW': '它使用更快的網路' },
      { en: 'It has no kernel', 'zh-TW': '它沒有核心' },
      {
        en: 'Every machine runs its own kernel, and users log in to each remote machine explicitly',
        'zh-TW': '每台機器跑自己的核心，使用者要明確登入每一台遠端機器才能使用',
      },
    ],
    answer: 0,
    explanation: {
      en: 'In a network OS each machine is visible and independent (ssh to a host, copy a file). A distributed OS adds transparency: location, migration, replication, failure.',
      'zh-TW':
        '網路作業系統中，每台機器都看得見而且彼此獨立（ssh 到某台主機、複製檔案）。分散式作業系統加上透明性（transparency）：位置、遷移、複製、失效。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A program needs the sum of one column of a 500 GB table stored on a server. Which approach moves the least data?',
      'zh-TW': '某個程式需要存在伺服器上 500 GB 資料表的某一欄的總和。哪種做法搬的資料最少？',
    },
    options: [
      {
        en: 'Computation migration: run the sum on the server and return one number',
        'zh-TW': '運算遷移：在伺服器上算總和，回傳一個數字',
      },
      {
        en: 'Data migration: copy the whole table to the client',
        'zh-TW': '資料遷移：把整張表複製到用戶端',
      },
      {
        en: 'Process migration of the client to another client',
        'zh-TW': '把用戶端行程遷移到另一個用戶端',
      },
      {
        en: 'Data migration, because the client can then cache the table for later sums',
        'zh-TW': '資料遷移，因為之後用戶端可以快取整張表供下次加總',
      },
    ],
    answer: 0,
    explanation: {
      en: 'When the result is tiny and the input huge, move the computation to the data. The opposite holds when the computation is heavy and the data small.',
      'zh-TW': '當結果很小而輸入很大時，把運算搬到資料那裡。當運算很重而資料很小時，則相反。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What makes process migration hard?',
      'zh-TW': '行程遷移為什麼困難？',
    },
    options: [
      {
        en: 'Residual dependencies: open files, sockets and pids tied to the original machine',
        'zh-TW': '殘留的相依性：綁在原機器上的開啟檔案、socket 與行程編號',
      },
      {
        en: 'The CPU registers of a process are tied to one machine’s hardware and cannot be copied',
        'zh-TW': '行程的 CPU 暫存器綁定在某台機器的硬體上，無法複製到另一台',
      },
      { en: 'Networks cannot carry memory', 'zh-TW': '網路無法傳送記憶體' },
      { en: 'Both machines must run the same CPU model', 'zh-TW': '兩台機器必須是同型號的 CPU' },
    ],
    answer: 0,
    explanation: {
      en: 'Moving the address space is the easy part. Migrating a whole virtual machine avoids the problem because it moves the OS state with the process.',
      'zh-TW':
        '搬位址空間（address space）是容易的部分。遷移整台虛擬機器（virtual machine）避開了這個問題，因為它連同行程一起搬走作業系統的狀態。',
    },
  },
];

export default quiz;
