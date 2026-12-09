import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.timer':
      'P1 is running in user mode; P2 is ready, its registers saved in its process control block (PCB). The OS is about to switch because P1’s time slice is ending.',
    'init.io':
      'P1 is running; P2 is ready. P1 is about to ask for a disk read it will have to wait for, so the CPU should not sit idle.',
    'init.thread':
      'Two threads of the SAME process: T1 is running, T2 is ready. They share one address space (same page-table base) but each has its own registers and stack, saved in its own thread control block (TCB).',
    'step.interrupt':
      'The timer interrupt fires. The hardware saves the program counter and flags on the kernel stack and switches to kernel mode (a mode switch, not yet a context switch).',
    'step.syscall':
      'P1 executes the `read` system call. The CPU enters kernel mode (a mode switch).',
    'step.block':
      'The kernel sees that the data is not in memory yet: P1 cannot continue, so its state becomes waiting — a context switch is needed to keep the CPU busy.',
    'step.saveRegs':
      'Save old context — the kernel saves the CPU’s registers (pc, sp, general registers, …) into {from}’s {block}, so {from} can later continue exactly where it stopped.',
    'step.choose':
      'Choose next — the scheduler picks the next {kind} from the ready queue: {to}. Choosing costs time too.',
    'step.switchMm':
      'Load new context — first the kernel loads P2’s page-table base ({cr3}) into the MMU register. P2 now sees its own address space; the TLB entries of P1 are useless (flushed, or tagged by address-space ID).',
    'step.sameMm':
      'The address-space switch is skipped: both threads use the same address space, so the page-table base and the TLB stay as they are. This is a main reason a thread switch is cheaper.',
    'step.loadRegs':
      'Load new context — the kernel loads {to}’s saved registers from its {block} into the CPU and marks {to} running.',
    'step.resume':
      'The kernel returns to user mode (`iret`/`sysret`) at {to}’s saved program counter. {to} continues as if it had never been stopped.',
    'step.done':
      'The switch took about {us} µs of pure overhead during which no user program ran. Afterwards P2 also suffers cache and TLB misses until its working set is warm again — often a larger cost than the switch itself.',
    'step.doneThread':
      'The thread switch is cheaper: no address-space switch, and the caches and TLB stay warm for the shared data.',
    'scenario.label': 'Scenario',
    'scenario.timer': 'Timer preemption',
    'scenario.io': 'Blocking read',
    'scenario.thread': 'Switch between threads',
    'phase.title': 'Stages',
    'move.save': 'Save: CPU registers → {pcb}',
    'move.load': 'Load: {pcb} → CPU registers',
    'phase.trap': 'Enter the kernel',
    'phase.save': 'Save old context',
    'phase.choose': 'Choose next',
    'phase.load': 'Load new context',
    'phase.resume': 'Back to user mode',
    'cpu.title': 'CPU',
    'cpu.mode.user': 'user mode',
    'cpu.mode.kernel': 'kernel mode',
    'cpu.on': 'Running: {who}',
    'cpu.none': 'Running: nobody (switching)',
    'cpu.userCtx':
      'The kernel runs on the task’s kernel stack; these are the user-mode values being saved or restored, not the code the CPU is executing.',
    'reg.pc': 'pc (program counter)',
    'reg.sp': 'sp (stack pointer)',
    'reg.rax': 'rax (a general register)',
    'reg.cr3': 'page-table base (kept with the address space)',
    'pcb.title': 'PCB of {who}',
    'tcb.title': 'TCB of {who}',
    'pcb.state': 'state',
    'pcb.saved': 'saved registers',
    'pcb.none': '— (live in the CPU)',
    'pstate.running': 'running',
    'pstate.ready': 'ready',
    'pstate.waiting': 'waiting',
    'stat.overhead': 'Switch overhead',
    'stat.tlb': 'TLB',
    'tlb.kept': 'kept warm',
    'tlb.flushed': 'flushed / new space',
    'word.process': 'process',
    'word.thread': 'thread',
    'proc.p1': 'P1',
    'proc.p2': 'P2',
    'proc.t1': 'T1',
    'proc.t2': 'T2',
    'panel.cost': 'What does it cost?',
    'cost.direct': 'Direct cost',
    'cost.direct.d':
      'saving and restoring registers, running the scheduler, switching the page-table base: about {us} µs here — microseconds, not milliseconds.',
    'cost.direct.dThread':
      'saving and restoring registers and running the scheduler (threads of one process share the page table, so its base is not switched): about {us} µs here — microseconds, not milliseconds.',
    'cost.indirect': 'Indirect cost',
    'cost.indirect.d':
      'after the switch the caches and TLB hold the old process’s data, so the new one takes many misses; this can cost several to tens of microseconds more.',
    'cost.thread':
      'Between threads of one process the address space is shared, so the TLB stays valid and the cost is lower.',
    'cost.total': 'Total context-switch time per scenario (direct part)',
  },
  'zh-TW': {
    'init.timer':
      'P1 正在使用者模式下執行；P2 是就緒，它的暫存器存在自己的行程控制區塊（PCB）中。因為 P1 的時間配額快用完了，作業系統即將切換。',
    'init.io': 'P1 正在執行；P2 是就緒。P1 即將要求一次磁碟讀取，而它得等待，所以不該讓 CPU 閒著。',
    'init.thread':
      '同一個行程的兩個執行緒：T1 在執行，T2 是就緒。它們共用一個位址空間（相同的 page table 基底），但各有自己的暫存器與 stack，存在各自的 TCB（thread control block，執行緒控制區塊）中。',
    'step.interrupt':
      '計時器中斷發生。硬體把程式計數器與旗標存到 kernel stack，並切換到核心模式（這是模式切換，還不是 context switch）。',
    'step.syscall': 'P1 執行 `read` 系統呼叫。CPU 進入核心模式（模式切換）。',
    'step.block':
      '核心發現資料還不在記憶體中：P1 無法繼續，所以它的狀態變成 waiting，需要一次 context switch 來讓 CPU 保持忙碌。',
    'step.saveRegs':
      '儲存舊的內容：核心把 CPU 的暫存器（pc、sp、一般暫存器……）存進 {from} 的 {block}，讓 {from} 之後能從停下來的地方繼續。',
    'step.choose': '挑選下一個：排程器從就緒佇列挑出下一個{kind}：{to}。挑選也要花時間。',
    'step.switchMm':
      '載入新的內容：首先核心把 P2 的 page table 基底（{cr3}）載入 MMU 暫存器。P2 現在看到的是自己的位址空間；P1 的 TLB 項目已經沒有用（被清掉，或以位址空間 ID 標記）。',
    'step.sameMm':
      '切換位址空間這一步被省略：兩個執行緒使用同一個位址空間，所以 page table 基底與 TLB 都維持原樣。這是執行緒切換比較便宜的主要原因。',
    'step.loadRegs':
      '載入新的內容：核心把 {to} 存在 {block} 中的暫存器載入 CPU，並把 {to} 標為 running。',
    'step.resume':
      '核心在 {to} 儲存的程式計數器處回到使用者模式（`iret`／`sysret`）。{to} 繼續執行，就像從未被停下來。',
    'step.done':
      '這次切換花了約 {us} µs 的純 overhead，期間沒有任何使用者程式在執行。之後 P2 還會遇到快取與 TLB 的未命中，直到它的工作集重新變熱，這通常比切換本身的成本更大。',
    'step.doneThread': '執行緒切換比較便宜：不需要切換位址空間，共用資料的快取與 TLB 也維持溫熱。',
    'scenario.label': '情境',
    'scenario.timer': '計時器搶占',
    'scenario.io': '阻塞的 read',
    'scenario.thread': '執行緒之間的切換',
    'phase.title': '階段',
    'move.save': '儲存：CPU 暫存器 → {pcb}',
    'move.load': '載入：{pcb} → CPU 暫存器',
    'phase.trap': '進入核心',
    'phase.save': '儲存舊的內容',
    'phase.choose': '挑選下一個',
    'phase.load': '載入新的內容',
    'phase.resume': '回到使用者模式',
    'cpu.title': 'CPU',
    'cpu.mode.user': '使用者模式',
    'cpu.mode.kernel': '核心模式',
    'cpu.on': '執行中：{who}',
    'cpu.none': '執行中：沒有人（切換中）',
    'cpu.userCtx':
      '核心在該任務的 kernel stack 上執行；這裡是要保存或恢復的使用者模式暫存器值，不是 CPU 正在執行的程式碼。',
    'reg.pc': 'pc（程式計數器）',
    'reg.sp': 'sp（stack pointer）',
    'reg.rax': 'rax（一般暫存器）',
    'reg.cr3': 'Page table 基底（隨位址空間保存）',
    'pcb.title': '{who} 的 PCB',
    'tcb.title': '{who} 的 TCB',
    'pcb.state': '狀態',
    'pcb.saved': '儲存的暫存器',
    'pcb.none': '—（目前在 CPU 裡）',
    'pstate.running': '執行',
    'pstate.ready': '就緒',
    'pstate.waiting': '等待',
    'stat.overhead': '切換 overhead',
    'stat.tlb': 'TLB',
    'tlb.kept': '保持溫熱',
    'tlb.flushed': '已清除／新的空間',
    'word.process': '行程',
    'word.thread': '執行緒',
    'proc.p1': 'P1',
    'proc.p2': 'P2',
    'proc.t1': 'T1',
    'proc.t2': 'T2',
    'panel.cost': '成本是多少？',
    'cost.direct': '直接成本',
    'cost.direct.d':
      '儲存與恢復暫存器、執行排程器、切換 page table 基底：這裡約 {us} µs，是微秒，不是毫秒。',
    'cost.direct.dThread':
      '儲存與恢復暫存器、執行排程器（同一個行程的執行緒共用 page table，所以不切換它的基底）：這裡約 {us} µs，是微秒，不是毫秒。',
    'cost.indirect': '間接成本',
    'cost.indirect.d':
      '切換之後，快取與 TLB 裡還是舊行程的資料，所以新行程會遇到很多未命中；這可能再多花幾到幾十微秒。',
    'cost.thread': '同一個行程的執行緒之間共用位址空間，所以 TLB 仍然有效，成本較低。',
    'cost.total': '各情境的 context switch 時間（直接成本部分）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
