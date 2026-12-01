import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.file':
      'A program is a file on disk: machine code plus initial data. Nothing is running. When you start it, the OS creates a process — a running instance with its own address space (the diagram will fill in).',
    'step.load':
      'The loader maps the program into memory: the code into text (with read-only constants next to it), initialized globals (`g_init = 42`, the pointer `msg`) into data, and uninitialized or zero globals into bss, which the OS simply fills with zeros — the file only records its size.',
    'step.start':
      'Execution begins at `main()`. The CPU’s stack pointer points into the stack, where main’s stack frame (its local variables and bookkeeping) is created. The values are not set yet.',
    'step.local':
      '`local = 5` stores into main’s frame on the stack. Local variables live exactly as long as their function’s call.',
    'step.malloc':
      '`malloc(16)` asks the heap allocator for memory. The heap has a block now (it may grow by asking the kernel to move the program break). The pointer `p` — a local variable — lives on the stack and holds the heap address.',
    'step.call':
      'The call `square(local)` pushes a new stack frame holding the argument and the return address, then jumps to the code of square in text. The stack grows toward lower addresses.',
    'step.ret':
      'square returns 25 (in a register). Its frame is popped, and the stack shrinks back to main’s frame. The old frame’s memory is simply reused by the next call.',
    'step.store':
      '`p[0] = r` writes 25 through the pointer into the heap block. The block lives until someone frees it, regardless of which function created it.',
    'step.free':
      '`free(p)` returns the block to the allocator. The pointer `p` still holds the old address (a dangling pointer): using it now would be a bug. The heap memory usually stays with the process for reuse.',
    'step.leak':
      'The program forgets `free(p)`. The block stays allocated, but the only pointer to it is p, which is about to disappear with main’s frame: a memory leak. In a long-running program this would grow without bound.',
    'step.return':
      '`main` returns. Its stack frame is popped; the C runtime then calls exit and the OS tears the process down, releasing all its memory.',
    'step.end':
      'The process is gone. The program file on disk is unchanged and can be started again — or several times at once, giving several processes from one program.',
    'step.endLeak':
      'The process ends and the OS reclaims every page of its address space — the leaked block included. Leaks matter in long-running programs; at exit the kernel cleans up.',
    'scenario.label': 'Program version',
    'scenario.normal': 'Frees its memory',
    'scenario.leak': 'Forgets free()',
    'region.stack': 'Stack',
    'region.heap': 'Heap',
    'region.bss': 'bss (zero-initialized data)',
    'region.data': 'data (initialized data)',
    'region.text': 'text (code, constants)',
    'region.stack.note': 'grows down · function frames',
    'region.heap.note': 'grows up · malloc/free',
    'region.bss.note': 'zero-filled at start',
    'region.data.note': 'initial values from the file',
    'region.text.note': 'read-only · code executable',
    'region.empty': '—',
    'region.kernel': 'Kernel',
    'region.kernel.note': 'mapped into every process · user code cannot touch it',
    'addr.high': 'high addresses',
    'addr.low': 'low addresses',
    'heap.live': 'allocated',
    'heap.freed': 'freed',
    'heap.size': '{n} bytes',
    'heap.size.one': '1 byte',
    'frame.title': 'frame of {fn}()',
    'frame.retAddr': 'return address',
    'frame.retValue': 'back into main()',
    'text.literal': '(read-only literal)',
    'phase.title': 'Stages',
    'phase.program': 'Program on disk',
    'phase.load': 'Loaded',
    'phase.run': 'Running',
    'phase.exit': 'Exited',
    'panel.compare': 'Program vs. process',
    'cmp.aspect': 'Aspect',
    'cmp.program': 'Program',
    'cmp.process': 'Process',
    'cmp.what': 'What it is',
    'cmp.what.p': 'a passive file: instructions and initial data',
    'cmp.what.r': 'an active entity: a program in execution',
    'cmp.where': 'Where it lives',
    'cmp.where.p': 'on disk',
    'cmp.where.r': 'in memory, with CPU state (program counter, registers) and open files',
    'cmp.count': 'How many',
    'cmp.count.p': 'one file',
    'cmp.count.r': 'many processes can run the same program, each with its own data',
    'cmp.life': 'Lifetime',
    'cmp.life.p': 'until deleted',
    'cmp.life.r': 'from creation to termination',
  },
  'zh-TW': {
    'step.file':
      '程式是磁碟上的一個檔案：機器碼加上初始資料。沒有任何東西在執行。當你啟動它，作業系統就建立一個行程，也就是一個有自己位址空間的執行中個體（圖會逐漸填滿）。',
    'step.load':
      '載入器把程式映射進記憶體：程式碼進入 text（唯讀常數放在它旁邊）、有初始值的全域變數（`g_init = 42`、指標 `msg`）進入 data、沒有初始值或為零的全域變數進入 bss，作業系統直接把它填成零，檔案中只記錄它的大小。',
    'step.start':
      '執行從 `main()` 開始。CPU 的 stack pointer 指向 stack，main 的 stack frame（它的區域變數與帳務資訊）就建立在那裡。值還沒有設定。',
    'step.local':
      '`local = 5` 把值存進 stack 上 main 的框。區域變數的壽命，正好就是它所屬函式這次呼叫的期間。',
    'step.malloc':
      '`malloc(16)` 向 heap 配置器要記憶體。heap 現在有一個區塊了（需要時可以請核心移動程式的 break 來擴大）。指標 `p` 是區域變數，放在 stack 上，內容是 heap 的位址。',
    'step.call':
      '呼叫 `square(local)` 推入一個新的 stack frame，裡面有參數與返回位址，然後跳到 text 中 square 的程式碼。stack 往較低的位址成長。',
    'step.ret':
      'square 回傳 25（在暫存器中）。它的框被彈出，stack 縮回 main 的框。舊框的記憶體會直接被下一次呼叫重用。',
    'step.store':
      '`p[0] = r` 透過指標把 25 寫進 heap 的區塊。區塊會一直存在，直到有人釋放它，與是哪個函式建立的無關。',
    'step.free':
      '`free(p)` 把區塊還給配置器。指標 `p` 仍然存著舊位址（懸空指標）：現在使用它就是錯誤。heap 記憶體通常仍留在行程內供重複使用。',
    'step.leak':
      '程式忘了 `free(p)`。區塊仍然是已配置的，但指向它的唯一指標是 p，而它即將隨 main 的框消失：這就是記憶體洩漏。在長時間執行的程式中，它會無限制地增加。',
    'step.return':
      '`main` 返回。它的 stack frame 被彈出；C 執行環境接著呼叫 exit，作業系統把行程拆除，釋放它所有的記憶體。',
    'step.end':
      '行程消失了。磁碟上的程式檔案沒有改變，可以再啟動，甚至同時啟動好幾次，由一個程式產生好幾個行程。',
    'step.endLeak':
      '行程結束，作業系統回收它位址空間的每一個 page，包括洩漏的那個區塊。洩漏對長時間執行的程式才有影響；結束時核心會清乾淨。',
    'scenario.label': '程式版本',
    'scenario.normal': '有釋放記憶體',
    'scenario.leak': '忘了 free()',
    'region.stack': 'Stack（堆疊）',
    'region.heap': 'Heap（堆積）',
    'region.bss': 'bss（零初始化資料）',
    'region.data': 'data（有初始值的資料）',
    'region.text': 'text（程式碼、常數）',
    'region.stack.note': '往下成長 · 函式框',
    'region.heap.note': '往上成長 · malloc/free',
    'region.bss.note': '一開始填零',
    'region.data.note': '初始值來自檔案',
    'region.text.note': '唯讀 · 程式碼可執行',
    'region.kernel': '核心',
    'region.kernel.note': '映射在每個行程中 · 使用者程式碼碰不到',
    'region.empty': '—',
    'addr.high': '高位址',
    'addr.low': '低位址',
    'heap.live': '已配置',
    'heap.freed': '已釋放',
    'heap.size': '{n} 位元組',
    'frame.title': '{fn}() 的框',
    'frame.retAddr': '返回位址',
    'frame.retValue': '回到 main()',
    'text.literal': '（唯讀字串常值）',
    'phase.title': '階段',
    'phase.program': '磁碟上的程式',
    'phase.load': '已載入',
    'phase.run': '執行中',
    'phase.exit': '已結束',
    'panel.compare': '程式與行程',
    'cmp.aspect': '項目',
    'cmp.program': '程式',
    'cmp.process': '行程',
    'cmp.what': '是什麼',
    'cmp.what.p': '被動的檔案：指令與初始資料',
    'cmp.what.r': '主動的個體：執行中的程式',
    'cmp.where': '放在哪裡',
    'cmp.where.p': '磁碟上',
    'cmp.where.r': '記憶體中，並帶有 CPU 狀態（程式計數器、暫存器）與開啟的檔案',
    'cmp.count': '有幾個',
    'cmp.count.p': '一個檔案',
    'cmp.count.r': '許多行程可以執行同一個程式，各自有自己的資料',
    'cmp.life': '生命週期',
    'cmp.life.p': '直到被刪除',
    'cmp.life.r': '從建立到終止',
  },
});

export type StringKey = keyof (typeof strings)['en'];
