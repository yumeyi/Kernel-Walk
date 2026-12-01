import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these must be a privileged instruction?',
      'zh-TW': '下列哪一項必須是特權指令（privileged instruction）？',
    },
    options: [
      { en: 'Disabling interrupts', 'zh-TW': '關閉中斷' },
      { en: 'Adding two registers', 'zh-TW': '兩個暫存器相加' },
      {
        en: 'Reading a variable in the program’s own memory',
        'zh-TW': '讀取程式自己記憶體中的變數',
      },
      { en: 'Calling a function', 'zh-TW': '呼叫函式' },
    ],
    answer: 0,
    explanation: {
      en: 'If a user program could disable interrupts it could keep the CPU forever. Operations that affect other programs or the whole machine must be restricted to the kernel.',
      'zh-TW':
        '如果使用者程式能關閉中斷，就能永遠占著 CPU。會影響其他程式或整台機器的操作，必須限制只有核心能做。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'How does a user program legitimately enter the kernel?',
      'zh-TW': '使用者程式如何合法地進入核心？',
    },
    options: [
      {
        en: 'By executing a trap such as `syscall`, which jumps to an entry point the kernel chose',
        'zh-TW': '執行 `syscall` 之類的 trap 指令，它會跳到核心選定的進入點',
      },
      { en: 'By setting the mode bit to 0 itself', 'zh-TW': '自己把模式位元設成 0' },
      {
        en: 'By calling a kernel function directly, since the kernel is mapped into every process’s memory',
        'zh-TW': '直接呼叫核心的函式即可，因為每個行程的位址空間裡都映射了核心',
      },
      { en: 'By editing the interrupt table', 'zh-TW': '編輯中斷表' },
    ],
    answer: 0,
    explanation: {
      en: 'The mode switch and the jump happen together in hardware, and only to places the kernel registered, so the program cannot run its own code with kernel privileges.',
      'zh-TW':
        '模式切換與跳轉在硬體中一起發生，而且只會到核心登記過的地方，所以程式無法用核心特權執行自己的程式碼。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A user program executes a privileged instruction. What happens on a typical OS?',
      'zh-TW': '使用者程式執行了特權指令。在一般的作業系統上會發生什麼？',
    },
    options: [
      {
        en: 'The CPU traps to the kernel, which usually terminates the program',
        'zh-TW': 'CPU 陷入核心，核心通常會終止這個程式',
      },
      { en: 'It runs normally', 'zh-TW': '正常執行' },
      { en: 'The computer reboots', 'zh-TW': '電腦重新開機' },
      {
        en: 'The CPU silently skips the instruction and the program continues',
        'zh-TW': 'CPU 默默略過這個指令，程式照常繼續',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The attempt is treated as an exception (general-protection fault on x86); the kernel’s handler normally kills the offender and keeps running.',
      'zh-TW':
        '這個嘗試被當作例外（exception）處理（x86 上是一般保護錯誤）；核心的處理常式通常會終止違規的程式，自己繼續運作。',
    },
  },
];

export default quiz;
