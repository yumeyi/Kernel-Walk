import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'The hypervisor turned on virtualization support (VMXON on Intel), then filled in a VMCS (virtual-machine control structure): the guest’s register state, the host’s state to return to, and controls that say which events must cause an exit. It runs in VMX root mode.',
    'step.enter':
      'VM entry (VMLAUNCH, later VMRESUME): the CPU loads the guest state from the VMCS and switches to non-root mode. The guest kernel now runs in what it believes is full kernel mode — it can even execute privileged instructions — without being deprivileged.',
    'step.direct':
      'Guest instructions run natively. Most do not interact with anything the hypervisor must control, so no exit happens.',
    'step.exitCpuid':
      '`cpuid` always causes a VM exit. The CPU saves the guest state into the VMCS, loads the host state and records the exit reason (CPUID). Control is in the hypervisor, in root mode — done by hardware, with no exception handler to decode first.',
    'step.handleCpuid':
      'The hypervisor reads the exit reason, emulates `cpuid` (for example it reports a virtual CPU model, hiding or exposing features as policy demands), and advances the guest RIP stored in the VMCS past the instruction.',
    'step.resume':
      '`vmresume`: VM entry again. The CPU reloads the guest state from the VMCS and returns to non-root mode.',
    'step.continue':
      'The guest continues after `cpuid` with the values the hypervisor chose. It cannot tell that an exit and a re-entry happened — apart from the time it took.',
    'step.resultExit':
      'Hardware support replaced “trap and decode”: the hypervisor chooses which events exit, and the transition is done by the CPU. An exit still costs far more than an ordinary instruction, so hypervisors try to avoid exits.',
    'step.touch':
      'The guest writes to a virtual address. The guest’s own page table maps it to a guest-physical page — and a guest page fault, if any, is handled inside the guest without a VM exit. But the hypervisor has not yet backed this guest-physical page with real memory: the EPT has no entry for it. (This scenario skips the `cpuid` line; the first scenario shows its exit.)',
    'step.eptViolation':
      'The second-level translation fails: an EPT violation, which causes a VM exit with the reason recorded in the VMCS. This is the second-level analogue of a page fault, and it is how hypervisors allocate guest memory lazily.',
    'step.eptHandle':
      'The hypervisor allocates a host page frame, fills it as needed (zeroed, or copied from a template) and installs an EPT entry mapping the guest-physical page to it.',
    'step.retry':
      'After the VM entry the CPU re-executes the same instruction. This time both translations succeed: guest-virtual → guest-physical → host-physical.',
    'step.resultEpt':
      'The guest memory is demand-allocated, just like demand paging, but one level down. Without nested paging, a hypervisor had to maintain “shadow” page tables for every guest page table and intercept every guest change to them.',
    'step.walkInit':
      'A guest access misses the TLB. The hardware walks the guest page table, but every pointer in it (the root in CR3 and each table entry) is a *guest-physical* address that must itself be translated through the EPT, which is also four levels deep.',
    'step.walkLevel':
      'Guest level {level}: translate the table’s guest-physical address through the EPT ({ept} references), then read the guest page-table entry (1 reference). Running total: {total} memory references.',
    'step.walkFinal':
      'The last guest entry gives the guest-physical address of the data. It needs one more EPT walk ({ept} references). Total: {total} memory references — before the data is even touched.',
    'step.walkResult':
      'A native TLB miss on a four-level table costs {native} references; with nested paging it can cost {total}. The result is cached in the TLB (guest-virtual → host-physical), so it is paid only on a miss. Huge pages shorten both walks, and walk caches inside the CPU skip many references.',
    'scenario.label': 'Scenario',
    'scenario.exit': 'VM exit and entry (CPUID)',
    'scenario.ept': 'EPT violation',
    'scenario.walk': 'Two-dimensional page walk',
    'phase.title': 'Stages',
    'phase.enter': 'VM entry',
    'phase.run': 'Guest runs natively',
    'phase.exit': 'VM exit',
    'phase.handle': 'Hypervisor handles it',
    'phase.resume': 'Resume the guest',
    'phase.walk': 'Nested page walk',
    'phase.result': 'Result',
    'cpu.label': 'CPU',
    'cpu.mode': 'VMX mode',
    'cpu.root': 'root (hypervisor)',
    'cpu.nonroot': 'non-root (guest)',
    'cpu.state': 'guest state',
    'cpu.loaded': 'loaded in the CPU',
    'cpu.saved': 'saved in the VMCS',
    'vmcs.label': 'VMCS',
    'vmcs.exit': 'exit reason',
    'vmcs.none': '—',
    'vmcs.cpuid': 'CPUID',
    'vmcs.ept': 'EPT violation',
    'ept.label': 'EPT entry for the guest-physical page',
    'ept.absent': 'absent',
    'ept.present': 'present',
    'walk.label': 'Memory references so far',
    'walk.of': '{refs} of {total}',
    'walk.native': 'A native walk of {n} levels needs {n}.',
    'walk.native.one': 'A native walk of 1 level needs 1.',
    'code.label': 'Guest code',
  },
  'zh-TW': {
    'step.init':
      'hypervisor 已開啟虛擬化支援（Intel 上的 VMXON），並填好 VMCS（virtual-machine control structure）：客體的暫存器狀態、要返回的主機狀態，以及指定哪些事件必須造成 VM exit 的控制欄位。它在 VMX root 模式中執行。',
    'step.enter':
      'VM entry（VMLAUNCH，之後是 VMRESUME）：CPU 從 VMCS 載入客體狀態，並切換到 non-root 模式。客體核心現在在它以為是完整核心模式的環境中執行——它甚至可以執行特權指令——而不必被降低特權。',
    'step.direct':
      '客體指令以原生速度執行。大多數指令不會碰到 hypervisor 必須控制的東西，所以不會發生 exit。',
    'step.exitCpuid':
      '`cpuid` 一定會造成 VM exit。CPU 把客體狀態存進 VMCS、載入主機狀態，並記錄 exit 原因（CPUID）。控制權交到 root 模式的 hypervisor——這是硬體直接完成的，不必像傳統的 trap-and-emulate 那樣先由例外處理常式判斷是哪一條指令引發的。',
    'step.handleCpuid':
      'hypervisor 讀取 exit 原因、模擬 `cpuid`（例如回報虛擬的 CPU 型號，依政策隱藏或揭露功能），並把 VMCS 中儲存的客體 RIP 推進到這條指令之後。',
    'step.resume':
      '`vmresume`：再次 VM entry。CPU 從 VMCS 重新載入客體狀態，並回到 non-root 模式。',
    'step.continue':
      '客體在 `cpuid` 之後繼續，拿到的是 hypervisor 選定的值。它看不出發生過一次 exit 與重新進入——除了所花的時間。',
    'step.resultExit':
      '硬體支援取代了「陷入然後解碼」：由 hypervisor 選擇哪些事件要造成 VM exit，而轉換由 CPU 完成。一次 exit 仍比一般指令貴得多，所以 hypervisor 會設法避免 exit。',
    'step.touch':
      '客體寫入一個虛擬位址。客體自己的 page table 把它映射到一個 guest-physical page——如果有 guest page fault，也是在客體內部處理，不會造成 VM exit。但 hypervisor 還沒有替這個 guest-physical page 配置實體記憶體：EPT 裡沒有它的項目。（這個情境略過 `cpuid` 那一行；它造成的 VM exit 請見第一個情境。）',
    'step.eptViolation':
      '第二層的位址轉換失敗：發生 EPT violation，造成 VM exit，原因記錄在 VMCS 中。這是第二層的 page fault，hypervisor 就是這樣延遲配置客體記憶體的。',
    'step.eptHandle':
      'hypervisor 配置一個主機 frame，依需要填入內容（清零，或從範本複製），並安裝一個 EPT 項目，把該 guest-physical page 映射到它。',
    'step.retry':
      'VM entry 之後，CPU 重新執行同一條指令。這次兩層轉換都成功：客體虛擬 → 客體實體 → 主機實體。',
    'step.resultEpt':
      '客體記憶體是依需求配置的，就像 demand paging 一樣，只是往下一層。沒有 nested paging 時，hypervisor 得為每個 guest page table 維護「影子」page table，並攔截客體對它們的每一次修改。',
    'step.walkInit':
      '客體存取在 TLB 未命中。硬體走訪 guest page table，但其中每個指標（CR3 中的根與每個表項目）都是*客體實體*位址，本身還必須經過 EPT 轉換，而 EPT 也有四層。',
    'step.walkLevel':
      '客體第 {level} 層：先把該表的客體實體位址經 EPT 轉換（{ept} 次參照），再讀取 guest page-table entry（1 次參照）。累計：{total} 次記憶體參照。',
    'step.walkFinal':
      '最後一個客體項目給出資料的客體實體位址。還需要再走一次 EPT（{ept} 次參照）。總共：{total} 次記憶體參照——此時資料還沒被碰到。',
    'step.walkResult':
      '四層表的原生 TLB 未命中花 {native} 次參照；使用 nested paging 時最多可能花 {total} 次。結果會快取在 TLB（客體虛擬 → 主機實體），所以只在未命中時才付出代價。huge page 能縮短兩邊的走訪，CPU 內部的走訪快取也能跳過許多參照。',
    'scenario.label': '情境',
    'scenario.exit': 'VM exit 與 entry（CPUID）',
    'scenario.ept': 'EPT violation',
    'scenario.walk': '二維 page-table walk',
    'phase.title': '階段',
    'phase.enter': 'VM entry',
    'phase.run': '客體以原生速度執行',
    'phase.exit': 'VM exit',
    'phase.handle': 'hypervisor 處理',
    'phase.resume': '繼續執行客體',
    'phase.walk': '巢狀 page-table walk',
    'phase.result': '結果',
    'cpu.label': 'CPU',
    'cpu.mode': 'VMX 模式',
    'cpu.root': 'root（hypervisor）',
    'cpu.nonroot': 'non-root（客體）',
    'cpu.state': '客體狀態',
    'cpu.loaded': '載入在 CPU 中',
    'cpu.saved': '存放在 VMCS 中',
    'vmcs.label': 'VMCS',
    'vmcs.exit': 'exit 原因',
    'vmcs.none': '—',
    'vmcs.cpuid': 'CPUID',
    'vmcs.ept': 'EPT violation',
    'ept.label': '該 guest-physical page 的 EPT 項目',
    'ept.absent': '不存在',
    'ept.present': '存在',
    'walk.label': '目前為止的記憶體參照次數',
    'walk.of': '{refs} / {total}',
    'walk.native': '原生的 {n} 層走訪只需要 {n} 次。',
    'code.label': '客體程式碼',
  },
});

export type StringKey = keyof (typeof strings)['en'];
