import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.syscall':
      'The CPU has a mode bit. In user mode (x86 ring 3) it refuses privileged instructions; in kernel mode (ring 0) everything is allowed. A user program runs in user mode and must ask the kernel for help with a system call.',
    'init.interrupt':
      'A user program is running in user mode when a hardware timer fires. Interrupts also switch the CPU into kernel mode.',
    'init.privileged':
      'A user program runs in user mode — and tries to do something only the kernel may do.',
    'sys.compute':
      'The program does ordinary computation. Instructions like `add` are allowed in any mode.',
    'sys.call':
      'The program wants to write to a device, which it may not do itself. It executes the `syscall` instruction — a deliberate, controlled way to enter the kernel.',
    'sys.enter':
      'The hardware sets the mode to kernel (ring 0), and jumps to the entry point the kernel stored in the `IA32_LSTAR` register (its entry code then switches to the kernel stack) — the program cannot jump to arbitrary kernel code.',
    'sys.work':
      'The kernel checks the request, then performs the privileged I/O (`out`) on the program’s behalf.',
    'sys.ret':
      'Its work done, the kernel executes `sysret`. The CPU is still in kernel mode while this instruction runs; it is the instruction that switches back.',
    'sys.back':
      '`sysret` has restored user mode, and the program continues at the instruction after `syscall`, now with the result. The mode bit changed twice, once in each direction.',
    'int.compute': 'The program computes in user mode.',
    'int.irq':
      'The timer chip raises an interrupt. The hardware saves the program’s PC, switches to kernel mode and jumps through the interrupt vector table — without any cooperation from the program.',
    'int.handler':
      'The kernel’s timer interrupt handler runs in kernel mode and updates the clock.',
    'int.sched':
      'The scheduler may decide that the program has used up its time slice and pick another process.',
    'int.iret':
      'The kernel executes `iret`. The CPU is still in kernel mode while it runs; `iret` restores the saved PC and the user mode.',
    'int.back':
      'User mode again. The program never noticed — or the CPU is now running someone else.',
    'priv.compute': 'The program computes normally.',
    'priv.try':
      'The program executes `hlt`, which would stop the CPU. This is a privileged instruction, and the CPU is in user mode.',
    'priv.fault':
      'The CPU refuses to execute it and raises a general-protection fault (an exception of the fault kind), switching to kernel mode and entering the kernel’s fault handler.',
    'priv.kill':
      'The kernel decides the program is misbehaving and terminates it. The instruction did nothing; the machine is safe.',
    'priv.sched': 'The scheduler picks another process to run.',
    'priv.iret':
      'The kernel executes `iret` to resume the chosen process. The CPU is still in kernel mode while it runs; `iret` restores that process’s PC and user mode.',
    'priv.back': 'Back in user mode, now running a different process. The faulty program is gone.',
    'scenario.label': 'Scenario',
    'scenario.syscall': 'System call',
    'scenario.interrupt': 'Timer interrupt',
    'scenario.privileged': 'Privileged instruction',
    'phase.title': 'Stages',
    'phase.user': 'User mode',
    'phase.enter': 'Entering the kernel',
    'phase.kernel': 'Kernel mode',
    'phase.leave': 'Returning',
    'cpu.mode': 'Mode bit',
    'cpu.user': 'user mode',
    'cpu.kernel': 'kernel mode',
    'cpu.ring': 'x86 protection ring',
    'cpu.running': 'Running',
    'run.app': 'user program',
    'run.syscall': 'system-call handler',
    'run.timer': 'timer interrupt handler',
    'run.fault': 'fault handler',
    'run.scheduler': 'scheduler',
    'run.other': 'another process',
    'cpu.instr': 'Last instruction',
    'cpu.ok': 'executed',
    'cpu.trying': 'attempted',
    'cpu.fault': 'FAULT — refused',
    'cpu.killed': 'The faulting program was terminated.',
    'ring.title': 'Rings',
    'ring.0': 'Ring 0: kernel',
    'ring.1': 'Rings 1–2: rarely used',
    'ring.3': 'Ring 3: user programs',
    'panel.instr': 'Privileged or not?',
    'instr.name': 'Instruction',
    'instr.allowed': 'In user mode',
    'instr.yes': 'allowed',
    'instr.no': 'privileged → fault',
    'instr.arith': 'Plain computation',
    'instr.memory': 'Memory access inside its own address space',
    'instr.trap': 'The controlled way to enter the kernel',
    'instr.hlt': 'Stops the CPU',
    'instr.io':
      'Talks to devices directly through I/O ports (unless the OS grants I/O permission, e.g. ioperm)',
    'instr.cli': 'Masks interrupts: could block them and keep the CPU forever',
    'instr.cr3': 'Loads the page-table base: changes the address space',
    'instr.lidt': 'Loads the descriptor tables: changes where interrupts and faults go',
    'instr.timer':
      'Writes a model-specific register, e.g. to reprogram the timer that takes the CPU back',
  },
  'zh-TW': {
    'init.syscall':
      'CPU 有一個模式位元。在使用者模式（x86 的 ring 3）下它會拒絕特權指令；在核心模式（ring 0）下什麼都允許。使用者程式在使用者模式下執行，需要幫忙時必須用系統呼叫請核心處理。',
    'init.interrupt':
      '一個使用者程式正在使用者模式下執行，這時硬體計時器響了。中斷也會讓 CPU 切換到核心模式。',
    'init.privileged': '一個使用者程式在使用者模式下執行，並且試圖做只有核心才能做的事。',
    'sys.compute': '程式在做一般的運算。像 `add` 這樣的指令在任何模式下都允許。',
    'sys.call':
      '程式想寫入某個裝置，但它自己不能做這件事。它執行 `syscall` 指令，這是一種刻意、受控的進入核心的方式。',
    'sys.enter':
      '硬體把模式設為核心模式（ring 0），並跳到核心存在 `IA32_LSTAR` 暫存器中的進入點（核心的進入程式碼接著切換到 kernel stack）；程式不能跳到任意的核心程式碼。',
    'sys.work': '核心檢查這個要求，然後代替程式執行特權的 I/O（`out`）。',
    'sys.ret':
      '工作完成，核心執行 `sysret`。執行這條指令時 CPU 仍在核心模式；切回使用者模式的正是它。',
    'sys.back':
      '`sysret` 已恢復使用者模式，程式從 `syscall` 之後的那一條指令帶著結果繼續執行。模式位元共改變了兩次，每個方向各一次。',
    'int.compute': '程式在使用者模式下運算。',
    'int.irq':
      '計時器晶片發出中斷。硬體儲存程式的 PC，切換到核心模式，並透過中斷向量表跳轉，完全不需要程式配合。',
    'int.handler':
      '核心的計時器 ISR（interrupt service routine，中斷處理常式）在核心模式下執行，並更新時鐘。',
    'int.sched': '排程器可能判斷程式已用完時間配額，改挑另一個行程。',
    'int.iret': '核心執行 `iret`。執行它時 CPU 仍在核心模式；`iret` 會恢復儲存的 PC 與使用者模式。',
    'int.back': '又回到使用者模式。程式完全沒有察覺，或是 CPU 現在正在執行別人。',
    'priv.compute': '程式正常運算。',
    'priv.try': '程式執行 `hlt`，這會讓 CPU 停下來。這是特權指令，而 CPU 正處於使用者模式。',
    'priv.fault':
      'CPU 拒絕執行它，並引發一般保護錯誤（general-protection fault，是例外的一種），切換到核心模式並進入核心的錯誤處理常式。',
    'priv.kill': '核心判斷這個程式行為不當，把它終止。那條指令什麼都沒做；機器是安全的。',
    'priv.sched': '排程器挑選另一個行程來執行。',
    'priv.iret':
      '核心執行 `iret`，讓選中的行程繼續執行。執行它時 CPU 仍在核心模式；`iret` 會恢復那個行程的 PC 與使用者模式。',
    'priv.back': '回到使用者模式，現在執行的是另一個行程。出錯的程式已經不在了。',
    'scenario.label': '情境',
    'scenario.syscall': '系統呼叫',
    'scenario.interrupt': '計時器中斷',
    'scenario.privileged': '特權指令',
    'phase.title': '階段',
    'phase.user': '使用者模式',
    'phase.enter': '進入核心',
    'phase.kernel': '核心模式',
    'phase.leave': '返回',
    'cpu.mode': '模式位元',
    'cpu.user': '使用者模式',
    'cpu.kernel': '核心模式',
    'cpu.ring': 'x86 protection ring',
    'cpu.running': '執行中',
    'run.app': '使用者程式',
    'run.syscall': '系統呼叫處理常式',
    'run.timer': '計時器 ISR',
    'run.fault': '錯誤處理常式',
    'run.scheduler': '排程器',
    'run.other': '另一個行程',
    'cpu.instr': '最近一條指令',
    'cpu.ok': '已執行',
    'cpu.trying': '嘗試執行',
    'cpu.fault': '錯誤：被拒絕',
    'cpu.killed': '出錯的程式已被終止。',
    'ring.title': 'Protection ring',
    'ring.0': 'Ring 0：核心',
    'ring.1': 'Ring 1–2：很少使用',
    'ring.3': 'Ring 3：使用者程式',
    'panel.instr': '是特權指令嗎？',
    'instr.name': '指令',
    'instr.allowed': '在使用者模式下',
    'instr.yes': '允許',
    'instr.no': '特權 → 錯誤',
    'instr.arith': '一般運算',
    'instr.memory': '存取自己位址空間內的記憶體',
    'instr.trap': '受控地進入核心的方式',
    'instr.hlt': '讓 CPU 停下來',
    'instr.io': '經由 I/O 埠直接與裝置溝通（除非作業系統授予 I/O 權限，例如 ioperm）',
    'instr.cli': '遮罩中斷：可以擋住中斷、永遠占著 CPU',
    'instr.cr3': '載入 page table 的基底位址：改變位址空間',
    'instr.lidt': '載入描述子表：改變中斷與錯誤要去哪裡',
    'instr.timer': '寫入特定型號暫存器（MSR），例如重新設定用來收回 CPU 的計時器',
  },
});

export type StringKey = keyof (typeof strings)['en'];
