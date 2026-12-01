import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main reliability advantage of a microkernel?',
      'zh-TW': '微核心（microkernel）在可靠度上的主要優點是什麼？',
    },
    options: [
      {
        en: 'Drivers run as user-space servers, so one can crash and be restarted without the kernel',
        'zh-TW': '驅動程式以使用者空間伺服器執行，崩潰時可重新啟動而不影響核心',
      },
      {
        en: 'Message passing is faster than function calls, so overloaded servers recover more quickly',
        'zh-TW': '訊息傳遞比函式呼叫快，所以過載的伺服器能更快恢復運作',
      },
      { en: 'It needs no system calls', 'zh-TW': '它不需要系統呼叫' },
      { en: 'It has more code in kernel mode', 'zh-TW': '它在核心模式下有更多程式碼' },
    ],
    answer: 0,
    explanation: {
      en: 'The trusted kernel is tiny. The price is message passing: more mode switches, address-space switches and copies per request.',
      'zh-TW':
        '受信任的核心非常小。代價是訊息傳遞（message passing）：每個要求有更多的模式切換、位址空間（address space）切換與複製。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Linux loads a file-system driver as a module. In this lesson’s terms, why is that not a microkernel?',
      'zh-TW':
        'Linux 把檔案系統（file system）驅動程式當成模組載入。依這一課的說法，為什麼這不是微核心？',
    },
    options: [
      {
        en: 'It runs in kernel mode in the kernel’s address space and is called by plain function calls',
        'zh-TW': '它在核心模式、核心位址空間中執行，透過一般函式呼叫被呼叫',
      },
      {
        en: 'A microkernel would load the driver at boot, while Linux loads modules only on demand',
        'zh-TW': '微核心會在開機時載入驅動程式，而 Linux 只在需要時才載入模組',
      },
      { en: 'Modules run only in user mode', 'zh-TW': '模組只在使用者模式下執行' },
      { en: 'Linux has no drivers', 'zh-TW': 'Linux 沒有驅動程式' },
    ],
    answer: 0,
    explanation: {
      en: 'Modularity is about how code is packaged and loaded, not where it runs. A faulty module can still crash the whole kernel.',
      'zh-TW':
        '模組化談的是程式碼如何封裝與載入，而不是它在哪裡執行。有錯誤的模組仍然可能讓整個核心當機。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the simulator’s microkernel path with the file data NOT cached, how many messages are sent in total?',
      'zh-TW': '在模擬器的微核心路徑中，檔案資料「沒有」被快取時，總共送出幾個訊息？',
    },
    answer: 4,
    explanation: {
      en: 'App → FS server, FS server → driver server, driver → FS server (reply), FS server → app (reply) = 4 messages.',
      'zh-TW':
        '應用程式 → 檔案系統伺服器、檔案系統伺服器 → 驅動伺服器、驅動 → 檔案系統伺服器（回覆）、檔案系統伺服器 → 應用程式（回覆），共 4 個訊息。',
    },
  },
];

export default quiz;
