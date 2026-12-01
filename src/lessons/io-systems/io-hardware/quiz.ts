import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A driver polls to find out whether the controller has finished the previous command. Which register does it read?',
      'zh-TW':
        '驅動程式以輪詢（polling）得知控制器（controller）是否已完成上一個命令。它讀的是哪個暫存器（register）？',
    },
    options: [
      { en: 'The control register', 'zh-TW': '控制暫存器' },
      { en: 'The status register', 'zh-TW': '狀態暫存器' },
      { en: 'The data-out register', 'zh-TW': 'data-out 暫存器' },
      { en: 'The interrupt line', 'zh-TW': '中斷線' },
    ],
    answer: 1,
    explanation: {
      en: 'The status register carries the busy, data-ready and error bits. The control register is written, not polled; data-out holds the byte to send; the interrupt line is a signal, not a register.',
      'zh-TW':
        '狀態暫存器帶有 busy、data-ready 與 error 位元。控制暫存器是用來寫的、不是用來輪詢；data-out 存放要送出的位元組；中斷線是訊號，不是暫存器。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'On x86, a port number is 16 bits wide. How many distinct I/O ports can IN and OUT address?',
      'zh-TW': '在 x86 上，埠號是 16 位元寬。IN 與 OUT 總共能定址多少個不同的 I/O 埠？',
    },
    answer: 65536,
    explanation: {
      en: '2^16 = 65,536 ports (0 to 0xFFFF). This space is separate from memory addresses; memory-mapped I/O does not use it.',
      'zh-TW':
        '2^16 = 65,536 個埠（0 到 0xFFFF）。這個空間與記憶體位址無關；記憶體映射 I/O（memory-mapped I/O）不會用到它。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which is an advantage of memory-mapped I/O over port-mapped I/O?',
      'zh-TW': '與埠映射 I/O（port-mapped I/O）相比，記憶體映射 I/O 有什麼優點？',
    },
    options: [
      {
        en: 'Drivers use ordinary loads and stores, and page tables can restrict access to each device',
        'zh-TW': '用一般的載入／儲存指令即可，page table 也能限制各裝置的存取',
      },
      { en: 'It uses no physical address space', 'zh-TW': '它不占用任何實體位址空間' },
      {
        en: 'Accesses always go through the cache, so repeated status reads cost almost nothing',
        'zh-TW': '存取一律經過快取，所以重複讀取狀態暫存器幾乎不花任何時間',
      },
      { en: 'It removes the need for a controller', 'zh-TW': '它讓控制器變得不必要' },
    ],
    answer: 0,
    explanation: {
      en: 'No special instructions are needed, and the memory-management hardware controls who may touch a device window. The costs are the address space the windows use and the need for uncached, ordered accesses.',
      'zh-TW':
        '不需要特殊指令，記憶體管理硬體也能控管誰可以碰裝置視窗。代價是視窗占用的位址空間（address space），以及必須使用不快取、保持順序的存取。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A driver polls a memory-mapped status register with `while (*status & BUSY) { }` and `status` is a plain `uint32_t *`. What can go wrong?',
      'zh-TW':
        '驅動程式用 `while (*status & BUSY) { }` 輪詢記憶體映射狀態暫存器，而 `status` 是一般的 `uint32_t *`。可能出什麼問題？',
    },
    options: [
      {
        en: 'The compiler may read the register once and spin forever on the stale value',
        'zh-TW': '編譯器可能只讀一次暫存器，然後對舊值無限迴圈',
      },
      {
        en: 'The loop will fault because I/O needs IN',
        'zh-TW': '迴圈會出錯，因為 I/O 需要 IN 指令',
      },
      {
        en: 'Nothing: `volatile` only matters on multiprocessors, not for device registers',
        'zh-TW': '沒有問題：`volatile` 只在多處理器上才有作用，與裝置暫存器無關',
      },
      { en: 'The interrupt controller will deadlock', 'zh-TW': '中斷控制器會死結' },
    ],
    answer: 0,
    explanation: {
      en: 'Without `volatile` (or readl()), the compiler may hoist the load out of the loop. The page mapping must also be uncacheable, or the CPU may keep returning a stale cached value.',
      'zh-TW':
        '少了 `volatile`（或 readl()），編譯器可能把 load 移出迴圈。page（分頁）映射也必須設為不可快取，否則 CPU 可能一直回傳過時的快取值。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What does a device controller do that the device itself usually does not?',
      'zh-TW': '裝置控制器（device controller）做了哪件事，而裝置本身通常不做？',
    },
    options: [
      { en: 'It executes the process’s system calls', 'zh-TW': '它執行行程的系統呼叫' },
      {
        en: 'It offers the CPU a small set of registers and handles the device’s wire protocol',
        'zh-TW': '它向 CPU 提供一小組暫存器，並處理裝置的傳輸協定',
      },
      { en: 'It schedules processes', 'zh-TW': '它排程行程' },
      {
        en: 'It translates the process’s virtual addresses into the device’s block numbers',
        'zh-TW': '它負責把行程的虛擬位址轉換成裝置上的實體區塊編號',
      },
    ],
    answer: 1,
    explanation: {
      en: 'The controller is the hardware face of the device: registers toward the CPU, the device’s protocol toward the cable. Scheduling and address translation belong to the kernel and the MMU (memory-management unit).',
      'zh-TW':
        '控制器是裝置在硬體上的門面：對 CPU 是暫存器，對連接線是裝置的協定。排程與位址轉換屬於核心與 MMU（memory-management unit，記憶體管理單元）。',
    },
  },
];

export default quiz;
