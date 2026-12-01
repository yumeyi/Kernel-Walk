import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Base register = 300, limit register = 200. A process issues logical address 150. What physical address does it reach?',
      'zh-TW':
        '基底暫存器（base register） = 300、界限暫存器（limit register） = 200。行程發出邏輯位址 150，會送到哪個實體位址？',
    },
    answer: 450,
    explanation: {
      en: 'The check 150 < 200 passes, so physical = base + logical = 300 + 150 = 450.',
      'zh-TW': '檢查 150 < 200 通過，所以實體位址 = base + 邏輯位址 = 300 + 150 = 450。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'With base = 300 and limit = 200, what happens for logical address 200?',
      'zh-TW': 'base = 300、limit = 200 時，邏輯位址 200 會發生什麼事？',
    },
    options: [
      {
        en: 'It reaches physical address 500, the first byte after the limit',
        'zh-TW': '到達實體位址 500，也就是界限後的第一個位元組',
      },
      {
        en: 'A trap: valid logical addresses are 0 to 199',
        'zh-TW': 'Trap：合法的邏輯位址是 0 到 199',
      },
      { en: 'It wraps around to logical address 0', 'zh-TW': '繞回邏輯位址 0' },
      { en: 'The OS silently extends the limit', 'zh-TW': '作業系統默默地把 limit 加大' },
    ],
    answer: 1,
    explanation: {
      en: 'The limit register holds the size, so the legal range is 0 … limit − 1. Address 200 fails the check 200 < 200 and the hardware traps; physical address 500 belongs to another process or to free memory.',
      'zh-TW':
        '界限暫存器存的是大小，所以合法範圍是 0 … limit − 1。位址 200 無法通過 200 < 200 的檢查，硬體會陷入（trap）；實體位址 500 屬於別的行程或空閒記憶體。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can the OS move a running process to another place in memory without changing its code?',
      'zh-TW': '為什麼作業系統可以把執行中的行程搬到記憶體的另一處，而不必修改它的程式碼？',
    },
    options: [
      {
        en: 'It uses only logical addresses; moving it means copying it and changing the base register',
        'zh-TW': '程式只用邏輯位址，搬移只需複製映像並改基底暫存器',
      },
      {
        en: 'The loader runs again after the move and patches every address in the image',
        'zh-TW': '搬移後載入器會重新執行，修補映像中的每一個位址',
      },
      { en: 'Physical addresses are never used by the CPU', 'zh-TW': 'CPU 從不使用實體位址' },
      { en: 'Because the limit register is reloaded', 'zh-TW': '因為界限暫存器被重新載入' },
    ],
    answer: 0,
    explanation: {
      en: 'Binding happens at execution time, in hardware: every reference is relocated by the base register. That is why the process can be moved (for compaction or swapping) with no program change.',
      'zh-TW':
        '綁定發生在執行時期、由硬體完成：每次參照都由基底暫存器重定位。因此行程可以被搬移（為了緊縮或交換），程式完全不必更動。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Who may load the base and limit registers?',
      'zh-TW': '誰可以載入基底與界限暫存器？',
    },
    options: [
      {
        en: 'Only the kernel, in kernel mode (privileged instructions)',
        'zh-TW': '只有核心，在核心模式下（特權指令）',
      },
      {
        en: 'Any process, but only for the addresses that belong to it',
        'zh-TW': '任何行程都可以，但只限屬於自己的位址',
      },
      { en: 'The compiler', 'zh-TW': '編譯器' },
      { en: 'The MMU, automatically', 'zh-TW': 'MMU 自動載入' },
    ],
    answer: 0,
    explanation: {
      en: 'If user programs could change the registers they could simply widen their own limit and read other processes. Loading them is a privileged operation, done by the kernel when it dispatches a process.',
      'zh-TW':
        '若使用者程式能改這兩個暫存器（register），就能把自己的 limit 加大去讀別的行程。載入它們是特權操作，由核心在派送行程時執行。',
    },
  },
];

export default quiz;
