import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Why can the OS take the CPU back from a program stuck in an infinite loop?',
      'zh-TW': '為什麼作業系統能把 CPU 從陷入無窮迴圈的程式手中拿回來？',
    },
    options: [
      {
        en: 'A hardware timer interrupt, which the program cannot ignore, enters the kernel',
        'zh-TW': '程式無法忽略的硬體計時器中斷，會把控制權交回核心',
      },
      { en: 'The program checks a flag and politely yields', 'zh-TW': '程式檢查旗標並客氣地讓出' },
      { en: 'The compiler detects the loop', 'zh-TW': '編譯器偵測到這個迴圈' },
      {
        en: 'The scheduler checks each program at its next system call and stops it if it ran too long',
        'zh-TW': '排程器在程式下一次系統呼叫時檢查，若跑太久就停止它',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Cooperative systems rely on programs yielding; preemptive systems rely on the timer interrupt, which needs no cooperation.',
      'zh-TW': '協同式系統仰賴程式主動讓出；搶占式系統仰賴計時器（timer）中斷，不需要程式配合。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must “set the timer” be a privileged instruction?',
      'zh-TW': '為什麼「設定計時器」必須是特權指令（privileged instruction）？',
    },
    options: [
      {
        en: 'Otherwise a program could turn the timer off (or set a huge value) and keep the CPU forever',
        'zh-TW': '否則程式可以把計時器關掉（或設成很大的值），永遠占著 CPU',
      },
      {
        en: 'Programs could otherwise set the clock back and make their time slice look shorter',
        'zh-TW': '否則程式可以把時鐘調回去，讓自己的時間配額看起來比較短',
      },
      { en: 'It saves memory', 'zh-TW': '它可以省記憶體' },
      { en: 'It makes programs portable', 'zh-TW': '它讓程式容易移植' },
    ],
    answer: 0,
    explanation: {
      en: 'The timer is the OS’s only guaranteed way back into control; a user program must not be able to touch it.',
      'zh-TW': '計時器是作業系統保證能重新取得控制權的唯一方法；使用者程式不能碰它。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'The timer interrupts every 10 ms and the OS runs 5 CPU-bound processes round-robin. What is the longest a process can wait for its next turn (ignoring switch cost), in ms?',
      'zh-TW':
        '計時器每 10 ms 中斷一次，作業系統以循環排程（RR）執行 5 個 CPU-bound（CPU 密集）的行程。一個行程等到下一次輪到它，最久要等多少 ms（忽略切換成本）？',
    },
    answer: 40,
    unit: 'ms',
    explanation: {
      en: 'The other 4 processes each run one 10 ms slice: 4 × 10 = 40 ms.',
      'zh-TW': '其他 4 個行程各執行一個 10 ms 的時間配額（time quantum）：4 × 10 = 40 ms。',
    },
  },
];

export default quiz;
