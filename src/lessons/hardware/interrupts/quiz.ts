import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the key difference between an interrupt and a trap?',
      'zh-TW': '中斷（interrupt）與 trap（陷阱）最主要的差別是什麼？',
    },
    options: [
      {
        en: 'Interrupts run in user mode, traps in kernel mode',
        'zh-TW': '中斷在使用者模式執行，trap 在核心模式執行',
      },
      {
        en: 'An interrupt comes from a device, asynchronously; a trap is caused by the current instruction',
        'zh-TW': '中斷由裝置非同步地觸發；trap 則由正在執行的指令所引起',
      },
      {
        en: 'A trap always signals an error; an interrupt never does',
        'zh-TW': 'trap 一定代表發生錯誤，中斷則從來不是',
      },
      {
        en: 'Traps can be masked like device interrupts, but only interrupts save the PC',
        'zh-TW': 'Trap 可以像裝置中斷一樣被遮蔽，但只有中斷會保存 PC',
      },
    ],
    answer: 1,
    explanation: {
      en: 'Interrupts are asynchronous: a device signals the CPU whenever it likes. Traps (system calls) and exceptions (divide error, page fault) are synchronous: a specific instruction causes them. In this simulator all of them, including the `int 0x80` system call, are dispatched through the vector table; on x86-64 the `syscall` instruction is the exception, jumping straight to a fixed entry point.',
      'zh-TW':
        '中斷是非同步（asynchronous）的：裝置隨時可能通知 CPU。trap（系統呼叫）與 page fault（分頁錯誤）、除法錯誤這類例外都是同步的：由特定的指令引起。在本模擬器中，它們（包括 `int 0x80` 系統呼叫）都經過中斷向量表（interrupt vector table）分派；x86-64 的 `syscall` 指令是例外，直接跳往固定的進入點。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'While the disk handler runs at IPL 2 (IPL: interrupt priority level), the keyboard (priority 1) raises an interrupt. What happens?',
      'zh-TW':
        '磁碟處理常式在 IPL 2（IPL：interrupt priority level，中斷優先權等級）下執行時，鍵盤（優先權 1）發出中斷。會發生什麼事？',
    },
    options: [
      { en: 'The keyboard interrupt is lost', 'zh-TW': '鍵盤中斷遺失' },
      { en: 'The disk handler is interrupted immediately', 'zh-TW': '磁碟處理常式立刻被中斷' },
      {
        en: 'It stays pending until the IPL drops below its priority and interrupts are re-enabled (here, after `iret`)',
        'zh-TW': '保持待處理，IPL 降到它以下且中斷重新開啟後（本課是 `iret` 之後）才受理',
      },
      {
        en: 'The keyboard interrupt preempts at once, because a lower priority number always means higher priority',
        'zh-TW': '鍵盤中斷會立刻搶占磁碟處理常式，因為優先權數字越小代表優先權越高',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Masking delays a request; the interrupt controller keeps it pending. That is why handlers must be short: while a handler runs, lower-priority devices wait.',
      'zh-TW':
        '遮罩只是延後請求，中斷控制器（interrupt controller）會讓它保持待處理。這也是處理常式必須很短的原因：處理常式執行期間，較低優先權的裝置都得等待。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does the hardware, not the handler, save the interrupted PC?',
      'zh-TW': '為什麼被中斷的 PC 必須由硬體儲存，而不是由處理常式儲存？',
    },
    options: [
      {
        en: 'Saving it in software would take too many cycles, and fast devices cannot wait for that long',
        'zh-TW': '用軟體保存要花太多時脈週期，而快速裝置等不了那麼久',
      },
      {
        en: 'Because jumping to the handler overwrites the PC, so it must be saved as part of the jump',
        'zh-TW': '因為跳到處理常式本身就會覆寫 PC，所以必須在跳躍的同時儲存',
      },
      { en: 'To make the handler faster', 'zh-TW': '為了讓處理常式更快' },
      { en: 'It doesn’t matter who saves it', 'zh-TW': '由誰儲存都無所謂' },
    ],
    answer: 1,
    explanation: {
      en: 'The moment the CPU starts executing the handler, the old PC is gone. So the CPU pushes PC and flags (and switches stacks) atomically as part of taking the interrupt; software saves the remaining registers afterwards.',
      'zh-TW':
        'CPU 一開始執行處理常式，舊的 PC 就不見了。因此 CPU 在接受中斷時，會不可分割（atomic）地推入 PC 與旗標（並切換 stack（堆疊））；其餘暫存器（register）才由軟體接著儲存。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the nested scenario, what is the largest number of saved contexts on the kernel stack at the same time?',
      'zh-TW': '在巢狀中斷情境中，kernel stack（核心堆疊）上同時儲存的執行狀態最多有幾層？',
    },
    answer: 2,
    explanation: {
      en: 'The user program’s context, then the disk handler’s context when the timer interrupts it.',
      'zh-TW':
        '先是使用者程式的狀態，接著計時器（timer）中斷磁碟處理常式時，再加上磁碟處理常式的狀態。',
    },
  },
];

export default quiz;
