import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.init':
      'main() is about to call greet() with a command-line string of {len} bytes. greet() keeps it in a local buffer of only {size} bytes and has no idea how long the input will be.',
    'step.call':
      'The `call` instruction pushes the return address {ret} (the instruction after the call in main); greet’s prologue then pushes the saved frame pointer {rbp} and reserves {size} bytes for buf below them. The stack grows toward lower addresses, so buf sits at the lowest addresses of the frame.',
    'step.copyBufOne':
      'strcpy writes one more byte, the terminating zero, at offset {from}. It never asks how big buf is: it stops only after copying that zero byte.',
    'step.copyBuf':
      'strcpy writes {n} bytes (offsets {from}–{to}) into buf, moving toward higher addresses. It never asks how big buf is: it copies until it meets a zero byte.',
    'step.copyBuf.one':
      'strcpy writes 1 byte (offsets {from}–{to}) into buf, moving toward higher addresses. It never asks how big buf is: it copies until it meets a zero byte.',
    'step.copyRbp':
      'The copy has left buf and is now writing {n} bytes over the saved frame pointer. The program never put this here on purpose — it is the caller’s bookkeeping, now overwritten by input.',
    'step.copyRbp.one':
      'The copy has left buf and is now writing 1 byte over the saved frame pointer. The program never put this here on purpose — it is the caller’s bookkeeping, now overwritten by input.',
    'step.copyRet':
      'The next {n} bytes land on the saved return address. Whoever controls these bytes controls where greet() returns.',
    'step.copyRet.one':
      'The next byte lands on the saved return address. Whoever controls these bytes controls where greet() returns.',
    'step.copyCaller':
      'strcpy is still going: the last byte it writes, the terminating zero, lands in the caller’s frame above the return address.',
    'step.copyFit':
      'strcpy meets the terminating zero after {total} bytes, which fits in the {size}-byte buffer. Nothing outside buf was touched.',
    'step.copyOver':
      'strcpy meets the terminating zero after {total} bytes — {over} more than buf can hold. Those {over} bytes beyond the buffer’s end were overwritten.',
    'step.leave':
      'greet() finishes. The function epilogue restores the frame pointer from the stack: {rbp}, the value main left there.',
    'step.leaveBad':
      'greet() finishes. The epilogue restores the frame pointer from the stack — now {rbp}, a value taken from the input. The caller’s frame is already damaged.',
    'step.leaveBadRbp':
      'greet() finishes. The epilogue restores the frame pointer from the stack — now {rbp}, a value taken from the input. main’s saved frame pointer is lost; the caller’s own data above the return address is untouched.',
    'step.ret':
      'The `ret` instruction pops the return address {target} and jumps there: back into main.',
    'step.retBad':
      'The `ret` instruction pops the return address — now {target}, taken from the input — and jumps there. The CPU does not know the address was tampered with.',
    'step.resultOk': 'The program continues normally. Short input, no overflow.',
    'step.resultHijack':
      'Control flow is hijacked: execution lands in unlock(), a function that was never called by the program’s logic. No code was injected — an existing function was reused by choosing the right bytes.',
    'step.resultCrash':
      'The address {target} is not a valid code address. On x86-64 a value like this is not even in canonical form, so `ret` raises a general-protection fault (a canonical but unmapped address would raise a page fault); either way the kernel kills the process with SIGSEGV. The attacker only managed a crash (a denial of service) this time.',
    'scenario.label': 'Input',
    'scenario.normal': 'Short input',
    'scenario.crash': 'Too long: crash',
    'scenario.hijack': 'Crafted input: hijack',
    'phase.title': 'Stages',
    'phase.setup': 'Call and frame setup',
    'phase.copy': 'strcpy copies the input',
    'phase.return': 'Function returns',
    'phase.result': 'Result',
    'stack.label':
      'The stack frame of greet(), higher addresses at the top. The copy moves upward through buf, the saved frame pointer, the return address and into the caller’s data.',
    'stack.buf0': 'buf[0..7] (first half of the 16-byte buffer)',
    'stack.buf1': 'buf[8..15] (second half)',
    'stack.rbp': 'saved frame pointer',
    'stack.ret': 'return address',
    'stack.caller': 'caller’s data',
    'stack.corrupt': 'overwritten',
    'stack.value': 'value {value}',
    'stack.higher': 'higher addresses ↑',
    'input.label': 'Input bytes ({n})',
    'input.normal': 'text “Hi, Ada!”',
    'input.crash': '32 × “A” (0x41)',
    'input.hijack': '24 × “A”, then the address of unlock() (3 low bytes)',
    'cpu.label': 'CPU is executing',
    'pc.main': 'main()',
    'pc.greet': 'greet()',
    'pc.unlock': 'unlock()',
    'pc.hijacked': '— hijacked',
    'pc.fault': 'nowhere: segmentation fault',
  },
  'zh-TW': {
    'step.init':
      'main() 即將以長度 {len} 位元組的命令列字串呼叫 greet()。greet() 把它放在只有 {size} 位元組的區域緩衝區，卻不知道輸入會有多長。',
    'step.call':
      '`call` 指令推入返回位址 {ret}（main 中呼叫指令的下一行）；greet 的序言再推入儲存的 frame pointer {rbp}，並在它們下方為 buf 保留 {size} 位元組。stack 往低位址成長，所以 buf 位於這個 stack frame 最低的位址。',
    'step.copyBufOne':
      'strcpy 再寫入一個位元組，也就是結尾的零位元組，位在位移 {from}。它從不問 buf 有多大：複製完那個零位元組才停下來。',
    'step.copyBuf':
      'strcpy 把 {n} 位元組（位移 {from}–{to}）寫進 buf，往高位址前進。它從不問 buf 有多大：只管一路複製，直到遇上零位元組。',
    'step.copyRbp':
      '複製已經離開 buf，現在正在把 {n} 位元組寫在儲存的 frame pointer 上。程式並不是故意把它放在這裡——那是呼叫者的簿記資料，現在被輸入蓋掉了。',
    'step.copyRet':
      '接下來的 {n} 位元組落在儲存的返回位址上。誰控制了這些位元組，就控制了 greet() 返回的地方。',
    'step.copyCaller':
      'strcpy 還沒停：它寫下的最後一個位元組，也就是結尾的零，落進返回位址之上的呼叫者的 stack frame。',
    'step.copyFit':
      'strcpy 在 {total} 位元組後遇到結尾的零位元組，能放進 {size} 位元組的緩衝區。buf 之外的東西都沒被碰到。',
    'step.copyOver':
      'strcpy 在 {total} 位元組後遇到結尾的零位元組——比 buf 能容納的多了 {over} 位元組。緩衝區尾端之外的這 {over} 個位元組都被覆寫了。',
    'step.leave':
      'greet() 結束。函式收尾碼從 stack 還原 frame pointer：{rbp}，也就是 main 留在那裡的值。',
    'step.leaveBad':
      'greet() 結束。函式收尾碼從 stack 還原 frame pointer——現在是 {rbp}，一個取自輸入的值。呼叫者的 stack frame 已經被破壞了。',
    'step.leaveBadRbp':
      'greet() 結束。函式收尾碼從 stack 還原 frame pointer——現在是 {rbp}，一個取自輸入的值。main 存下的 frame pointer 遺失了；返回位址上方屬於呼叫者自己的資料則沒有被動到。',
    'step.ret': '`ret` 指令彈出返回位址 {target} 並跳過去：回到 main。',
    'step.retBad':
      '`ret` 指令彈出返回位址——現在是 {target}，取自輸入——並跳過去。CPU 並不知道這個位址被動過手腳。',
    'step.resultOk': '程式正常繼續執行。輸入很短，沒有溢位。',
    'step.resultHijack':
      '控制流程被劫持：執行落在 unlock()，一個依程式邏輯根本不會被呼叫的函式。沒有注入任何程式碼——只是選對位元組，重用了已存在的函式。',
    'step.resultCrash':
      '位址 {target} 不是有效的程式碼位址。在 x86-64 上這樣的值連正規形式（canonical form）都不是，所以 `ret` 引發一般保護錯誤（general-protection fault）；若是正規但未映射的位址則會引發 page fault（分頁錯誤）。無論哪種，核心都會以 SIGSEGV 殺掉行程。這次攻擊者只做到當機（阻斷服務）。',
    'scenario.label': '輸入',
    'scenario.normal': '短輸入',
    'scenario.crash': '太長：當機',
    'scenario.hijack': '精心構造的輸入：劫持',
    'phase.title': '階段',
    'phase.setup': '呼叫與建立 stack frame',
    'phase.copy': 'strcpy 複製輸入',
    'phase.return': '函式返回',
    'phase.result': '結果',
    'stack.label':
      'greet() 的 stack frame，高位址在上方。複製動作往上穿過 buf、儲存的 frame pointer、返回位址，並進入呼叫者的資料。',
    'stack.buf0': 'buf[0..7]（16 位元組緩衝區的前半）',
    'stack.buf1': 'buf[8..15]（後半）',
    'stack.rbp': '儲存的 frame pointer',
    'stack.ret': '返回位址',
    'stack.caller': '呼叫者的資料',
    'stack.corrupt': '已被覆寫',
    'stack.value': '值 {value}',
    'stack.higher': '高位址 ↑',
    'input.label': '輸入位元組（{n}）',
    'input.normal': '文字「Hi, Ada!」',
    'input.crash': '32 個「A」（0x41）',
    'input.hijack': '24 個「A」，再接 unlock() 的位址（低 3 位元組）',
    'cpu.label': 'CPU 正在執行',
    'pc.main': 'main()',
    'pc.greet': 'greet()',
    'pc.unlock': 'unlock()',
    'pc.hijacked': '——被劫持',
    'pc.fault': '哪裡都不是：segmentation fault',
  },
});

export type StringKey = keyof (typeof strings)['en'];
