import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.ok':
      'A C program calls printf("hi\\n"). Writing to the terminal needs the kernel, so somewhere below printf() a system call must happen. We follow the call on x86-64 Linux.',
    'init.error':
      'This time the program calls write() itself with descriptor 99, which was never opened. We follow how the kernel reports the error back to the program.',
    'err.call':
      'The application calls write(99, buf, 3) directly, without printf(). The call goes straight to the libc wrapper; nothing is buffered.',
    'step.printf':
      'The application calls printf(), a library function in libc (in the code, my_printf is a much simplified version of it). Nothing privileged has happened yet; this is an ordinary function call in user mode.',
    'step.libc':
      'libc formats the text into a buffer and, when it decides to flush, calls the POSIX function write(fd, buf, count).',
    'step.wrapper':
      'write() in libc is a thin wrapper. It exists so that C code can call a system call like a normal function.',
    'step.regs':
      'The wrapper loads the system-call convention: the call NUMBER goes in rax (1 = write), the arguments in rdi, rsi, rdx (fd, buffer address, count).',
    'step.syscall':
      'The wrapper executes the `syscall` instruction. It is not privileged; it is the dedicated, fast way for user code to ask the kernel for a service (interrupts and exceptions also enter the kernel, but they are not requests).',
    'step.enter':
      'The CPU, in one step: saves the return address in rcx and the flags in r11, switches to ring 0 and jumps to the address the kernel stored in a special register (MSR_LSTAR).',
    'step.entry':
      'The kernel’s assembly entry code switches to the kernel stack, saves the user registers and calls the C function do_syscall_64.',
    'step.table':
      'do_syscall_64 checks that the number in rax is a valid system call, then uses rax as an index into the system-call table: entry 1 is the kernel’s write handler (sys_write). The user cannot pick any other kernel address.',
    'ok.handler':
      'sys_write looks up descriptor 1 and finds an open terminal. It checks the user pointer, copies the 3 bytes from user memory (copy_from_user) and asks the terminal driver to write them.',
    'ok.ret':
      'The handler returns 3 — the number of bytes written — which the entry code leaves in rax.',
    'step.sysret':
      'The kernel executes `sysret`. The CPU is still in ring 0 while it runs; it restores the user RIP from rcx and the flags from r11 and switches back to ring 3. rax holds the result; every other register keeps its value, except rcx and r11, which the ABI counts as clobbered.',
    'ok.wrapper':
      'Back in user mode, in the wrapper: rax = 3 is not negative, so it is returned unchanged.',
    'ok.done':
      'printf() finishes and returns to the application. The mode bit flipped twice; the crossing itself costs a few hundred nanoseconds, and the terminal write adds more.',
    'err.handler': 'sys_write looks up descriptor 99 and finds nothing open: it cannot proceed.',
    'err.ret':
      'Linux returns errors as negative numbers: the handler returns -EBADF = -9 in rax. Nothing was written.',
    'err.wrapper':
      'Back in user mode, the libc wrapper sees a value in the range -4095…-1, stores 9 (EBADF) in the thread-local variable errno and returns -1 to its caller. That is how the C API reports system-call failure.',
    'err.done':
      'The program sees -1 and can inspect errno (or perror). The kernel never trusted the user’s argument: it validated everything.',
    'scenario.label': 'Scenario',
    'scenario.ok': 'Successful write',
    'scenario.error': 'Failing write',
    'phase.title': 'Stages',
    'phase.user': 'User mode',
    'phase.trap': 'Crossing',
    'phase.kernel': 'Kernel',
    'phase.return': 'Return',
    'layer.app': 'Application: printf()',
    'layer.appWrite': 'Application: write(99, …)',
    'layer.libc': 'libc',
    'layer.wrapper': 'write() wrapper',
    'layer.cpu': 'CPU: syscall / sysret',
    'layer.entry': 'Kernel entry code',
    'layer.table': 'System-call table',
    'layer.handler': 'sys_write handler',
    'regs.title': 'Registers',
    'regs.empty': '—',
    'mode.user': 'user mode (ring 3)',
    'mode.kernel': 'kernel mode (ring 0)',
    'result.title': 'Returned to the program',
    'errno.title': 'errno',
    'panel.numbers': 'Syscall numbers',
    'numbers.note':
      'x86-64 Linux numbers. They differ per architecture (and are an ABI that Linux never changes).',
    'numbers.nr': 'rax',
    'numbers.name': 'System call',
  },
  'zh-TW': {
    'init.ok':
      'C 程式呼叫 printf("hi\\n")。寫到終端機需要核心，所以在 printf() 之下某處必定發生系統呼叫。我們在 x86-64 Linux 上跟著這次呼叫。',
    'init.error':
      '這次程式自己用描述子 99 呼叫 write()，而這個描述子從未開啟。我們看核心如何把錯誤回報給程式。',
    'err.call':
      '應用程式不經過 printf()，直接呼叫 write(99, buf, 3)。呼叫直接進入 libc 的 wrapper，沒有任何緩衝。',
    'step.printf':
      '應用程式呼叫 printf()，這是 libc 中的函式庫函式（程式碼中的 my_printf 是它的大幅簡化版）。目前還沒有任何特權的事情發生；這只是使用者模式下一般的函式呼叫。',
    'step.libc':
      'libc 把文字格式化到緩衝區，決定要寫出時，就呼叫 POSIX 函式 write(fd, buf, count)。',
    'step.wrapper':
      'libc 中的 write() 是一層薄薄的 wrapper。它的存在讓 C 程式碼能像呼叫一般函式那樣呼叫系統呼叫。',
    'step.regs':
      'wrapper 依呼叫約定設定暫存器：呼叫的「編號」放在 rax（1 = write），參數放在 rdi、rsi、rdx（fd、緩衝區位址、長度）。',
    'step.syscall':
      'wrapper 執行 `syscall` 指令。它不是特權指令，而是使用者程式碼向核心要求服務的專用快速途徑（中斷與例外也會進入核心，但它們不是服務要求）。',
    'step.enter':
      'CPU 一次完成：把返回位址存進 rcx、旗標存進 r11，切換到 ring 0，並跳到核心存在特殊暫存器（MSR_LSTAR）中的位址。',
    'step.entry':
      '核心的組合語言進入程式碼切換到 kernel stack、儲存使用者暫存器，再呼叫 C 函式 do_syscall_64。',
    'step.table':
      'do_syscall_64 檢查 rax 中的編號是不是有效的系統呼叫，再用 rax 當索引查系統呼叫表：第 1 項是核心的 write 處理常式（sys_write）。使用者無法選擇其他核心位址。',
    'ok.handler':
      'sys_write 查找描述子 1，找到一個開啟的終端機。它先檢查使用者指標，把那 3 個位元組從使用者記憶體複製過來（copy_from_user），再請終端機驅動程式寫出。',
    'ok.ret': '處理常式回傳 3（寫出的位元組數），進入程式碼把它留在 rax。',
    'step.sysret':
      '核心執行 `sysret`。執行這條指令時 CPU 仍在 ring 0；它從 rcx 恢復使用者的 RIP、從 r11 恢復旗標，並切回 ring 3。rax 存放結果；其他暫存器都保留原值，只有 rcx 與 r11 在呼叫約定（ABI）中算是會被覆寫。',
    'ok.wrapper': '回到使用者模式，在 wrapper 中：rax = 3 不是負數，所以原樣回傳。',
    'ok.done':
      'printf() 完成並返回應用程式。模式位元翻轉了兩次；穿越本身大約花數百奈秒，寫到終端機還要再多花一些時間。',
    'err.handler': 'sys_write 查找描述子 99，發現沒有任何開啟的檔案：它無法繼續。',
    'err.ret': 'Linux 以負數回報錯誤：處理常式在 rax 回傳 -EBADF = -9。什麼也沒有寫出。',
    'err.wrapper':
      '回到使用者模式，libc 的 wrapper 看到落在 -4095…-1 範圍的值，把 9（EBADF）存進執行緒區域變數 errno，並對呼叫者回傳 -1。C API 就是這樣回報系統呼叫失敗的。',
    'err.done':
      '程式看到 -1，可以檢查 errno（或呼叫 perror）。核心從不信任使用者的參數：每一項都經過驗證。',
    'scenario.label': '情境',
    'scenario.ok': '成功的寫入',
    'scenario.error': '失敗的寫入',
    'phase.title': '階段',
    'phase.user': '使用者模式',
    'phase.trap': '跨越',
    'phase.kernel': '核心',
    'phase.return': '返回',
    'layer.app': '應用程式：printf()',
    'layer.appWrite': '應用程式：write(99, …)',
    'layer.libc': 'libc',
    'layer.wrapper': 'write() wrapper',
    'layer.cpu': 'CPU：syscall／sysret',
    'layer.entry': '核心進入程式碼',
    'layer.table': '系統呼叫表',
    'layer.handler': 'sys_write 處理常式',
    'regs.title': '暫存器',
    'regs.empty': '—',
    'mode.user': '使用者模式（ring 3）',
    'mode.kernel': '核心模式（ring 0）',
    'result.title': '回傳給程式的值',
    'errno.title': 'errno',
    'panel.numbers': '系統呼叫編號',
    'numbers.note':
      'x86-64 Linux 的編號。不同架構的編號不同（而且這是一個 Linux 從不更動的 ABI）。',
    'numbers.nr': 'rax',
    'numbers.name': '系統呼叫',
  },
});

export type StringKey = keyof (typeof strings)['en'];
