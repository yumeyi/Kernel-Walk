import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.mono':
      'Monolithic kernel: the whole OS — scheduler, memory manager, file systems, drivers — is one program in one address space, running in kernel mode. Components call each other as ordinary functions. A user program calls read().',
    'init.layered':
      'Layered kernel: the OS is built as a stack of layers; each layer uses only the services of the layer below. It is clean and easy to verify, but every request passes through each layer down to the one that can serve it.',
    'init.micro':
      'Microkernel: only the bare minimum (address spaces, scheduling, message passing) runs in kernel mode. The file system and disk driver are ordinary user-space server processes. A user program calls read().',
    'init.modular':
      'Modular kernel: like a monolithic kernel, but parts (file systems, drivers) are loadable modules that are linked into the running kernel on demand.',
    'init.hybrid':
      'Hybrid kernel (Windows NT family, macOS’s XNU): a monolithic-style kernel in kernel mode, organized internally as separate components that pass request packets to each other. A user program calls read().',
    'mono.trap':
      'The system call traps into the kernel: one mode switch. We are in kernel mode now.',
    'mono.vfs':
      'The virtual file system calls the file system’s read routine — a plain function call within the kernel, a few nanoseconds.',
    'mono.cache':
      'The file system looks in the page cache — another function call. If the data is cached, we are nearly done.',
    'mono.driver':
      'Not cached: the file system calls the block layer and driver directly with a function call. No copying of messages, no context switch.',
    'mono.hw':
      'The driver programs the disk controller; the data arrives by DMA and an interrupt (not counted here).',
    'mono.ret': 'The kernel returns to the application: the second and last mode switch.',
    'layered.trap': 'The system call traps into the kernel: one mode switch.',
    'layered.syscall':
      'The top layer (system-call interface) validates the arguments and calls the layer below it.',
    'layered.file':
      'The file layer checks again and calls the page-cache layer. Every layer boundary adds a little checking and parameter copying.',
    'layered.block':
      'Not cached: the block layer is called, which validates and calls the driver layer.',
    'layered.driver': 'The driver layer is called through the same disciplined interface.',
    'layered.hw': 'The driver programs the disk controller (hardware).',
    'layered.ret':
      'Results climb back up through the layers; the kernel returns to the application: one mode switch.',
    'micro.send':
      'The application sends a message to the file-system server: a system call (mode switch) in which the kernel copies the message.',
    'micro.fs':
      'The kernel schedules the FS server: another mode switch, and an address-space switch to a different process. If the data is already in the server’s cache, it can reply at once.',
    'micro.fsDisk':
      'Not cached: the FS server needs the disk, so it sends a message to the disk-driver server — back into the kernel.',
    'micro.drv': 'The kernel switches to the driver server (another address space).',
    'micro.hw':
      'The driver server asks the kernel for access to the device registers (a system call: into the kernel and back out, two mode switches); the hardware reads the disk.',
    'micro.drvReply': 'The driver sends its reply message — into the kernel again.',
    'micro.fsBack': 'The kernel switches back to the FS server.',
    'micro.fsReply': 'The FS server sends its reply to the application — another system call.',
    'micro.app':
      'The kernel switches back to the application. Each crossing costs a mode switch, and each change of process an address-space switch.',
    'modular.trap': 'The system call traps into the kernel: one mode switch.',
    'modular.vfs':
      'The VFS calls the file system through a function pointer (fs->read). The pointer was set when the file-system module was loaded.',
    'modular.fsModule':
      'The file-system module — code loaded at run time, but now part of the kernel in kernel mode — runs as a normal function call.',
    'modular.drvModule':
      'Not cached: the disk-driver module is reached the same way, by an indirect call.',
    'modular.hw': 'The driver programs the disk controller.',
    'modular.ret':
      'Return to the application: one mode switch. Cost is the same as monolithic; what modules add is flexibility.',
    'hybrid.trap': 'The system call traps into the kernel executive: one mode switch.',
    'hybrid.io':
      'The I/O manager builds an I/O request packet (IRP) describing the read and passes it to the file-system driver.',
    'hybrid.fs': 'The file-system driver looks in the cache — in kernel mode, as a function call.',
    'hybrid.disk':
      'Not cached: the file-system driver passes a packet down to the disk-driver stack. It is message-like, but only a function call away.',
    'hybrid.hw': 'The disk driver programs the hardware.',
    'hybrid.complete': 'On completion, the packet travels back up the driver stack.',
    'hybrid.ret':
      'Return to the application: one mode switch. The IRPs are passed inside the kernel, so a hybrid kernel is a little slower than a monolithic one, yet far faster than moving its services to user space.',
    'step.done':
      'Done. Mode switches: {mode}; address-space switches: {ctx}; messages: {msg}; function calls: {call}. Estimated {ns} ns (illustrative unit costs).',
    'arch.label': 'Kernel design',
    'arch.mono': 'Monolithic',
    'arch.layered': 'Layered',
    'arch.micro': 'Microkernel',
    'arch.modular': 'Modular',
    'arch.hybrid': 'Hybrid',
    'in.cached': 'File data already in the page cache',
    'stat.mode': 'Mode switches',
    'stat.ctx': 'Address-space switches',
    'stat.msg': 'Messages (IPC / IRP)',
    'stat.call': 'Function calls',
    'stat.ns': 'Estimated time',
    'domain.app': 'Application (user mode)',
    'domain.kernel': 'Kernel (kernel mode)',
    'domain.fs': 'File-system server (user mode)',
    'domain.drv': 'Disk-driver server (user mode)',
    'domain.hw': 'Hardware',
    'trust.title': 'Code that can crash the whole system',
    'trust.note':
      'In this design {n} components run in kernel mode, with nothing isolating a bug in them from the rest of the kernel.',
    'trust.note.one':
      'In this design {n} component runs in kernel mode, with nothing isolating a bug in it from the rest of the kernel.',
    'panel.compare': 'Comparison',
    'cmp.arch': 'Design',
    'cmp.strength': 'Strength',
    'cmp.weakness': 'Weakness',
    'cmp.example': 'Examples',
    'cmp.mono.s': 'fast: calls instead of messages',
    'cmp.mono.w': 'a bug in any part can crash everything; a large trusted base',
    'cmp.mono.e': 'traditional UNIX, Linux core',
    'cmp.layered.s': 'clean, easy to debug and verify layer by layer',
    'cmp.layered.w': 'hard to define layers; every request crosses many; slower',
    'cmp.layered.e': 'THE system; network protocol stacks',
    'cmp.micro.s': 'small trusted kernel; a crashed driver is just a process you can restart',
    'cmp.micro.w': 'many mode and address-space switches and message copies',
    'cmp.micro.e': 'QNX, seL4, MINIX 3, L4 family, Fuchsia (Zircon)',
    'cmp.modular.s': 'loadable parts; monolithic speed',
    'cmp.modular.w': 'a buggy module still crashes the kernel',
    'cmp.modular.e': 'Linux (.ko modules), Solaris, BSDs',
    'cmp.hybrid.s': 'structured components, still in kernel mode',
    'cmp.hybrid.w': 'less isolation than a true microkernel',
    'cmp.hybrid.e': 'Windows NT family, macOS/iOS (XNU = Mach + BSD)',
    'cmp.note':
      'Unit costs are illustrative: function call 5 ns, mode switch 100 ns, address-space switch 400 ns, message 150 ns, kernel packet 30 ns, layer check 20 ns. Real numbers depend on the CPU and the kernel; optimized microkernels (L4) reduce IPC to a few hundred cycles. Disk and DMA time are not counted: a real cache miss costs microseconds to milliseconds more, so caching matters far more than these totals show.',
  },
  'zh-TW': {
    'init.mono':
      '單體式核心：整個作業系統（排程器、記憶體管理員、檔案系統、驅動程式）是同一個位址空間裡的一支程式，在核心模式下執行。各元件以一般函式彼此呼叫。使用者程式呼叫 read()。',
    'init.layered':
      '分層核心：作業系統建成一疊層次；每一層只使用下一層提供的服務。它清楚、容易驗證，但每個要求都要逐層往下，直到能處理它的那一層。',
    'init.micro':
      '微核心：只有最基本的東西（位址空間、排程、訊息傳遞）在核心模式下執行。檔案系統與磁碟驅動程式是一般的使用者空間伺服器行程。使用者程式呼叫 read()。',
    'init.modular':
      '模組化核心：和單體式核心一樣，但某些部分（檔案系統、驅動程式）是可載入的模組，會依需要連結進執行中的核心。',
    'init.hybrid':
      '混合式核心（Windows NT 系列、macOS 的 XNU）：核心模式下是單體風格的核心，內部組織成彼此傳遞請求封包的獨立元件。使用者程式呼叫 read()。',
    'mono.trap': '系統呼叫陷入核心：一次模式切換。現在我們在核心模式。',
    'mono.vfs': '虛擬檔案系統呼叫檔案系統的讀取常式：核心內部一次普通的函式呼叫，只要幾奈秒。',
    'mono.cache':
      '檔案系統查看 page cache（分頁快取），又是一次函式呼叫。如果資料已快取，就差不多完成了。',
    'mono.driver':
      '沒有快取：檔案系統直接用函式呼叫叫用區塊層與驅動程式。不需要複製訊息，也沒有 context switch（內容切換）。',
    'mono.hw': '驅動程式設定磁碟控制器；資料透過 DMA 與中斷送達（這裡不計入）。',
    'mono.ret': '核心回到應用程式：第二次，也是最後一次模式切換。',
    'layered.trap': '系統呼叫陷入核心：一次模式切換。',
    'layered.syscall': '最上層（系統呼叫介面）驗證參數並呼叫它下面的那一層。',
    'layered.file':
      '檔案層再檢查一次，並呼叫 page cache 層。每一道層與層的邊界都多一點檢查與參數複製。',
    'layered.block': '沒有快取：呼叫區塊層，它驗證後再呼叫驅動層。',
    'layered.driver': '驅動層經由同樣嚴謹的介面被呼叫。',
    'layered.hw': '驅動程式設定磁碟控制器（硬體）。',
    'layered.ret': '結果一層一層往上傳回；核心回到應用程式：一次模式切換。',
    'micro.send':
      '應用程式向檔案系統伺服器送出訊息：一次系統呼叫（模式切換），核心在其中複製訊息。',
    'micro.fs':
      '核心排程檔案系統伺服器：又一次模式切換，以及切換到另一個行程的位址空間。如果資料已在伺服器的快取中，它可以立刻回覆。',
    'micro.fsDisk':
      '沒有快取：檔案系統伺服器需要磁碟，於是向磁碟驅動伺服器送出訊息，再次進入核心。',
    'micro.drv': '核心切換到驅動伺服器（另一個位址空間）。',
    'micro.hw':
      '驅動伺服器要求核心讓它存取裝置暫存器（一次系統呼叫：進出核心各一次模式切換）；硬體讀取磁碟。',
    'micro.drvReply': '驅動程式送出回覆訊息，再次進入核心。',
    'micro.fsBack': '核心切換回檔案系統伺服器。',
    'micro.fsReply': '檔案系統伺服器向應用程式送出回覆，又是一次系統呼叫。',
    'micro.app':
      '核心切換回應用程式。每一次跨越都是一次模式切換，每換一個行程就是一次位址空間切換。',
    'modular.trap': '系統呼叫陷入核心：一次模式切換。',
    'modular.vfs':
      'VFS 透過函式指標（fs->read）呼叫檔案系統。這個指標是在檔案系統模組載入時設定的。',
    'modular.fsModule':
      '檔案系統模組是執行時期才載入的程式碼，但現在已是核心的一部分、在核心模式下執行，以一般函式呼叫的方式運作。',
    'modular.drvModule': '沒有快取：以同樣的方式（間接呼叫）到達磁碟驅動模組。',
    'modular.hw': '驅動程式設定磁碟控制器。',
    'modular.ret': '回到應用程式：一次模式切換。成本與單體式核心相同；模組增加的是彈性。',
    'hybrid.trap': '系統呼叫陷入核心執行體：一次模式切換。',
    'hybrid.io':
      'I/O 管理員建立一個描述這次讀取的 I/O 請求封包（IRP），並把它傳給檔案系統驅動程式。',
    'hybrid.fs': '檔案系統驅動程式在核心模式下，以函式呼叫查看快取。',
    'hybrid.disk':
      '沒有快取：檔案系統驅動程式把封包往下傳給磁碟驅動 stack。它類似訊息，但只隔了一次函式呼叫。',
    'hybrid.hw': '磁碟驅動程式設定硬體。',
    'hybrid.complete': '完成時，封包沿著驅動 stack 往回傳。',
    'hybrid.ret':
      '回到應用程式：一次模式切換。IRP 在核心內傳遞，所以混合式核心比單體式核心稍慢，但遠比把服務移到使用者空間快。',
    'step.done':
      '完成：{mode} 次模式切換、{ctx} 次位址空間切換、{msg} 個訊息、{call} 次函式呼叫。估計 {ns} ns（單位成本僅供說明）。',
    'arch.label': '核心設計',
    'arch.mono': '單體式',
    'arch.layered': '分層',
    'arch.micro': '微核心',
    'arch.modular': '模組化',
    'arch.hybrid': '混合式',
    'in.cached': '檔案資料已在 page cache 中',
    'stat.mode': '模式切換',
    'stat.ctx': '位址空間切換',
    'stat.msg': '訊息（IPC／IRP）',
    'stat.call': '函式呼叫',
    'stat.ns': '估計時間',
    'domain.app': '應用程式（使用者模式）',
    'domain.kernel': '核心（核心模式）',
    'domain.fs': '檔案系統伺服器（使用者模式）',
    'domain.drv': '磁碟驅動伺服器（使用者模式）',
    'domain.hw': '硬體',
    'trust.title': '可能讓整個系統當機的程式碼',
    'trust.note':
      '這種設計在核心模式下執行的元件共 {n} 個，它們的錯誤與核心其餘部分之間沒有任何隔離。',
    'trust.note.one':
      '這種設計在核心模式下執行的元件只有 {n} 個，它的錯誤與核心其餘部分之間沒有任何隔離。',
    'panel.compare': '比較',
    'cmp.arch': '設計',
    'cmp.strength': '優點',
    'cmp.weakness': '缺點',
    'cmp.example': '例子',
    'cmp.mono.s': '快：用呼叫而不是訊息',
    'cmp.mono.w': '任何一部分的錯誤都可能讓全部當機；受信任的程式碼基礎很大',
    'cmp.mono.e': '傳統 UNIX、Linux 核心',
    'cmp.layered.s': '清楚、容易逐層除錯與驗證',
    'cmp.layered.w': '很難定義各層；每個要求都要穿過很多層；較慢',
    'cmp.layered.e': 'THE 系統；網路協定 stack',
    'cmp.micro.s': '受信任的核心很小；驅動程式當掉只是一個可以重啟的行程',
    'cmp.micro.w': '很多次模式與位址空間切換，以及訊息複製',
    'cmp.micro.e': 'QNX、seL4、MINIX 3、L4 家族、Fuchsia（Zircon）',
    'cmp.modular.s': '可載入的部分；有單體式核心的速度',
    'cmp.modular.w': '有錯誤的模組仍然會讓核心當機',
    'cmp.modular.e': 'Linux（.ko 模組）、Solaris、BSD',
    'cmp.hybrid.s': '結構化的元件，仍在核心模式中執行',
    'cmp.hybrid.w': '隔離程度不如真正的微核心',
    'cmp.hybrid.e': 'Windows NT 系列、macOS／iOS（XNU = Mach + BSD）',
    'cmp.note':
      '單位成本僅供說明：函式呼叫 5 ns、模式切換 100 ns、位址空間切換 400 ns、訊息 150 ns、核心封包 30 ns、層檢查 20 ns。實際數字取決於 CPU 與核心；經過最佳化的微核心（L4）可把 IPC 降到幾百個週期。磁碟與 DMA 時間沒有計入：真實的快取未命中還要多花微秒到毫秒，所以快取的效果遠比這些總數顯示的大。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
