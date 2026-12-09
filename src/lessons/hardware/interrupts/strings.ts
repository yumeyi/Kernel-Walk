import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Scenario',
    'scenario.device': 'Key press (hardware interrupt)',
    'scenario.syscall': 'read() (system call trap)',
    'scenario.exception': 'Divide by zero (exception)',
    'scenario.nested': 'Nested interrupts & masking',
    'phase.title': 'Stages',
    'phase.run': 'Program runs',
    'phase.signal': 'Event signaled',
    'phase.save': 'Save state',
    'phase.lookup': 'Find handler (vector)',
    'phase.handle': 'Run handler',
    'phase.restore': 'Restore state',
    'phase.resume': 'Return from interrupt',
    'cpu.title': 'CPU',
    'cpu.mode': 'Mode',
    'cpu.user': 'user',
    'cpu.kernel': 'kernel',
    'cpu.ipl': 'IPL',
    'cpu.pc': 'PC',
    'cpu.running': 'Running',
    'cpu.eax': 'eax',
    'ctx.entry': 'shared entry/exit code common_entry (for the {h})',
    'ctx.user': 'user program',
    'ctx.other-process': 'another process',
    'ctx.keyboard': 'keyboard handler',
    'ctx.disk': 'disk handler',
    'ctx.timer': 'timer handler',
    'ctx.syscall': 'system call',
    'ctx.fault': 'exception handler',
    'ctx.hw': 'CPU hardware (entering the kernel)',
    'dev.title': 'Devices (higher priority first)',
    'dev.timer': 'Timer',
    'dev.disk': 'Disk',
    'dev.keyboard': 'Keyboard',
    'dev.prio': 'prio {p} · IRQ {irq}',
    'irq.idle': 'idle',
    'irq.asserted': 'requesting',
    'irq.pending': 'pending (masked)',
    'irq.in-service': 'in service',
    'idt.title': 'Interrupt vector table',
    'idt.exception': 'exception',
    'idt.irq': 'IRQ',
    'idt.trap': 'trap',
    'stack.title': 'Kernel stack (saved contexts)',
    'stack.empty': 'empty',
    'stack.frame': '{ctx} @ {pc} · {mode} · IPL {ipl}',
    terminated: '(process terminated)',
    'device.run': 'A user program is running in user mode. Interrupts are enabled (IPL 0).',
    'device.signal':
      'A key is pressed. The keyboard controller raises IRQ 1. The CPU notices it only between instructions, after finishing the current one.',
    'device.save':
      'The hardware switches to kernel mode and the kernel stack, and pushes the interrupted PC and flags so the program can be resumed exactly where it stopped.',
    'device.lookup':
      'IRQ 1 is mapped to vector 33. The CPU loads the handler address from entry 33 of the interrupt vector table.',
    'device.handle':
      'Software saves the remaining registers, raises the IPL to the keyboard’s priority, and runs the handler: it reads the scan code from the controller’s data port.',
    'device.eoi':
      'The handler acknowledges the interrupt (end of interrupt), so the controller can deliver the next one.',
    'device.restore': 'The IPL is lowered again and the saved registers are restored.',
    'device.resume':
      '`iret` pops the saved PC and flags: back in user mode, at the next instruction.',
    'device.continue':
      'The program continues as if nothing happened. The key is now in the terminal buffer for whoever reads it.',
    'syscall.run':
      'The program calls read(fd, buf, 4). The C library wrapper prepares the arguments in registers.',
    'syscall.trap':
      'The wrapper puts the system-call number (3 = read) in eax and executes `int 0x80`: a deliberate, synchronous trap.',
    'syscall.save':
      'Exactly like an interrupt: the hardware switches to kernel mode and the kernel stack and pushes the user PC and flags.',
    'syscall.lookup': 'Vector 128 (0x80) leads to the system-call entry point.',
    'syscall.dispatch':
      'The entry code saves the remaining registers (a trap leaves the IPL unchanged), then uses eax as an index into the system-call table and calls sys_read with the arguments from ebx, ecx, edx.',
    'syscall.return':
      'sys_read copies 4 bytes into the user buffer and stores the result, 4, in the saved eax. (If no data were ready, the process would block here and the scheduler would run another.)',
    'syscall.restore': 'Registers are restored — with eax now holding the return value.',
    'syscall.resume': '`iret` returns to user mode, right after the `int 0x80` instruction.',
    'syscall.continue': 'read() returns 4 to the program.',
    'exception.run': 'The program executes x = a / b with b = 0.',
    'exception.detect':
      'The divide instruction itself fails. This is an exception: synchronous, caused by the instruction, and it cannot be masked.',
    'exception.save':
      'The CPU saves state. For a fault, the saved PC points at the faulting instruction, so it could be retried if the cause were fixed.',
    'exception.lookup': 'Divide error is vector 0.',
    'exception.handle':
      'The entry code saves the registers and calls divide_error. The fault happened in user mode, so the kernel sends the process SIGFPE. (In kernel mode the same fault would be a kernel bug.)',
    'exception.kill':
      'Back in the entry code, a fatal signal is pending: the process has no SIGFPE handler, so the default action applies and do_exit() terminates it. Its saved context is discarded.',
    'exception.next':
      'do_exit() calls the scheduler, which switches to another process. That process returns to user mode with `iret` from its own kernel stack. If the program had installed a SIGFPE handler, the kernel would have run that handler instead.',
    'nested.run': 'A user program is running at IPL 0.',
    'nested.disk': 'The disk finishes a transfer and raises IRQ 14 (priority 2).',
    'nested.diskEnter':
      'The CPU saves the user context and enters through vector 46; the entry code raises the IPL to 2 and calls the disk handler.',
    'nested.diskRun': 'The disk handler starts completing the request.',
    'nested.kbdMasked':
      'A key is pressed (priority {prio}). The current IPL is {ipl}, so the keyboard IRQ is masked: it stays pending — it is not lost.',
    'nested.timer':
      'The timer fires (priority {prio}). {prio} > IPL {ipl}, so it may interrupt the disk handler.',
    'nested.timerEnter':
      'The disk handler’s own context is pushed on top of the user’s. Two contexts are now saved, and the IPL is 3.',
    'nested.timerRun':
      'The timer handler updates the tick count and the time slice, quickly, and acknowledges its interrupt.',
    'nested.backToDisk':
      '`iret` returns to the disk handler, exactly where it was interrupted. IPL back to 2; the keyboard is still waiting.',
    'nested.diskDone': 'The disk handler finishes and acknowledges its interrupt.',
    'nested.unmask':
      'Back in common_entry, set_ipl(old) lowers the IPL to 0: the pending keyboard request is no longer masked. No interrupt is taken before `iret`, so the registers are restored first.',
    'nested.diskIret':
      '`iret` pops the user PC and flags, which turns interrupts back on. Back in user mode, the keyboard is still requesting.',
    'nested.kbdNow':
      'Before the user program executes another instruction, the CPU takes the keyboard interrupt (vector 33).',
    'nested.kbdRun':
      'The keyboard handler reads the key and acknowledges its interrupt. Nothing was lost, only delayed.',
    'nested.resume':
      'Back to the user program. Higher-priority handlers finished first (timer, disk, then keyboard), and each was short.',
  },
  'zh-TW': {
    'scenario.label': '情境',
    'scenario.device': '按下按鍵（硬體中斷）',
    'scenario.syscall': 'read()（系統呼叫 trap）',
    'scenario.exception': '除以零（例外）',
    'scenario.nested': '巢狀中斷與遮罩',
    'phase.title': '階段',
    'phase.run': '程式執行',
    'phase.signal': '事件發生',
    'phase.save': '儲存狀態',
    'phase.lookup': '找到處理常式（向量）',
    'phase.handle': '執行處理常式',
    'phase.restore': '還原狀態',
    'phase.resume': '從中斷返回',
    'cpu.title': 'CPU',
    'cpu.mode': '模式',
    'cpu.user': '使用者',
    'cpu.kernel': '核心',
    'cpu.ipl': 'IPL',
    'cpu.pc': 'PC',
    'cpu.running': '正在執行',
    'cpu.eax': 'eax',
    'ctx.entry': '共用的進出程式碼 common_entry（為{h}服務）',
    'ctx.user': '使用者程式',
    'ctx.other-process': '另一個行程',
    'ctx.keyboard': '鍵盤處理常式',
    'ctx.disk': '磁碟處理常式',
    'ctx.timer': '計時器處理常式',
    'ctx.syscall': '系統呼叫',
    'ctx.fault': '例外處理常式',
    'ctx.hw': 'CPU 硬體（正在進入核心）',
    'dev.title': '裝置（優先權高者在上）',
    'dev.timer': '計時器',
    'dev.disk': '磁碟',
    'dev.keyboard': '鍵盤',
    'dev.prio': '優先權 {p} · IRQ {irq}',
    'irq.idle': '閒置',
    'irq.asserted': '請求中',
    'irq.pending': '待處理（被遮罩）',
    'irq.in-service': '處理中',
    'idt.title': '中斷向量表',
    'idt.exception': '例外',
    'idt.irq': 'IRQ',
    'idt.trap': 'Trap',
    'stack.title': 'Kernel stack（儲存的執行狀態）',
    'stack.empty': '空',
    'stack.frame': '{ctx} @ {pc} · {mode} · IPL {ipl}',
    terminated: '（行程已終止）',
    'device.run': '使用者程式在使用者模式下執行。中斷是開啟的（IPL 0）。',
    'device.signal':
      '按下一個鍵。鍵盤控制器發出 IRQ 1。CPU 只會在指令之間察覺中斷，所以會先完成目前的指令。',
    'device.save':
      '硬體切換到核心模式與 kernel stack，並推入被中斷的 PC 與旗標，讓程式之後能從原處精確地繼續。',
    'device.lookup': 'IRQ 1 對應到向量 33。CPU 從中斷向量表第 33 項載入處理常式的位址。',
    'device.handle':
      '軟體儲存其餘暫存器、把 IPL 提高到鍵盤的優先權，然後執行處理常式：從控制器的資料埠讀出掃描碼。',
    'device.eoi': '處理常式回報中斷結束（EOI），讓控制器可以送出下一個中斷。',
    'device.restore': '把 IPL 降回原值，並還原先前儲存的暫存器。',
    'device.resume': '`iret` 彈出儲存的 PC 與旗標：回到使用者模式，從下一道指令繼續。',
    'device.continue': '程式繼續執行，就像什麼事都沒發生。按鍵已經放進終端機緩衝區，等待讀取。',
    'syscall.run': '程式呼叫 read(fd, buf, 4)。C 函式庫的 wrapper 把參數放進暫存器。',
    'syscall.trap':
      'wrapper 把系統呼叫編號（3 = read）放進 eax，並執行 `int 0x80`：一個刻意的、同步的 trap。',
    'syscall.save': '和中斷完全一樣：硬體切換到核心模式與 kernel stack，並推入使用者的 PC 與旗標。',
    'syscall.lookup': '向量 128（0x80）通往系統呼叫的進入點。',
    'syscall.dispatch':
      '進入程式碼先儲存其餘暫存器（trap 不改變 IPL），再以 eax 當作系統呼叫表的索引，並以 ebx、ecx、edx 中的參數呼叫 sys_read。',
    'syscall.return':
      'sys_read 把 4 個位元組複製到使用者緩衝區，並把結果 4 存入儲存的 eax。（如果資料還沒準備好，行程會在這裡阻塞，排程器改執行其他行程。）',
    'syscall.restore': '還原暫存器，此時 eax 裝的是回傳值。',
    'syscall.resume': '`iret` 回到使用者模式，從 `int 0x80` 的下一道指令繼續。',
    'syscall.continue': 'read() 傳回 4 給程式。',
    'exception.run': '程式執行 x = a / b，而 b = 0。',
    'exception.detect': '除法指令本身失敗。這是一個例外：同步的、由指令本身引起，而且無法被遮罩。',
    'exception.save':
      'CPU 儲存狀態。對於錯誤（fault）類的例外，儲存的 PC 指向出錯的那道指令，因此如果原因被排除就能重新執行。',
    'exception.lookup': '除法錯誤是向量 0。',
    'exception.handle':
      '進入程式碼儲存暫存器，並呼叫 divide_error。錯誤發生在使用者模式，所以核心送出 SIGFPE 給該行程。（若發生在核心模式，代表核心本身有錯誤。）',
    'exception.kill':
      '回到進入程式碼時，行程有一個致命的待處理訊號：它沒有設定 SIGFPE 訊號處理常式，因此採用預設動作，由 do_exit() 終止行程，丟棄它儲存的狀態。',
    'exception.next':
      'do_exit() 呼叫排程器，切換到另一個行程。該行程從它自己的 kernel stack 以 `iret` 回到使用者模式。如果程式有安裝 SIGFPE 訊號處理常式，核心會改為執行該處理常式。',
    'nested.run': '使用者程式在 IPL 0 下執行。',
    'nested.disk': '磁碟完成一次傳輸，發出 IRQ 14（優先權 2）。',
    'nested.diskEnter':
      'CPU 儲存使用者的狀態並經由向量 46 進入；進入程式碼把 IPL 提高到 2，再呼叫磁碟處理常式。',
    'nested.diskRun': '磁碟處理常式開始完成這次請求。',
    'nested.kbdMasked':
      '按下一個鍵（優先權 {prio}）。目前 IPL 是 {ipl}，所以鍵盤 IRQ 被遮罩：它保持待處理，並不會遺失。',
    'nested.timer': '計時器觸發（優先權 {prio}）。{prio} > IPL {ipl}，因此可以中斷磁碟處理常式。',
    'nested.timerEnter':
      '磁碟處理常式自己的狀態被推到使用者狀態之上。現在儲存了兩層狀態，IPL 為 3。',
    'nested.timerRun': '計時器處理常式快速更新時脈計數與時間配額，並回報中斷結束。',
    'nested.backToDisk': '`iret` 回到磁碟處理常式被打斷的地方。IPL 回到 2；鍵盤仍是待處理。',
    'nested.diskDone': '磁碟處理常式完成，並回報中斷結束。',
    'nested.unmask':
      '回到 common_entry，set_ipl(old) 把 IPL 降到 0：待處理的鍵盤請求不再被遮罩。但 `iret` 之前不會受理新的中斷，所以先還原暫存器。',
    'nested.diskIret':
      '`iret` 彈出使用者的 PC 與旗標，中斷隨之重新開啟。回到使用者模式，鍵盤仍在請求中。',
    'nested.kbdNow': '在使用者程式執行下一道指令之前，CPU 先接受鍵盤中斷（向量 33）。',
    'nested.kbdRun': '鍵盤處理常式讀取按鍵，並回報中斷結束。沒有遺失，只是延後了。',
    'nested.resume':
      '回到使用者程式。較高優先權的處理常式先完成（計時器、磁碟，然後是鍵盤），而且每個都很短。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
