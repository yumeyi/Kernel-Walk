import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'While waiting for a blocking disk DMA (direct memory access) transfer to complete, what does the kernel do with the calling process and the CPU?',
      'zh-TW':
        '在阻塞式磁碟 DMA（direct memory access，直接記憶體存取）傳輸尚未完成期間，核心會如何處理發出請求的行程與 CPU？',
    },
    options: [
      {
        en: 'It spins inside `sys_read()` with interrupts disabled until the DMA transfer finishes',
        'zh-TW': '在 `sys_read()` 中關閉中斷自旋，直到 DMA 傳輸完成',
      },
      {
        en: 'It puts the process on a wait queue and switches the CPU to another ready process',
        'zh-TW': '把行程放進等待佇列，並把 CPU 切換給另一個就緒行程',
      },
      {
        en: 'It returns to user space at once; the data appears in the buffer later by itself',
        'zh-TW': '立刻返回使用者空間，資料稍後會自己出現在緩衝區',
      },
      {
        en: 'It keeps the process running in user mode and lets the scheduler preempt it if needed',
        'zh-TW': '讓行程繼續在使用者模式執行，必要時再由排程器搶占它',
      },
    ],
    answer: 1,
    explanation: {
      en: 'Blocking I/O puts the calling process (P1) on the request wait queue and switches to another runnable process (P2) while DMA transfers data over the memory bus in parallel.',
      'zh-TW':
        '阻塞式 I/O（blocking I/O）會將發出請求的行程（P1）掛到請求的等待佇列（wait queue）並切換成其他可執行行程（P2），讓 CPU 運算與匯流排（bus）上的 DMA 傳輸重疊進行。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'After the disk ISR (interrupt service routine) reads the status register and finds ERR_BIT set, why must the kernel skip the page-cache insertion?',
      'zh-TW':
        '為什麼磁碟 ISR（interrupt service routine，中斷處理常式）讀取狀態暫存器（register）並發現錯誤旗標後，核心必須跳過 page cache（分頁快取）登錄？',
    },
    options: [
      {
        en: 'Because the CPU registers are reset after an error, so the copy would use wrong addresses',
        'zh-TW': '因為發生錯誤後 CPU 暫存器會被重設，複製會用到錯誤的位址',
      },
      {
        en: 'Because the interrupt must be acknowledged before any page can enter the cache',
        'zh-TW': '因為必須先確認中斷，page 才能放進快取',
      },
      {
        en: 'A failed block cached as valid would serve bad data to every later read',
        'zh-TW': '失敗的區塊若被當成有效資料快取，之後每次讀取都會拿到錯誤資料',
      },
      {
        en: 'Because POSIX forbids caching a block before it has been read successfully twice',
        'zh-TW': '因為 POSIX 規定區塊必須成功讀取兩次之後才能快取',
      },
    ],
    answer: 2,
    explanation: {
      en: 'The ISR propagates `-EIO` in the request descriptor and wakes P1; `sys_read()` checks `req.err != 0`, skips `page_cache_insert()` and `copy_to_user()`, and returns `-EIO`, which the user sees as `-1` (`errno = EIO`).',
      'zh-TW':
        'ISR 在請求描述子標記 `-EIO` 並喚醒 P1；`sys_read()` 檢查 `req.err != 0` 後跳過快取登錄與使用者複製，直接往上回傳 `-EIO`；使用者看到的是 `-1`（`errno = EIO`）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In Linux and modern Unix-like kernels, what happens when a page-cache hit satisfies read(fd, buf, 4096)?',
      'zh-TW':
        '在 Linux 與現代類 Unix 核心中，當一次 read(fd, buf, 4096) 命中 page cache 時會發生什麼事？',
    },
    options: [
      {
        en: 'The kernel copies from the cached page and returns, without touching the driver or device',
        'zh-TW': '核心直接從快取 page 複製後返回，完全不經過驅動程式或裝置',
      },
      {
        en: 'The driver still checks the block on the device before the kernel copies it',
        'zh-TW': '驅動程式仍會先到裝置上檢查該區塊，核心才複製',
      },
      {
        en: 'The process still sleeps on the wait queue once, but for a shorter time',
        'zh-TW': '行程仍會在等待佇列上睡一次，只是時間比較短',
      },
      {
        en: 'No mode switch is needed, because user code reads the page-cache page directly',
        'zh-TW': '不需要模式切換，因為使用者程式可以直接讀取 page cache',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A cache hit still crosses User → Kernel and back (2 mode switches), but skips the driver, DMA, IRQ (interrupt request), wait queue, and context switches entirely.',
      'zh-TW':
        '快取命中（cache hit）仍需透過系統呼叫（system call）進出核心（共 2 次模式切換），但能完全省下驅動程式、DMA、IRQ（interrupt request，中斷請求）中斷與行程切換的成本。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the full blocking DMA cache-miss path (the “Cache miss + DMA + IRQ” example), where `P2` runs in user mode during the transfer, is interrupted by `IRQ 14`, and is preempted by `P1` when the interrupt returns, how many total user ↔ kernel mode switches occur from `read()` call to return?',
      'zh-TW':
        '在完整的阻塞式 DMA 快取未命中（cache miss）路徑（「快取未命中＋DMA＋IRQ」範例）中，等待期間 CPU 切換給使用者模式（user mode）的 `P2` 執行，之後被 `IRQ 14` 中斷，並在中斷返回時被 `P1` 搶占；從呼叫 `read()` 到最終返回，總共發生幾次 User ↔ Kernel 模式切換？',
    },
    answer: 4,
    explanation: {
      en: '4 transitions: (1) P1 trap User → Kernel, (2) switch to P2 Kernel → User, (3) IRQ 14 User → Kernel, and (4) `sysret` returning P1 Kernel → User.',
      'zh-TW':
        '共 4 次：（1）P1 發出系統呼叫 User → Kernel、（2）切到 P2 執行 Kernel → User、（3）裝置 IRQ 14 觸發中斷 User → Kernel，以及（4） `sysret` 讓 P1 返回 Kernel → User。',
    },
  },
];

export default quiz;
