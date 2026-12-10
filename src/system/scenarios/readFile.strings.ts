/** Narration for the read-a-file scenario. */
export const readFileStrings = {
  en: {
    'scenario.read-file': 'Read a file',
    'variant.miss': 'Not cached (read from SSD)',
    'variant.hit': 'Already in page cache',
    'rf.start.miss':
      'P1 runs `cat notes.txt` in user mode. The first 4 KiB of the file is not in memory yet.',
    'rf.start.hit':
      'P1 runs `cat notes.txt` in user mode. The file was read recently, so its first 4 KiB is still in the page cache.',
    'rf.trap':
      'P1 calls `read(fd, buf, 4096)`. The C library puts the system-call number and the three arguments in registers and executes `syscall`: the CPU switches to kernel mode and jumps to the kernel’s entry point.',
    'rf.vfs':
      'The kernel uses fd to find the open file in P1’s descriptor table (current offset 0) and calls `vfs_read()`, which hands the request to ext4.',
    'rf.lookup.miss':
      'ext4 reads through the page cache: `filemap_read()` looks for page 0 of the file. It is not there — a cache miss.',
    'rf.lookup.hit':
      'ext4 reads through the page cache: `filemap_read()` looks for page 0 of the file and finds it. No disk access is needed.',
    'rf.submit':
      'The kernel takes a free page frame for the data and locks it, maps file offset 0 to a disk block through the inode’s extents, and submits a block request with `submit_bio()`. (Real kernels also read ahead the next pages.)',
    'rf.queue':
      'The block layer (blk-mq) passes the request to the NVMe driver, which builds a READ command and copies it into the SSD’s submission queue in RAM. NVMe drives have many hardware queues, so by default Linux applies no I/O scheduler to them (devices with a single queue, including SATA SSDs, default to mq-deadline).',
    'rf.doorbell':
      'The driver, running on CPU 0, then writes the queue’s doorbell register on the device — an MMIO write that travels over PCIe and tells the SSD that a new command is waiting in the queue.',
    'rf.sleep':
      'The data needs tens of microseconds to arrive. Rather than spin, P1 sleeps: it joins the wait queue of the locked page and becomes Waiting, and the kernel calls the scheduler.',
    'rf.switch':
      'The scheduler picks P2 from the ready queue. Context switch: P1’s registers go into its PCB, P2’s are loaded, and CPU 0 returns to user mode running P2. The CPU stays useful while the SSD works.',
    'rf.idle':
      'CPU 0 has nothing else to run (P2 is already running on CPU 1), so it enters the idle loop and halts until an interrupt arrives.',
    'rf.flash':
      'Meanwhile the SSD controller fetches the command, its flash translation layer maps the logical block to a flash page, and it reads that page.',
    'rf.dma.1':
      'DMA: the SSD writes the 4 KiB straight into the page-cache frame in RAM. No CPU instruction copies these bytes — CPU 0 keeps running P2. The frame now holds the data, but the page stays locked until the completion is handled.',
    'rf.dma.2':
      'DMA: the SSD writes the 4 KiB straight into the page-cache frame in RAM. No CPU instruction copies these bytes — CPU 0 stays idle and CPU 1 keeps running P2. The frame now holds the data, but the page stays locked until the completion is handled.',
    'rf.irq.1':
      'The SSD posts a completion entry and signals an MSI-X interrupt: a small memory write over PCIe addressed to CPU 0’s local APIC. The I/O APIC is not involved.',
    'rf.irq.2':
      'The SSD posts a completion entry and signals an MSI-X interrupt: a small memory write over PCIe addressed to CPU 0’s local APIC. The NVMe driver gives each CPU its own queues, so the interrupt goes back to CPU 0, which sent the request.',
    'rf.interrupt.1':
      'CPU 0 finishes its current instruction in P2, saves P2’s state, switches to kernel mode and jumps through the interrupt descriptor table (IDT) to the NVMe interrupt handler.',
    'rf.interrupt.2':
      'CPU 0 wakes from its halt and jumps through the interrupt descriptor table (IDT) to the NVMe interrupt handler. The idle task already runs in kernel mode, so there is no user-to-kernel switch.',
    'rf.wake':
      '`nvme_irq()` reads the completion entry and finishes the request: the page is marked up to date and unlocked, which wakes P1 — Waiting becomes Ready.',
    'rf.back.1':
      'On the way out of the interrupt, waking P1 preempts P2, so the scheduler switches straight to P1 (if P1 did not preempt immediately, P2 would resume until its next reschedule). Context switch: P2 is saved, P1 is restored, and P1 continues inside `read()` in kernel mode.',
    'rf.back.2':
      'CPU 0 was idle, so the scheduler runs P1 right away. P1 continues inside `read()` in kernel mode.',
    'rf.copy':
      'The kernel copies the 4 KiB from the page-cache page into P1’s buffer with `copy_to_user()`: the CPU loads and stores the bytes through its caches. The file offset moves to 4096.',
    'rf.return':
      '`read()` returns 4096. The `sysret` instruction switches back to user mode, and P1 continues after the call.',
    'rf.done.miss.1':
      'Done. For P1 this read meant entering and leaving the kernel once, one disk command, one DMA transfer, one interrupt, two context switches and one copy into user memory. Reading the same data again would come from the page cache.',
    'rf.done.miss.2':
      'Done. For P1 this read meant entering and leaving the kernel once, one disk command, one DMA transfer, one interrupt, a switch to CPU 0’s idle task and back, and one copy into user memory; CPU 1 ran P2 undisturbed throughout. Reading the same data again would come from the page cache.',
    'rf.done.hit':
      'Done without touching the SSD: two mode switches and one memory copy. This is why the page cache matters.',
    'obs.rf.0':
      'Shows the `openat()` and `read()` system calls cat makes, with their arguments and return values.',
    'obs.rf.1':
      'Empties the page cache (needs root) so the next read is a miss. Then time the same `cat` twice.',
    'obs.rf.2': 'NVMe interrupt counts per queue and per CPU: each CPU has its own queue.',
    'obs.rf.3': 'Disk requests per second, their latency and how busy the device is.',
  },
  'zh-TW': {
    'scenario.read-file': '讀取檔案',
    'variant.miss': '不在快取（從 SSD 讀）',
    'variant.hit': '已在 page cache',
    'rf.start.miss': 'P1 在使用者模式執行 `cat notes.txt`。檔案的前 4 KiB 還不在記憶體裡。',
    'rf.start.hit':
      'P1 在使用者模式執行 `cat notes.txt`。這個檔案最近才讀過，前 4 KiB 仍在 page cache（分頁快取）裡。',
    'rf.trap':
      'P1 呼叫 `read(fd, buf, 4096)`。C 函式庫把系統呼叫編號與三個參數放進暫存器，執行 `syscall` 指令：CPU 切換到核心模式（kernel mode），跳到核心的入口。',
    'rf.vfs':
      '核心用 fd 在 P1 的檔案描述子表中找到開啟的檔案（目前位移為 0），呼叫 `vfs_read()`，再把要求交給 ext4。',
    'rf.lookup.miss':
      'ext4 透過 page cache（分頁快取）讀取：`filemap_read()` 尋找檔案的第 0 頁，找不到，快取未命中。',
    'rf.lookup.hit':
      'ext4 透過 page cache 讀取：`filemap_read()` 尋找檔案的第 0 頁並且找到了，完全不需要存取磁碟。',
    'rf.submit':
      '核心取一個 free frame（空閒頁框）來放資料並把它鎖住，透過 inode 的 extent 把檔案位移 0 對應到磁碟區塊，再用 `submit_bio()` 送出區塊請求。（實際的核心還會順便預讀後面幾頁。）', // term-ok: 「幾頁」 is a quantifier
    'rf.queue':
      '區塊層（blk-mq）把請求交給 NVMe 驅動程式，驅動程式建立一個 READ 命令，並把它複製到 SSD 在 RAM 中的提交佇列。NVMe 裝置有多個硬體佇列，所以 Linux 預設不替它套用 I/O 排程器（只有單一硬體佇列的裝置，包括 SATA SSD，預設是 mq-deadline）。',
    'rf.doorbell':
      '在 CPU 0 上執行的驅動程式接著寫入裝置上的門鈴（doorbell）暫存器：這是一次經由 PCIe 傳送的 MMIO 寫入，告訴 SSD 佇列裡有新的命令在等。',
    'rf.sleep':
      '資料要數十微秒才會到。P1 不自旋等待，而是睡眠：加入這個被鎖住的 page 的等待佇列，狀態變成等待（waiting），然後核心呼叫排程器。',
    'rf.switch':
      '排程器從就緒佇列選出 P2。context switch（內容切換）：把 P1 的暫存器存進它的 PCB、載入 P2 的暫存器，CPU 0 回到使用者模式執行 P2。SSD 工作時 CPU 仍在做有用的事。',
    'rf.idle':
      'CPU 0 沒有其他工作可執行（P2 已在 CPU 1 上執行），於是進入閒置迴圈並暫停，直到有中斷到來。',
    'rf.flash':
      '同時，SSD 控制器取得命令，由快閃記憶體轉譯層（FTL）把邏輯區塊對應到快閃記憶體的頁，再讀出那一頁。',
    'rf.dma.1':
      'DMA：SSD 直接把 4 KiB 寫進 RAM 中 page cache 的 frame，搬這些位元組不需要任何 CPU 指令，CPU 0 繼續執行 P2。frame 裡已經有資料，但在完成紀錄處理之前，這一頁仍是上鎖的。',
    'rf.dma.2':
      'DMA：SSD 直接把 4 KiB 寫進 RAM 中 page cache 的 frame，搬這些位元組不需要任何 CPU 指令；CPU 0 仍閒置，CPU 1 繼續執行 P2。frame 裡已經有資料，但在完成紀錄處理之前，這一頁仍是上鎖的。',
    'rf.irq.1':
      'SSD 寫入一筆完成紀錄並發出 MSI-X 中斷：這是一次經由 PCIe、以 CPU 0 的 local APIC 為目的地的小記憶體寫入，不經過 I/O APIC。',
    'rf.irq.2':
      'SSD 寫入一筆完成紀錄並發出 MSI-X 中斷：這是一次經由 PCIe、以 CPU 0 的 local APIC 為目的地的小記憶體寫入。NVMe 驅動程式替每顆 CPU 建立各自的佇列，所以中斷會送回當初送出請求的 CPU 0。',
    'rf.interrupt.1':
      'CPU 0 做完 P2 目前的指令後，保存 P2 的狀態、切換到核心模式，經由中斷描述子表（IDT）跳到 NVMe 的 ISR（interrupt service routine，中斷處理常式）。',
    'rf.interrupt.2':
      'CPU 0 從暫停中醒來，經由中斷描述子表（IDT）跳到 NVMe 的 ISR（interrupt service routine，中斷處理常式）。閒置任務本來就在核心模式執行，所以這裡沒有使用者／核心模式切換。',
    'rf.wake':
      '`nvme_irq()` 讀取完成紀錄並結束這個請求：把該頁標記為最新並解鎖，因而喚醒 P1，狀態從等待變成就緒。',
    'rf.back.1':
      '離開中斷時，喚醒 P1 會搶占 P2，排程器因此直接切換到 P1（若當下未立即搶占，則會先回 P2 執行直到下次重新排程）。context switch：保存 P2、恢復 P1，P1 在核心模式中從 `read()` 內部繼續執行。',
    'rf.back.2': 'CPU 0 原本閒置，所以排程器立刻執行 P1。P1 在核心模式中從 `read()` 內部繼續執行。',
    'rf.copy':
      '核心用 `copy_to_user()` 把 4 KiB 從 page cache 的 page 複製到 P1 的緩衝區：由 CPU 經過自己的快取逐一載入、存入這些位元組。檔案位移移到 4096。',
    'rf.return': '`read()` 回傳 4096。`sysret` 指令切回使用者模式，P1 從呼叫之後繼續執行。',
    'rf.done.miss.1':
      '完成。對 P1 來說，這次讀取包含進出核心各一次、一個磁碟命令、一次 DMA、一次中斷、兩次 context switch，以及一次複製到使用者記憶體。再讀同樣的資料就會直接來自 page cache。',
    'rf.done.miss.2':
      '完成。對 P1 來說，這次讀取包含進出核心各一次、一個磁碟命令、一次 DMA、一次中斷、切到 CPU 0 的閒置任務再切回，以及一次複製到使用者記憶體；這段期間 CPU 1 一直不受打擾地執行 P2。再讀同樣的資料就會直接來自 page cache。',
    'rf.done.hit':
      '完成，完全沒有碰到 SSD：只有兩次模式切換和一次記憶體複製。這就是 page cache 的價值。',
    'obs.rf.0': '列出 cat 的 `openat()` 與 `read()` 系統呼叫，以及它們的參數與回傳值。',
    'obs.rf.1':
      '清空 page cache（需要 root），讓下一次讀取未命中；接著對同一個 `cat` 計時兩次比較。',
    'obs.rf.2': '各 NVMe 佇列在每顆 CPU 上的中斷次數：每顆 CPU 有自己的佇列。',
    'obs.rf.3': '磁碟每秒請求數、延遲與裝置忙碌程度。',
  },
};
