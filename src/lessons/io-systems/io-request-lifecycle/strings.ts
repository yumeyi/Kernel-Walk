import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Request path',

    'phase.title': 'Lifecycle stages',
    'phase.syscall': 'App calls read()',
    'phase.kernel': 'VFS & page cache check',
    'phase.driver': 'Driver maps DMA & MMIO',
    'phase.block': 'P1 blocks; P2 scheduled',
    'phase.device': 'DMA & controller I/O',
    'phase.irq': 'Controller IRQ 14 & ISR',
    'phase.wakeup': 'Wake P1 (cache the page if it succeeded)',
    'phase.finish': 'Copy / set return status',
    'phase.return': 'Return to user space',

    'diagram.label':
      'Four-layer I/O request stack showing system call, page cache, device driver, DMA controller, IRQ handling, and live CPU/process/device status.',

    'layer.user': 'User Space',
    'layer.userSub': 'App process P1 · buf[4096]',
    'layer.kernel': 'Kernel I/O & Page Cache',
    'layer.kernelSub': 'VFS · sys_read() · wait_q · blk {blk}',
    'layer.driver': 'Device Driver & ISR',
    'layer.driverSub': 'driver_submit() · disk_isr() · MMIO',
    'layer.hardware': 'Device Controller & DMA',
    'layer.hardwareSub': 'Local buffer · DMA · disk blk {blk}',

    'bound.priv': 'User / Kernel privilege boundary',
    'bound.hw': 'Kernel / Hardware I/O bus',

    'arrow.syscall': 'trap: syscall',
    'arrow.driver': 'submit(req)',
    'arrow.mmio': 'MMIO doorbell',
    'arrow.dma': 'DMA → RAM',
    'arrow.dmaAbort': 'DMA abort!',
    'arrow.irq': 'IRQ 14',
    'arrow.wake': 'wake_up(P1)',
    'arrow.sysret': 'sysret',
    'arrow.hit': 'fast sysret',

    'card.cpu': 'CPU & Privilege',
    'cpu.mode': 'Mode',
    'cpu.user': 'User',
    'cpu.kernel': 'Kernel',
    'cpu.ctx': 'Running',
    'ctx.p1-user': 'P1 (user)',
    'ctx.p1-kernel': 'P1 (sys_read)',
    'ctx.p2-user': 'P2 (user)',
    'ctx.isr': 'disk_isr()',

    'card.procs': 'Scheduler',
    'proc.p1': 'P1',
    'proc.p2': 'P2',
    'pstate.running': 'RUNNING',
    'pstate.blocked': 'BLOCKED',
    'pstate.ready': 'READY',
    'pstate.interrupted': 'INTERRUPTED',

    'card.io': 'Hardware & Return',
    'io.cache': 'Cache',
    'io.ctrl': 'Ctrl',
    'io.dma': 'DMA',
    'io.irq': 'IRQ 14',
    'io.ret': 'Return',

    'cache.unchecked': 'unchecked',
    'cache.miss': 'MISS',
    'cache.hit': 'HIT',
    'cache.cached': 'CACHED',

    'dma.idle': 'IDLE',
    'dma.active': '4096 B → RAM',
    'dma.done': 'DONE',
    'dma.abort': 'ABORTED',

    'irq.idle': 'IDLE',
    'irq.in-service': 'ISR active',

    'buf.empty': 'empty',
    'buf.filled': '4096 B ready',
    'buf.unchanged': 'untouched (error)',

    'legend.down': 'Downward request',
    'legend.dma': 'DMA bypass to RAM',
    'legend.up': 'Upward completion / wakeup',
    'legend.err': 'Hardware fault / EIO',

    'strip.title': 'Lifecycle counters',
    'strip.modeSw': 'Mode switches',
    'strip.ctxSw': 'Context switches',
    'strip.dma': 'DMA transfers',
    'strip.copy': 'CPU copies',
    'strip.buf': 'User buf',

    'metric.modeSw': 'Mode switches (user ↔ kernel)',
    'metric.ctxSw': 'Context switches (P1 ↔ P2)',
    'metric.dma': 'DMA transfers',
    'metric.copy': 'Kernel → user CPU copies',

    'cmp.heading': 'All three I/O paths compared',
    'cmp.col.path': 'Path',
    'cmp.col.steps': 'Steps',
    'cmp.col.modeSw': 'Mode sw',
    'cmp.col.ctxSw': 'Ctx sw',
    'cmp.col.dma': 'DMA',
    'cmp.col.ret': 'Result',
    'cmp.name.dma-miss': 'DMA miss',
    'cmp.name.cache-hit': 'Cache hit',
    'cmp.name.device-error': 'Media error',

    'dmamiss.call':
      'Process `P1` runs in user space and calls `read(fd, buf, 4096)` for block `{blk}`, preparing a synchronous trap into the kernel.',
    'dmamiss.lookup':
      'Mode switch #1 (`User → Kernel`): `sys_read()` maps the file offset to block `{blk}` and checks the page cache—MISS.',
    'dmamiss.submit':
      'The kernel I/O subsystem allocates a destination page frame and an `io_req_t` descriptor, then passes it to the device driver.',
    'dmamiss.driver':
      'The driver pins the kernel frame for DMA (`dma_map_page()`), writes device MMIO registers, and rings the controller doorbell (`BUSY`).',
    'dmamiss.block':
      '`P1` sleeps on `req.wait_q` (`BLOCKED`). The scheduler performs context switch #1 (`P1 → P2`) and Mode switch #2 returns the CPU to `P2` in user space.',
    'dmamiss.dma':
      'While `P2` runs concurrently on the CPU, the controller transfers 4096 B directly to RAM over the memory bus via DMA.',
    'dmamiss.irq':
      'DMA finishes (`OK`) and the controller asserts `IRQ 14`. Mode switch #3 interrupts `P2` to run `disk_isr()`, which reads `DEV_STATUS` (this also acknowledges the device), records status `0` and sends EOI (end of interrupt) to the interrupt controller. `P2` is still the current process (not `READY`): an interrupt is not a context switch.',
    'dmamiss.wakeup':
      'The ISR marks `req.done = 1` and wakes `P1`: it leaves `wait_q` for the ready queue, and the scheduler then switches to it (context switch #2; both are shown as one step), so `P2` goes back to the ready queue (`READY`). `P1` resumes in `sys_read()`, caching block `{blk}` in the page cache.',
    'dmamiss.copy':
      'The kernel copies the 4096 B frame into `P1`’s user buffer (CPU copies: 1) and prepares return value `4096`.',
    'dmamiss.return':
      'Mode switch #4 (`Kernel → User`, `sysret`): `P1` resumes right after `read()` with `4096` bytes ready.',

    'hit.call':
      '`P1` calls `read(fd, buf, 4096)` for block `{blk}`, triggering a synchronous system call trap.',
    'hit.lookup':
      'Mode switch #1 (`User → Kernel`): `page_cache_lookup()` finds block `{blk}` already resident in RAM (`HIT`)—skipping the driver, controller, and DMA completely!',
    'hit.copy':
      '`sys_read()` copies 4096 B straight from the kernel page cache into `P1`’s user buffer with 0 sleeping and 0 context switches.',
    'hit.return':
      'Mode switch #2 (`Kernel → User`, fast `sysret`): `P1` gets `4096` bytes immediately—half as many mode switches and zero hardware wait.',

    'err.call': '`P1` calls `read(fd, buf, 4096)` for block `{blk}`, trapping into `sys_read()`.',
    'err.lookup':
      'Mode switch #1 (`User → Kernel`): block `{blk}` misses the page cache; the kernel allocates a page and `io_req_t` and forwards the request downward.',
    'err.driver':
      'The driver maps the destination page frame for DMA and submits the command via MMIO (`BUSY`).',
    'err.block':
      '`P1` sleeps on `req.wait_q` (`BLOCKED`); context switch #1 + Mode switch #2 let `P2` run in user space.',
    'err.fault':
      'Hardware detects an uncorrectable ECC media fault on block `{blk}` (`Ctrl: ERR`), aborts the DMA transfer, and prepares an error interrupt.',
    'err.irq':
      'Controller raises `IRQ 14`. Mode switch #3 runs `disk_isr()`: `DEV_STATUS & ERR_BIT` sets `req->err = -EIO` (reading the status also acknowledges the device), then it sends EOI to the interrupt controller.',
    'err.wakeup':
      'The ISR wakes `P1`, which becomes ready and is then switched to (context switch #2; both are shown as one step), so `P2` goes back to `READY`. Seeing `req.err != 0`, `sys_read()` skips `page_cache_insert()`, so corrupted data is never cached.',
    'err.retErr':
      '`sys_read()` leaves `P1`’s user buffer untouched (CPU copies: 0) and returns `-EIO` up the syscall exit path.',
    'err.return':
      'Mode switch #4 (`Kernel → User`): libc sets `errno = EIO` and `read()` returns `-1` to `P1`.',
  },
  'zh-TW': {
    'scenario.label': '請求路徑',

    'phase.title': '生命週期階段',
    'phase.syscall': '應用程式呼叫 read()',
    'phase.kernel': 'VFS 與 page cache 檢查',
    'phase.driver': '驅動程式設定 DMA 與 MMIO',
    'phase.block': 'P1 阻塞；排程改跑 P2',
    'phase.device': 'DMA 與控制器硬體 I/O',
    'phase.irq': '控制器 IRQ 14 與 ISR',
    'phase.wakeup': '喚醒 P1（成功時把 page 放進快取）',
    'phase.finish': '複製資料或設定錯誤碼',
    'phase.return': '返回使用者空間',

    'diagram.label':
      '四層式 I/O 請求 stack 圖，顯示系統呼叫、page cache、裝置驅動程式、DMA 控制器、IRQ 中斷處理與即時 CPU／行程／裝置狀態。',

    'layer.user': '使用者空間（User Space）',
    'layer.userSub': '行程 P1 · buf[4096]',
    'layer.kernel': '核心 I/O 子系統與 page cache',
    'layer.kernelSub': 'VFS · sys_read() · 等待佇列 · blk {blk}',
    'layer.driver': '裝置驅動程式與 ISR',
    'layer.driverSub': 'driver_submit() · disk_isr() · MMIO',
    'layer.hardware': '裝置控制器與 DMA',
    'layer.hardwareSub': '控制器緩衝區 · DMA 引擎 · blk {blk}',

    'bound.priv': '使用者 / 核心特權邊界',
    'bound.hw': '核心 / 硬體 I/O 匯流排',

    'arrow.syscall': '陷入：syscall',
    'arrow.driver': 'submit(req)',
    'arrow.mmio': 'MMIO 門鈴',
    'arrow.dma': 'DMA → RAM',
    'arrow.dmaAbort': 'DMA 中止!',
    'arrow.irq': 'IRQ 14',
    'arrow.wake': 'wake_up(P1)',
    'arrow.sysret': 'sysret',
    'arrow.hit': '快取快速返回',

    'card.cpu': 'CPU 與特權模式',
    'cpu.mode': '模式',
    'cpu.user': '使用者',
    'cpu.kernel': '核心',
    'cpu.ctx': '正在執行',
    'ctx.p1-user': 'P1 (user)',
    'ctx.p1-kernel': 'P1 (sys_read)',
    'ctx.p2-user': 'P2 (user)',
    'ctx.isr': 'disk_isr()',

    'card.procs': '排程器與行程',
    'proc.p1': 'P1',
    'proc.p2': 'P2',
    'pstate.running': 'RUNNING',
    'pstate.blocked': 'BLOCKED',
    'pstate.ready': 'READY',
    'pstate.interrupted': '被中斷',

    'card.io': '硬體狀態與回傳值',
    'io.cache': '快取',
    'io.ctrl': '控制器',
    'io.dma': 'DMA',
    'io.irq': 'IRQ 14',
    'io.ret': '回傳',

    'cache.unchecked': '未查詢',
    'cache.miss': 'MISS',
    'cache.hit': 'HIT',
    'cache.cached': 'CACHED',

    'dma.idle': 'IDLE',
    'dma.active': '4096 B → RAM',
    'dma.done': 'DONE',
    'dma.abort': 'ABORTED',

    'irq.idle': 'IDLE',
    'irq.in-service': 'ISR 處理中',

    'buf.empty': '空',
    'buf.filled': '4096 B 就緒',
    'buf.unchanged': '未改動（錯誤）',

    'legend.down': '向下發送請求',
    'legend.dma': 'DMA 旁路直接寫入 RAM',
    'legend.up': '向上完成／喚醒',
    'legend.err': '硬體故障／EIO',

    'strip.title': '生命週期計數器',
    'strip.modeSw': '模式切換',
    'strip.ctxSw': 'Context switch',
    'strip.dma': 'DMA 傳輸',
    'strip.copy': 'CPU 複製',
    'strip.buf': '使用者緩衝區',

    'metric.modeSw': '模式切換次數（User ↔ Kernel）',
    'metric.ctxSw': 'Context switch 次數（P1 ↔ P2）',
    'metric.dma': 'DMA 傳輸次數',
    'metric.copy': '核心 → 使用者 CPU 複製',

    'cmp.heading': '三種 I/O 請求路徑比較',
    'cmp.col.path': '路徑',
    'cmp.col.steps': '步驟',
    'cmp.col.modeSw': '模式切換',
    'cmp.col.ctxSw': 'Context switch',
    'cmp.col.dma': 'DMA',
    'cmp.col.ret': '結果',
    'cmp.name.dma-miss': 'DMA 未命中',
    'cmp.name.cache-hit': '快取命中',
    'cmp.name.device-error': '硬體錯誤',

    'dmamiss.call':
      '行程 `P1` 在使用者模式呼叫 `read(fd, buf, 4096)` 讀取區塊 `{blk}`，準備執行系統呼叫進入核心。',
    'dmamiss.lookup':
      '第 1 次模式切換（`User → Kernel`）：`sys_read()` 將檔案位移換算為區塊 `{blk}` 並查詢 page cache，結果為未命中（MISS）。',
    'dmamiss.submit':
      '核心 I/O 子系統配置一塊目的 frame 與 `io_req_t` 描述子，向下交給對應的裝置驅動程式。',
    'dmamiss.driver':
      '驅動程式以 `dma_map_page()` 鎖定 frame 供 DMA 使用，寫入裝置 MMIO 暫存器並敲響控制器門鈴（`BUSY`）。',
    'dmamiss.block':
      '`P1` 在 `req.wait_q` 睡眠（`BLOCKED`）。排程器執行第 1 次 context switch（`P1 → P2`），第 2 次模式切換將 CPU 交給使用者模式的 `P2`。',
    'dmamiss.dma':
      '在 `P2` 繼續使用 CPU 的同時，裝置控制器透過 DMA 經由記憶體匯流排直接把 4096 B 搬進主記憶體 frame。',
    'dmamiss.irq':
      'DMA 傳輸結束（`OK`），控制器拉起 `IRQ 14`。第 3 次模式切換中斷 `P2`，改執行 `disk_isr()`，讀取 `DEV_STATUS`（同時向裝置確認中斷）、記錄狀態 `0`，並對中斷控制器送出 EOI（end of interrupt，中斷結束）。`P2` 仍是目前的行程（不是 `READY`）：中斷不是 context switch。',
    'dmamiss.wakeup':
      'ISR 設定 `req.done = 1` 並喚醒 `P1`：它從 `wait_q` 回到就緒佇列，排程器接著切換到它（第 2 次 context switch；這一步把兩件事合在一起顯示），`P2` 因此回到就緒佇列（`READY`）。`P1` 回到 `sys_read()`，將區塊 `{blk}` 登錄進 page cache。',
    'dmamiss.copy':
      '核心將 frame 中的 4096 B 複製到 `P1` 的使用者緩衝區（CPU 複製：1），並把回傳值設為 `4096`。',
    'dmamiss.return':
      '第 4 次模式切換（`Kernel → User`，`sysret`）：`P1` 從 `read()` 之後繼續執行，已取得完整 `4096` 位元組。',

    'hit.call': '`P1` 呼叫 `read(fd, buf, 4096)` 讀取區塊 `{blk}`，以系統呼叫陷入核心。',
    'hit.lookup':
      '第 1 次模式切換（`User → Kernel`）：`page_cache_lookup()` 在 RAM 找到已快取的區塊 `{blk}`（`HIT`），完全不需經過驅動程式、控制器或 DMA。',
    'hit.copy':
      '`sys_read()` 直接從 page cache 複製 4096 B 給 `P1` 的使用者緩衝區，全程零阻塞、零 context switch。',
    'hit.return':
      '第 2 次模式切換（`Kernel → User`，快速 `sysret`）：`P1` 立刻取得 `4096` 位元組，模式切換次數減半且免除所有硬體等待。',

    'err.call': '`P1` 呼叫 `read(fd, buf, 4096)` 讀取區塊 `{blk}`，觸發系統呼叫進入 `sys_read()`。',
    'err.lookup':
      '第 1 次模式切換（`User → Kernel`）：區塊 `{blk}` 未命中 page cache，核心配置 frame 與 `io_req_t` 後將請求送往驅動程式。',
    'err.driver':
      '驅動程式將目的 frame 映射給 DMA 使用，並透過 MMIO 寫入控制器命令暫存器啟動讀取（`BUSY`）。',
    'err.block':
      '`P1` 在 `req.wait_q` 阻塞睡眠（`BLOCKED`）；第 1 次 context switch 與第 2 次模式切換讓 `P2` 在使用者空間接手執行。',
    'err.fault':
      '裝置讀取區塊 `{blk}` 時偵測到無法更正的 ECC 媒體錯誤（`Ctrl: ERR`），中止 DMA 傳輸並準備發出中斷回報故障。',
    'err.irq':
      '控制器發出 `IRQ 14`。第 3 次模式切換進入 `disk_isr()`：讀取 `DEV_STATUS & ERR_BIT` 記錄 `req->err = -EIO`（讀取狀態也同時向裝置確認中斷），再對中斷控制器送出 EOI。',
    'err.wakeup':
      'ISR 喚醒 `P1`，它先變成就緒，再由排程器切換過去（第 2 次 context switch；這一步把兩件事合在一起顯示），`P2` 因此回到 `READY`。`sys_read()` 檢查 `req.err != 0` 後直接跳過 `page_cache_insert()`，確保損毀資料不會進入快取。',
    'err.retErr':
      '`sys_read()` 不會覆寫 `P1` 的使用者緩衝區（CPU 複製：0），並沿系統呼叫返回路徑向上傳回 `-EIO`。',
    'err.return':
      '第 4 次模式切換（`Kernel → User`）：C 函式庫將核心回傳的 `-EIO` 寫入 `errno = EIO`，使 `read()` 回傳 `-1` 給 `P1`。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
