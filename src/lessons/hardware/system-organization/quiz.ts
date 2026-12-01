import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main advantage of DMA (direct memory access) over copying data with the CPU?',
      'zh-TW':
        '和由 CPU 複製資料相比，DMA（direct memory access，直接記憶體存取）的主要好處是什麼？',
    },
    options: [
      {
        en: 'The CPU does not move the data and gets one interrupt when the transfer ends',
        'zh-TW': 'CPU 不必搬資料，傳輸結束時只收到一次中斷',
      },
      {
        en: 'The data goes straight from the device to the CPU registers, skipping main memory',
        'zh-TW': '資料從裝置直接送進 CPU 暫存器，不經過主記憶體',
      },
      { en: 'The device becomes faster', 'zh-TW': '裝置變得更快' },
      { en: 'It removes the need for a driver', 'zh-TW': '不再需要驅動程式' },
    ],
    answer: 0,
    explanation: {
      en: 'The driver still programs the controller, but the controller moves the bulk data to memory itself. DMA and the CPU share bus bandwidth.',
      'zh-TW':
        '驅動程式仍然要設定控制器（controller），但大量資料由控制器自己搬到記憶體。DMA 與 CPU 共用匯流排（bus）頻寬。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does the driver send a command to a device controller with memory-mapped I/O?',
      'zh-TW':
        '使用記憶體映射 I/O（memory-mapped I/O）時，驅動程式如何向裝置控制器（device controller）送出命令？',
    },
    options: [
      {
        en: 'With ordinary load/store instructions to addresses that map to the controller’s registers',
        'zh-TW': '用一般的 load／store 指令，存取對應到控制器暫存器的位址',
      },
      { en: 'By copying a file', 'zh-TW': '複製一個檔案' },
      { en: 'By rebooting the device', 'zh-TW': '重新啟動裝置' },
      {
        en: 'With special privileged instructions that only the BIOS is allowed to execute',
        'zh-TW': '使用只有 BIOS 在開機階段才被允許執行的特殊特權指令',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The bus routes those addresses to the controller instead of RAM. (Some CPUs, notably x86, also have separate I/O-port instructions.)',
      'zh-TW':
        '匯流排把那些位址送到控制器而不是 RAM。（部分 CPU，特別是 x86，另外也有獨立的 I/O 埠指令。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a device controller have its own local buffer?',
      'zh-TW': '為什麼裝置控制器有自己的區域緩衝區（buffer）？',
    },
    options: [
      {
        en: 'Devices produce data at their own pace; the buffer holds it until it is moved to memory',
        'zh-TW': '裝置以自己的速度產生資料，緩衝區先存著，再搬到記憶體',
      },
      {
        en: 'Main memory may be busy serving the CPU, so the controller keeps a full copy of each file',
        'zh-TW': '主記憶體可能正被 CPU 使用，所以控制器要保留每個檔案的完整副本',
      },
      { en: 'To store the operating system', 'zh-TW': '為了存放作業系統' },
      { en: 'Buffers are required by the BIOS', 'zh-TW': 'BIOS 要求要有緩衝區' },
    ],
    answer: 0,
    explanation: {
      en: 'The buffer decouples the device’s speed and timing from the bus and the CPU.',
      'zh-TW': '緩衝區讓裝置的速度與時序，和匯流排與 CPU 不必互相遷就。',
    },
  },
];

export default quiz;
