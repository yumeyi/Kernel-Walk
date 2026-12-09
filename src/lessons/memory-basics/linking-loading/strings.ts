import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'static.start':
      'We have main.c, a program that calls printf. Static linking: everything the program needs ends up inside its own executable.',
    'static.compile':
      'The compiler translates main.c into main.o. The call to printf cannot be resolved yet: main.o only says “I need a symbol named printf”.',
    'static.linkNeeds':
      'The linker takes main.o and the static library libc.a (an archive of object files). It pulls out only the archive members that define the missing symbols, here the code of printf and the members it needs in turn.',
    'static.link':
      'The linker copies main.o and printf’s code together into one executable, prog1 (about {kb} KB, illustrative), and fixes all addresses. Nothing else is needed at run time.',
    'static.load':
      'The loader maps prog1 into a new process P1. The code of printf is part of P1’s own code segment. Binding is complete: no further work before main starts.',
    'static.run':
      'P1 runs and calls printf directly. Fast and self-contained: no library has to be installed on the target machine.',
    'static.second':
      'A second program, prog2, also calls printf. It was linked statically too, so it contains its own copy of printf’s code, and P2 maps it. There are now 2 copies of the same library code in memory and on disk.',
    'static.done':
      '{n} copies of printf in memory. A security fix in libc would require relinking every program. Static linking trades space and updatability for independence.',
    'dyn.start':
      'Same main.c, now with dynamic linking: library code stays in a shared library, libc.so, and is attached when the program starts.',
    'dyn.compile': 'The compiler produces main.o exactly as before: printf is an undefined symbol.',
    'dyn.linkNeeds':
      'The linker looks at libc.so only to check that printf exists. It does not copy any code; it records “needs libc.so” in the executable.',
    'dyn.link':
      'The executable prog1 is tiny (about {kb} KB, illustrative). Every call to printf goes through a small stub in the Procedure Linkage Table (PLT) that jumps through a slot in the Global Offset Table (GOT).',
    'dyn.load':
      'The kernel maps prog1 into process P1, and also the dynamic linker that the executable names. The GOT slot for printf initially points back to its own PLT stub, so the address is not known yet.',
    'dyn.ldso':
      'The dynamic linker (ld.so) runs first. It finds libc.so and maps it into P1. Its code pages are shared: the same physical frames serve every process that uses libc.so. Because the library is position-independent code, it needs no changes to its code pages, which is exactly why they can stay shared; code that needed load-time patching would end up as a private copy in each process. Then it processes relocations; with lazy binding the printf slot still points back to its stub.',
    'dyn.firstCall':
      'main calls printf. The call goes to the PLT stub, which jumps through the GOT slot. That slot still points back into the stub, which pushes an index and enters the resolver.',
    'dyn.resolve':
      'The resolver looks up “printf” in the loaded libraries, writes its real address into the GOT slot, and jumps there. This is lazy binding: the work is done on the first call only, and never for functions that are not called.',
    'dyn.secondCall':
      'The next call to printf goes through the PLT stub and straight through the GOT slot into libc. The only cost left is one extra indirect jump.',
    'dyn.second':
      'Another program, prog2, uses libc.so too. The dynamic linker maps the same physical pages of libc.so code into P2; only its own PLT, GOT and data are separate.',
    'dyn.done':
      '{n} copy of printf’s code in memory for any number of processes. Updating libc.so fixes every program the next time it starts, at the cost of startup work and a dependency on the installed version.',
    'dl.start':
      'Dynamic loading: process P1 is already running. It does not know about plugin.so; the program itself decides whether and when to load it.',
    'dl.open':
      'The program calls dlopen("./plugin.so"). The path contains a slash, so the dynamic linker opens that file directly (without one it would search the library path), maps it into P1 and relocates it, then runs its initializers.',
    'dl.mapped':
      'plugin.so is now part of P1’s address space. Routines that are never needed are never loaded, which saves memory and lets programs be extended without relinking.',
    'dl.sym': 'dlsym(handle, "run") looks the name up in plugin.so and returns its address.',
    'dl.call':
      'The program calls the function through the returned pointer, an ordinary indirect call.',
    'dl.close':
      'dlclose drops the reference count. Here it reaches zero, so plugin.so is unloaded and leaves P1’s address space.',
    'dl.done':
      'Dynamic loading gives plugins and optional features. The price: the program must handle “library or symbol not found” itself.',
    'scenario.label': 'Scenario',
    'scenario.static': 'Static linking',
    'scenario.dynamic': 'Dynamic linking',
    'scenario.dlopen': 'Dynamic loading (dlopen)',
    'phase.title': 'Stages',
    'phase.compile': 'Compile',
    'phase.link': 'Link',
    'phase.load': 'Load',
    'phase.run': 'Run',
    'phase.second': 'Second process',
    'diagram.label': 'Files on disk, the memory of running processes and the GOT entry.',
    'seg.mainPrintf': 'main + printf',
    'seg.data': 'data',
    'seg.otherPrintf': 'prog2 code + printf',
    'seg.mainPlt': 'main + PLT',
    'seg.gotData': 'GOT + data',
    'seg.libc': 'libc.so code',
    'seg.ldso': 'ld.so (dynamic linker)',
    'seg.otherPlt': 'prog2 code + PLT',
    'seg.plugin': 'plugin.so',
    'ptr.title': 'Pointer from dlsym',
    'phase.unload': 'Unload',
    'files.title': 'Files',
    'files.none': 'none yet',
    'kind.src': 'source',
    'kind.obj': 'object',
    'kind.lib': 'static library',
    'kind.exe': 'executable',
    'kind.so': 'shared library',
    'mem.title': 'Processes in memory',
    'mem.none': 'No process yet.',
    'mem.shared': 'shared copy',
    'mem.private': 'private',
    'got.title': 'GOT of P1',
    'got.stub': 'points to the PLT stub',
    'got.resolved': 'real address',
    'got.none': '—',
    'st.copies': 'Physical copies of printf’s code',
    'st.exe': 'Executable size (illustrative)',
    kb: '{n} KB',
  },
  'zh-TW': {
    'static.start':
      '我們有 main.c，一個會呼叫 printf 的程式。靜態連結：程式需要的一切都放進它自己的執行檔。',
    'static.compile':
      '編譯器把 main.c 轉成 main.o。對 printf 的呼叫還無法解析：main.o 只是說「我需要一個叫 printf 的符號」。',
    'static.linkNeeds':
      '連結器拿 main.o 與靜態函式庫 libc.a（目的檔的封存檔）。它只取出定義缺少符號的封存檔成員，這裡是 printf 的程式碼，以及它再需要的成員。',
    'static.link':
      '連結器把 main.o 與 printf 的程式碼一起複製成一個執行檔 prog1（約 {kb} KB，僅為示意），並修正所有位址。執行時不再需要其他東西。',
    'static.load':
      '載入器把 prog1 映射進新的行程 P1。printf 的程式碼是 P1 自己的程式碼區段的一部分。綁定已經完成：main 開始之前不必再做任何事。',
    'static.run': 'P1 執行並直接呼叫 printf。快速而且自給自足：目標機器上不必安裝任何函式庫。',
    'static.second':
      '第二個程式 prog2 也呼叫 printf。它同樣是靜態連結的，所以有自己那一份 printf 的程式碼，並由 P2 映射。現在記憶體與磁碟上就有 2 份相同的函式庫程式碼。',
    'static.done':
      '記憶體中有 {n} 份 printf。libc 的一個安全性修補，必須重新連結每一個程式。靜態連結用空間與可更新性換來獨立性。',
    'dyn.start':
      '同一個 main.c，這次用動態連結：函式庫程式碼留在共享函式庫 libc.so，程式啟動時才接上。',
    'dyn.compile': '編譯器產生的 main.o 和先前完全一樣：printf 是未定義的符號。',
    'dyn.linkNeeds':
      '連結器只看 libc.so 來確認 printf 存在，不複製任何程式碼，而是在執行檔中記下「需要 libc.so」。',
    'dyn.link':
      '執行檔 prog1 很小（約 {kb} KB，僅為示意）。每次呼叫 printf 都經過程序連結表（PLT）中的一小段 stub，再透過全域位移表（GOT）中的一個欄位跳轉。',
    'dyn.load':
      '核心把 prog1 映射進行程 P1，也映射執行檔指定的動態連結器。printf 的 GOT 欄位一開始指回它自己的 PLT stub，所以位址還不知道。',
    'dyn.ldso':
      '動態連結器（ld.so）先執行。它找到 libc.so 並映射進 P1。它的程式碼 page 是共享的：所有使用 libc.so 的行程都用同一批 frame。由於函式庫是與位置無關的程式碼（position-independent code, PIC），它的程式碼 page 不必被修改，這正是它們能保持共享的原因；若需要在載入時修補程式碼，每個行程就會各拿到一份私有副本。接著處理重定位；在延遲綁定下，printf 的 GOT 欄位仍指回它的 stub。',
    'dyn.firstCall':
      'main 呼叫 printf。呼叫跳到 PLT stub，stub 再透過 GOT 欄位跳轉。該欄位仍指回 stub，於是 stub 推入一個索引並進入解析器（resolver）。',
    'dyn.resolve':
      '解析器在已載入的函式庫中查找「printf」，把它的真實位址寫進 GOT 欄位，然後跳過去。這就是延遲綁定（lazy binding）：只在第一次呼叫時做這些事，沒被呼叫的函式永遠不用做。',
    'dyn.secondCall':
      '下一次呼叫 printf 時，經過 PLT stub 後直接透過 GOT 欄位進入 libc。剩下的成本只是多一次間接跳轉。',
    'dyn.second':
      '另一個程式 prog2 也使用 libc.so。動態連結器把同樣的 libc.so 程式碼所在的 frame 映射給 P2；只有它自己的 PLT、GOT 與資料是分開的。',
    'dyn.done':
      '不論有多少行程，記憶體中都只有 {n} 份 printf 的程式碼。更新 libc.so 後，每個程式下次啟動時就都修好了，代價是啟動時的工作，以及對已安裝版本的依賴。',
    'dl.start':
      '動態載入：行程 P1 已在執行。它事先不知道 plugin.so；是否載入、何時載入，由程式自己決定。',
    'dl.open':
      '程式呼叫 dlopen("./plugin.so")。路徑含有斜線，所以動態連結器直接開啟那個檔案（沒有斜線時才會搜尋函式庫路徑），映射進 P1 並重定位，然後執行它的初始化函式。',
    'dl.mapped':
      'plugin.so 現在是 P1 位址空間的一部分。用不到的常式永遠不會被載入，這省下記憶體，也讓程式不必重新連結就能擴充。',
    'dl.sym': 'dlsym(handle, "run") 在 plugin.so 中查找這個名稱並回傳它的位址。',
    'dl.call': '程式透過回傳的指標呼叫該函式，就是一般的間接呼叫。',
    'dl.close': 'dlclose 減少參照計數；這裡它降到零，所以 plugin.so 被卸載，從 P1 的位址空間移除。',
    'dl.done': '動態載入帶來外掛與選用功能。代價是：程式必須自己處理「找不到函式庫或符號」的情形。',
    'scenario.label': '情境',
    'scenario.static': '靜態連結',
    'scenario.dynamic': '動態連結',
    'scenario.dlopen': '動態載入（dlopen）',
    'phase.title': '階段',
    'phase.compile': '編譯',
    'phase.link': '連結',
    'phase.load': '載入',
    'phase.run': '執行',
    'phase.second': '第二個行程',
    'diagram.label': '磁碟上的檔案、執行中行程的記憶體，以及 GOT 項目。',
    'seg.mainPrintf': 'main + printf',
    'seg.data': '資料',
    'seg.otherPrintf': 'prog2 程式碼 + printf',
    'seg.mainPlt': 'main + PLT',
    'seg.gotData': 'GOT + 資料',
    'seg.libc': 'libc.so 程式碼',
    'seg.ldso': 'ld.so（動態連結器）',
    'seg.otherPlt': 'prog2 程式碼 + PLT',
    'seg.plugin': 'plugin.so',
    'ptr.title': 'dlsym 回傳的指標',
    'phase.unload': '卸載',
    'files.title': '檔案',
    'files.none': '還沒有',
    'kind.src': '原始碼',
    'kind.obj': '目的檔',
    'kind.lib': '靜態函式庫',
    'kind.exe': '執行檔',
    'kind.so': '共享函式庫',
    'mem.title': '記憶體中的行程',
    'mem.none': '還沒有行程。',
    'mem.shared': '共享的一份',
    'mem.private': '私有',
    'got.title': 'P1 的 GOT',
    'got.stub': '指向 PLT stub',
    'got.resolved': '真實位址',
    'got.none': '—',
    'st.copies': 'printf 程式碼的實體副本數',
    'st.exe': '執行檔大小（僅為示意）',
    kb: '{n} KB',
  },
});

export type StringKey = keyof (typeof strings)['en'];
