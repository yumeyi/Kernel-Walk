import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which description best fits the kernel?',
      'zh-TW': '下列哪個描述最符合核心？',
    },
    options: [
      {
        en: 'The one program that runs at all times and manages the hardware',
        'zh-TW': '一直在執行、負責管理硬體的那個程式',
      },
      { en: 'Any program with a graphical window', 'zh-TW': '任何有圖形視窗的程式' },
      {
        en: 'The firmware that runs first at power-on and then hands control to programs',
        'zh-TW': '開機時最先執行、再把控制權交給程式的韌體',
      },
      { en: 'The programs that users install', 'zh-TW': '使用者安裝的程式' },
    ],
    answer: 0,
    explanation: {
      en: 'The kernel is the core of the OS and runs in privileged mode. Window systems, shells and apps are programs that sit on top of it.',
      'zh-TW':
        '核心是作業系統最中心的部分，在特權模式下執行；視窗系統、shell（殼層）與應用程式都是架在它之上的程式。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Turning disk blocks into files and one CPU into many processes is an example of the OS acting as…',
      'zh-TW': '把磁碟區塊變成檔案、把一個 CPU 變成許多行程，是作業系統扮演什麼角色的例子？',
    },
    options: [
      { en: 'an abstraction layer', 'zh-TW': '抽象層' },
      { en: 'a compiler', 'zh-TW': '編譯器' },
      { en: 'a bootloader', 'zh-TW': '開機載入程式' },
      { en: 'a device driver only', 'zh-TW': '只是一個裝置驅動程式' },
    ],
    answer: 0,
    explanation: {
      en: 'Abstractions (file, process, address space) make hardware easier to use and portable across machines.',
      'zh-TW': '抽象（檔案、行程、位址空間）讓硬體更容易使用，也讓程式能在不同機器間移植。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the OS need to act as a “control program”?',
      'zh-TW': '為什麼作業系統需要扮演「控制程式」？',
    },
    options: [
      {
        en: 'So that an erroneous or malicious program cannot harm other programs or the system',
        'zh-TW': '讓出錯或惡意的程式無法傷害其他程式或系統',
      },
      {
        en: 'So that programs can share one copy of library code instead of loading their own',
        'zh-TW': '讓程式共用一份函式庫程式碼，不必各自載入',
      },
      { en: 'To reduce the price of hardware', 'zh-TW': '降低硬體價格' },
      { en: 'To replace the CPU', 'zh-TW': '取代 CPU' },
    ],
    answer: 0,
    explanation: {
      en: 'Sharing a machine is only safe if the OS can supervise and isolate programs.',
      'zh-TW': '只有當作業系統能監督並隔離程式，共用一台機器才是安全的。',
    },
  },
];

export default quiz;
