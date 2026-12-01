/** Narration for the timer-interrupt scenario. */
export const timerStrings = {
  en: {
    'scenario.timer': 'Timer interrupt',
    'variant.switch': 'Switch to next process',
    'variant.continue': 'Keep current process',
    'tm.ram.p1': 'P1’s PCB',
    'tm.ram.p2': 'P2’s PCB',
    'tm.ram.p3': 'P3’s PCB',
    'tm.cell.onCpu': 'on the CPU',
    'tm.cell.saved': 'regs saved',
    'tm.start.1':
      'gcc (P1) is compiling in user mode on CPU 0 and never makes a system call for a while; {next} waits in the ready queue. The kernel has set CPU 0’s local APIC timer, so it will get the CPU back no matter what P1 does.',
    'tm.start.2':
      'gcc (P1) is compiling in user mode on CPU 0; {next} waits in CPU 0’s ready queue. CPU 1 runs P2 with its own timer and its own run queue. The kernel has set CPU 0’s local APIC timer, so it will get the CPU back no matter what P1 does.',
    'tm.fire':
      'The timer reaches the time the kernel programmed (on modern CPUs a TSC deadline, not a countdown) and interrupts its own core. No device and no bus are involved: the local APIC sits inside the CPU.',
    'tm.enter':
      'CPU 0 saves P1’s user-mode state, switches to kernel mode and jumps to the timer interrupt handler.',
    'tm.tick.switch':
      'The handler updates the clock and runs the scheduler’s tick, which charges P1 for its CPU time. P1 has used up its time slice and {next} should run now (in Linux 6.6+ EEVDF: {next} is eligible with an earlier deadline), so the tick sets “need reschedule”.',
    'tm.tick.continue':
      'The handler updates the clock and runs the scheduler’s tick, which charges P1 for its CPU time. With this scenario’s 4 ms tick (250 Hz), one whole tick always uses up P1’s time slice (Linux 6.6+ EEVDF default slice: at most about 3 ms), so the tick sets “need reschedule” here too. (At 1000 Hz a 1 ms tick can be shorter than the slice on a multi-core machine.)',
    'tm.repick':
      'Before returning to user mode the kernel sees the flag and calls `schedule()`. But {next} is not eligible yet: it has had more than its fair share lately, so its vruntime is still above the average (in CFS terms, P1 still has the lowest vruntime). The scheduler picks P1 again, so there is no context switch.',
    'tm.return':
      'The handler returns from the interrupt to P1, which continues in user mode without noticing it was interrupted.',
    'tm.done.continue':
      'Done: a few microseconds of kernel time. Ticks like this happen many times per second and are how the kernel keeps control of a busy CPU.',
    'tm.pick':
      'Before returning to user mode the kernel sees the flag and calls `schedule()`: P1 goes back into the ready queue (Running → Ready), and {next} is picked.',
    'tm.save':
      'Context switch, part 1: `switch_mm_irqs_off` loads CR3 with {next}’s page-table root, switching the address space (with process-context IDs the TLB keeps tagged entries instead of being flushed). Then `__switch_to_asm` pushes P1’s remaining registers on its kernel stack and stores the stack pointer in P1’s PCB.',
    'tm.load':
      'Part 2: the stack pointer is loaded from {next}’s PCB and {next}’s registers are popped from its kernel stack. From this instruction on, the CPU is running {next}.',
    'tm.resume':
      'Return to user mode: {next} continues exactly where it was last stopped, as if it had never left the CPU.',
    'tm.done.switch.1':
      'Done. The switch itself takes a microsecond or two; the bigger cost is the colder caches and TLB afterwards.',
    'tm.done.switch.2':
      'Done. CPU 1 never noticed: its own timer and run queue are independent. Each CPU runs this same routine on its own.',
    'obs.tm.0': 'Local timer interrupts, counted separately for each CPU.',
    'obs.tm.1':
      'Voluntary (it slept) and involuntary (it was preempted) context switches of a process.',
    'obs.tm.2':
      'The scheduler’s bookkeeping for a process, including its runtime and number of switches.',
    'obs.tm.3': 'The in and cs columns: interrupts and context switches per second, system-wide.',
  },
  'zh-TW': {
    'scenario.timer': '計時器中斷',
    'variant.switch': '切換下一個行程',
    'variant.continue': '繼續執行目前行程',
    'tm.ram.p1': 'P1 的 PCB',
    'tm.ram.p2': 'P2 的 PCB',
    'tm.ram.p3': 'P3 的 PCB',
    'tm.cell.onCpu': '正在 CPU 上',
    'tm.cell.saved': '已存暫存器',
    'tm.start.1':
      'gcc（P1）在 CPU 0 上以使用者模式編譯，好一陣子都不做系統呼叫；{next} 在就緒佇列等待。核心已設定 CPU 0 的 local APIC 計時器，所以不論 P1 做什麼，核心都能拿回 CPU。',
    'tm.start.2':
      'gcc（P1）在 CPU 0 上以使用者模式編譯；{next} 在 CPU 0 的就緒佇列等待。CPU 1 執行 P2，有自己的計時器與執行佇列。核心已設定 CPU 0 的 local APIC 計時器，所以不論 P1 做什麼，核心都能拿回 CPU。',
    'tm.fire':
      '計時器到達核心設定的時間點（現代 CPU 用 TSC deadline，而不是倒數），中斷它所屬的 CPU 核心。過程不經過任何裝置或匯流排：local APIC 就在 CPU 內部。',
    'tm.enter':
      'CPU 0 保存 P1 的使用者模式狀態，切換到核心模式，跳到計時器的 ISR（interrupt service routine，中斷處理常式）。',
    'tm.tick.switch':
      '處理常式更新時鐘並執行排程器的 tick，把這段 CPU 時間記到 P1 帳上。P1 的時間配額已用完，應該換 {next} 執行（Linux 6.6 起的 EEVDF：{next} 合格且截止時間較早），於是 tick 設定「需要重新排程」旗標。',
    'tm.tick.continue':
      '處理常式更新時鐘並執行排程器的 tick，把這段 CPU 時間記到 P1 帳上。本情境的 tick 是 4 ms（250 Hz），跑滿一個 tick 一定會用完 P1 的時間配額（Linux 6.6 起 EEVDF 的預設時間配額：最多約 3 ms），所以這裡 tick 一樣會設定「需要重新排程」旗標。（在 1000 Hz 下，多核機器上 1 ms 的 tick 可能比時間配額短。）',
    'tm.repick':
      '返回使用者模式之前，核心看到旗標而呼叫 `schedule()`。但 {next} 還不合格：它最近用掉的 CPU 時間超過應得的份額，vruntime 仍高於平均（以 CFS 的說法，P1 的 vruntime 仍是最小的）。排程器再次選中 P1，所以沒有 context switch。',
    'tm.return': '處理常式從中斷返回 P1；P1 繼續以使用者模式執行，完全不知道自己被中斷過。',
    'tm.done.continue':
      '完成：只花了幾微秒的核心時間。這種 tick 每秒發生很多次，核心就是靠它在 CPU 忙碌時保有控制權。',
    'tm.pick':
      '返回使用者模式之前，核心看到旗標而呼叫 `schedule()`：P1 回到就緒佇列（執行 → 就緒），選出 {next}。',
    'tm.save':
      'context switch（內容切換）第一步：`switch_mm_irqs_off` 把 {next} 的 page table 根位址載入 CR3，切換位址空間（有行程內容識別碼 PCID 時，TLB 保留加上標記的項目而不必全部清除）。接著 `__switch_to_asm` 把 P1 其餘的暫存器推入它的 kernel stack，並把 stack pointer 存進 P1 的 PCB。',
    'tm.load':
      '第二步：從 {next} 的 PCB 載入 stack pointer，再從它的 kernel stack 彈出 {next} 的暫存器。從這道指令起，CPU 執行的就是 {next}。',
    'tm.resume': '返回使用者模式：{next} 從上次停下的地方繼續執行，就像從來沒離開過 CPU。',
    'tm.done.switch.1': '完成。切換本身只要一兩微秒；更大的代價是切換後快取與 TLB 變「冷」了。',
    'tm.done.switch.2':
      '完成。CPU 1 完全沒有察覺：它的計時器與執行佇列是獨立的。每顆 CPU 各自執行同樣的流程。',
    'obs.tm.0': '各 CPU 分別計數的 local 計時器中斷。',
    'obs.tm.1': '行程的自願（自己睡眠）與非自願（被搶占）context switch 次數。',
    'obs.tm.2': '排程器為行程記錄的資料，包括執行時間與切換次數。',
    'obs.tm.3': 'in 與 cs 欄位：全系統每秒的中斷與 context switch 次數。',
  },
};
