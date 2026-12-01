import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'A guest operating system believes it runs in kernel mode, but the hypervisor runs it in the CPU’s user mode. Its ordinary instructions execute directly at full speed. The hypervisor keeps a virtual copy of the guest’s CPU state (here, the interrupt flag): the guest thinks interrupts are on (virtual IF = 1), and so are the real ones.',
    'step.direct':
      'An ordinary instruction (it touches only the guest’s own registers and memory) runs directly on the real CPU. No hypervisor involved, no slowdown.',
    'step.trap':
      '`cli` is a privileged instruction. Executed in user mode it raises an exception, and the CPU transfers control to the hypervisor in kernel mode: the trap. The guest kernel has no idea this happened.',
    'step.emulate':
      'The hypervisor decodes the instruction and emulates its effect on the *virtual* CPU: the guest’s virtual IF becomes 0. The real interrupt flag is left alone — the hypervisor itself still needs interrupts, for example to preempt this guest.',
    'step.resume':
      'The hypervisor advances the guest’s instruction pointer past `cli` and returns to user mode. From the guest’s point of view `cli` simply worked.',
    'step.pushfLeak':
      'After `mov`, `add` and `mov` run directly, `pushf` copies the flags register to the stack. It is *sensitive* — its result depends on privileged state — yet x86 does not make it *privileged*, so it does not trap. It reads the real flags: IF = 1. The guest believes interrupts are enabled although it has just disabled them.',
    'step.resultTrap':
      'Trap-and-emulate worked: every privileged instruction was caught and emulated, the rest ran at native speed. This requires that every sensitive instruction is privileged (the Popek–Goldberg condition).',
    'step.resultBroken':
      'The guest now makes decisions from wrong information, e.g. it may restore flags that re-enable interrupts in the middle of a critical section. x86 has such sensitive-but-unprivileged instructions (such as `pushf`/`popf`), so before VT-x/AMD-V pure trap-and-emulate was not enough there.',
    'step.initBt':
      'Binary translation solves this in software. The hypervisor does not let the guest kernel’s code run as it is: it inspects it first. (Guest user programs can keep running directly.)',
    'step.scan':
      'The hypervisor scans the next basic block of guest-kernel code (here: `cli` … `pushf`) and finds two instructions to rewrite: `cli` and `pushf`.',
    'step.rewrite':
      'It rewrites the block: each sensitive instruction becomes ordinary code that works on the virtual CPU state (`cli` → store 0 in vcpu.IF, `pushf` → load the virtual flags). The translated block is stored in a translation cache.',
    'step.runTranslated':
      'The translated block runs directly in user mode. `cli` is now just a memory store into the hypervisor’s vCPU (virtual CPU) structure — no trap, no mode switch. The virtual IF is 0. (A simplification: VMware’s translator actually runs translated guest-kernel code in ring 1, not in user mode.)',
    'step.pushfTranslated':
      '`pushf` was rewritten to read the virtual flags, so the guest sees IF = 0, the correct value. The problem from the previous scenario is gone.',
    'step.cacheHit':
      'The next time this block executes, the translation is found in the cache: no scanning, no rewriting — just fast, already-safe code. This is what keeps binary translation competitive.',
    'step.resultBt':
      'Binary translation made an unmodifiable operating system run correctly on a CPU that is not classically virtualizable. VMware used it from 1999 until hardware support (VT-x, AMD-V) made it unnecessary for most work.',
    'scenario.label': 'Scenario',
    'scenario.trap': 'Trap and emulate',
    'scenario.sensitive': 'Sensitive, not privileged: it breaks',
    'scenario.translate': 'Binary translation',
    'phase.title': 'Stages',
    'phase.run': 'Guest instruction runs',
    'phase.trap': 'Trap into the hypervisor',
    'phase.emulate': 'Emulate on virtual state',
    'phase.resume': 'Resume the guest',
    'phase.translate': 'Scan and translate',
    'phase.result': 'Result',
    'cpu.label': 'Real CPU',
    'cpu.mode': 'mode',
    'cpu.user': 'user mode',
    'cpu.kernel': 'kernel mode',
    'cpu.deprivNote':
      'The guest kernel runs deprivileged; shown as user mode for simplicity (VMware’s binary translation used ring 1).',
    'cpu.runner': 'running',
    'runner.guest': 'guest kernel (deprivileged)',
    'runner.vmm': 'hypervisor',
    'runner.translator': 'hypervisor (translator)',
    'flags.label': 'Interrupt flag',
    'flags.virtual': 'guest’s view (virtual IF)',
    'flags.real': 'real CPU (real IF)',
    'flags.seen': 'value the guest read with pushf: {v}',
    'code.label': 'Guest kernel code',
    'code.privileged': 'privileged: traps',
    'code.sensitive': 'sensitive, not privileged',
    'code.cache': 'Translation cache: {n} blocks',
    'code.cache.one': 'Translation cache: 1 block',
    'verdict.ok': 'Guest sees the correct state',
    'verdict.broken': 'Guest sees wrong state',
  },
  'zh-TW': {
    'step.init':
      '客體作業系統以為自己在核心模式中執行，但 hypervisor 其實讓它在 CPU 的使用者模式中執行。它的一般指令直接以全速執行。hypervisor 保存一份客體 CPU 狀態的虛擬副本（這裡是中斷旗標）：客體認為中斷是開啟的（虛擬 IF = 1），真實的中斷也是開啟的。',
    'step.direct':
      '一般指令（只碰客體自己的暫存器與記憶體）直接在真實的 CPU 上執行。沒有 hypervisor 介入，也不會變慢。',
    'step.trap':
      '`cli` 是特權指令。在使用者模式中執行它會引發例外，CPU 把控制權交給核心模式中的 hypervisor：這就是 trap。客體核心完全不知道發生了這件事。',
    'step.emulate':
      'hypervisor 解碼這條指令，並在*虛擬* CPU 上模擬它的效果：客體的虛擬 IF 變成 0。真實的中斷旗標則不動——hypervisor 自己仍需要中斷，例如用來搶占這個客體。',
    'step.resume':
      'hypervisor 把客體的指令指標推進到 `cli` 之後，並回到使用者模式。從客體的角度看，`cli` 就是成功了。',
    'step.pushfLeak':
      '`mov`、`add` 與 `mov` 照常直接執行之後，`pushf` 把旗標暫存器複製到 stack。它是*敏感*指令——結果取決於特權狀態——但 x86 並未把它設為*特權*指令，所以不會陷入。它讀到的是真實的旗標：IF = 1。客體以為中斷是開啟的，儘管它剛剛才把它關掉。',
    'step.resultTrap':
      'trap-and-emulate 成功了：每個特權指令都被攔截並模擬，其餘的以原生速度執行。這要求每一個敏感指令都是特權指令（Popek–Goldberg 條件）。',
    'step.resultBroken':
      '客體現在依據錯誤的資訊做決定，例如它可能還原旗標，在臨界區中途又把中斷開啟。x86 有這種敏感卻非特權的指令（例如 `pushf`／`popf`），所以在 VT-x／AMD-V 之前，單純的 trap-and-emulate 在那裡行不通。',
    'step.initBt':
      '二進位翻譯在軟體中解決這個問題。hypervisor 不讓客體核心的程式碼原封不動地執行：它會先檢查。（客體的使用者程式可以繼續直接執行。）',
    'step.scan':
      'hypervisor 掃描客體核心程式碼的下一個基本區塊（這裡是 `cli` … `pushf`），找到兩條要改寫的指令：`cli` 與 `pushf`。',
    'step.rewrite':
      '它改寫這個區塊：每條敏感指令都變成作用在虛擬 CPU 狀態上的一般程式碼（`cli` → 把 0 存進 vcpu.IF，`pushf` → 讀取虛擬旗標）。翻譯後的區塊被存進轉譯快取。',
    'step.runTranslated':
      '翻譯後的區塊直接在使用者模式中執行。`cli` 現在只是對 hypervisor 的 vCPU（虛擬 CPU）結構做一次記憶體寫入——沒有 trap，也沒有模式切換。虛擬 IF 為 0。（簡化：VMware 的翻譯器實際上讓翻譯後的客體核心程式碼在 ring 1 執行，而不是使用者模式。）',
    'step.pushfTranslated':
      '`pushf` 已被改寫成讀取虛擬旗標，所以客體看到 IF = 0，是正確的值。前一個情境的問題消失了。',
    'step.cacheHit':
      '下次再執行這個區塊時，直接在快取中找到翻譯：不必掃描、不必改寫——只是快速而且已經安全的程式碼。這讓二進位翻譯保有競爭力。',
    'step.resultBt':
      '二進位翻譯讓一個不能修改的作業系統，在一顆並非傳統上可虛擬化的 CPU 上正確執行。VMware 從 1999 年起使用它，直到硬體支援（VT-x、AMD-V）讓大多數工作不再需要它。',
    'scenario.label': '情境',
    'scenario.trap': 'Trap-and-emulate',
    'scenario.sensitive': '敏感但非特權：行不通',
    'scenario.translate': '二進位翻譯',
    'phase.title': '階段',
    'phase.run': '客體指令執行',
    'phase.trap': '陷入 hypervisor',
    'phase.emulate': '在虛擬狀態上模擬',
    'phase.resume': '繼續執行客體',
    'phase.translate': '掃描並翻譯',
    'phase.result': '結果',
    'cpu.label': '真實的 CPU',
    'cpu.mode': '模式',
    'cpu.user': '使用者模式',
    'cpu.kernel': '核心模式',
    'cpu.deprivNote':
      '客體核心以降低的特權執行；此處簡化為使用者模式（VMware 的二進位翻譯實際用 ring 1）。',
    'cpu.runner': '執行中',
    'runner.guest': '客體核心（已降低特權）',
    'runner.vmm': 'hypervisor',
    'runner.translator': 'hypervisor（翻譯器）',
    'flags.label': '中斷旗標',
    'flags.virtual': '客體的視角（虛擬 IF）',
    'flags.real': '真實 CPU（真實 IF）',
    'flags.seen': '客體用 pushf 讀到的值：{v}',
    'code.label': '客體核心程式碼',
    'code.privileged': '特權指令：會陷入',
    'code.sensitive': '敏感但非特權',
    'code.cache': '轉譯快取：{n} 個區塊',
    'verdict.ok': '客體看到正確的狀態',
    'verdict.broken': '客體看到錯誤的狀態',
  },
});

export type StringKey = keyof (typeof strings)['en'];
