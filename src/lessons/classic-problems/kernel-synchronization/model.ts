import type { Localized } from '@/i18n/locales';

export type MechId = 'spinlock' | 'futex' | 'rcu' | 'windows';
export const MECHS: readonly MechId[] = ['spinlock', 'futex', 'rcu', 'windows'];

export type Space = 'user' | 'kernel';

export interface Part {
  /** Also the code mark that is highlighted when this part is selected. */
  id: string;
  space: Space;
  name: Localized;
  /** One-line caption drawn inside the box. */
  sub: Localized;
  what: Localized;
  pitfall: Localized;
}

/** Each mechanism is a short flow of four stages the learner can click through. */
export const PARTS: Record<MechId, Part[]> = {
  spinlock: [
    {
      id: 'sl-disable',
      space: 'kernel',
      name: { en: 'Disable preemption', 'zh-TW': '關閉搶占' },
      sub: { en: 'preempt_disable()', 'zh-TW': 'preempt_disable()' },
      what: {
        en: '`spin_lock()` first raises the preemption counter of this CPU (on kernels without PREEMPT_RT), so the scheduler will not switch the lock holder out. `spin_lock_irqsave()` also masks local interrupts and remembers the old flags.',
        'zh-TW':
          '`spin_lock()` 先增加本 CPU 的搶占計數（未啟用 PREEMPT_RT 的核心），讓排程器不會把持鎖者換下去。`spin_lock_irqsave()` 還會遮蔽本機中斷，並記住原本的旗標。',
      },
      pitfall: {
        en: 'If a lock is also taken in an interrupt handler, every process-context user must disable local interrupts too — otherwise the handler can interrupt the holder on the same CPU and spin forever.',
        'zh-TW':
          '如果鎖也會在 ISR 裡取得，所有行程情境的使用者都必須一併關閉本機中斷，否則 ISR 會打斷同一個 CPU 上的持鎖者，然後永遠自旋。',
      },
    },
    {
      id: 'sl-acquire',
      space: 'kernel',
      name: { en: 'Acquire (spin)', 'zh-TW': '取得（自旋）' },
      sub: { en: 'atomic + busy wait', 'zh-TW': '原子操作＋忙碌等待' },
      what: {
        en: 'An atomic instruction tries to take the lock word. If another CPU holds it, this CPU busy-waits. Since Linux 4.2 (x86) the lock is a queued spinlock: waiters line up in FIFO order; the waiter at the head spins on the lock word and the others each spin on their own per-CPU queue node, so the lock is fair and the shared cache line is not hammered.',
        'zh-TW':
          '以原子指令嘗試取得鎖。若別的 CPU 持有，本 CPU 就忙碌等待。Linux 4.2 起（x86）採用排隊自旋鎖：等待者依先進先出排隊；排在最前面的在鎖字組上自旋，其餘各自在自己的 per-CPU 佇列節點上自旋，既公平，也不會讓共享的 cache line 被反覆爭搶。',
      },
      pitfall: {
        en: 'On a single-CPU kernel there is nobody to release the lock while you spin, so the lock compiles down to just the preemption/interrupt control.',
        'zh-TW':
          '在單一 CPU 的核心上，自旋時不會有別人來釋放鎖，所以鎖在編譯後只剩下搶占／中斷的控制。',
      },
    },
    {
      id: 'sl-critical',
      space: 'kernel',
      name: { en: 'Critical section', 'zh-TW': '臨界區' },
      sub: { en: 'short, never sleeps', 'zh-TW': '要短，絕不睡眠' },
      what: {
        en: 'The protected work must be short and must not sleep: no `kmalloc(GFP_KERNEL)`, no `copy_from_user()` that can fault, no mutex. Sleeping would let another task run on this CPU and then spin on a lock that the sleeper can never release.',
        'zh-TW':
          '受保護的工作必須短，而且不可睡眠：不能呼叫 `kmalloc(GFP_KERNEL)`、可能發生 page fault（分頁錯誤）的 `copy_from_user()`，也不能取得互斥鎖。睡眠會讓別的工作在這個 CPU 上跑，再去自旋等一把睡眠者永遠無法釋放的鎖。',
      },
      pitfall: {
        en: 'Debug kernels detect "sleeping function called from invalid context" — the message you get for exactly this mistake.',
        'zh-TW':
          '除錯用核心會印出「sleeping function called from invalid context」，正是這種錯誤的訊息。',
      },
    },
    {
      id: 'sl-release',
      space: 'kernel',
      name: { en: 'Release & re-enable', 'zh-TW': '釋放並恢復' },
      sub: { en: 'unlock, preempt_enable()', 'zh-TW': '解鎖、preempt_enable()' },
      what: {
        en: '`spin_unlock()` releases the lock word (the next queued waiter then takes it), `spin_unlock_irqrestore()` restores the saved interrupt state, and finally the preemption counter is lowered. If a reschedule was requested while preemption was off, it happens here.',
        'zh-TW':
          '`spin_unlock()` 釋放鎖（接著由佇列中的下一個等待者取得），`spin_unlock_irqrestore()` 恢復先前儲存的中斷狀態，最後才降低搶占計數。若關閉搶占期間有人要求重新排程，就在這時發生。',
      },
      pitfall: {
        en: 'On PREEMPT_RT kernels (mainline since Linux 6.12) `spinlock_t` becomes a sleeping lock; only `raw_spinlock_t` keeps the spinning behavior described here.',
        'zh-TW':
          '在 PREEMPT_RT 核心（Linux 6.12 起併入主線）中，`spinlock_t` 會變成可睡眠的鎖；只有 `raw_spinlock_t` 保有此處描述的自旋行為。',
      },
    },
  ],
  futex: [
    {
      id: 'fx-fast',
      space: 'user',
      name: { en: 'Fast path', 'zh-TW': '快速路徑' },
      sub: { en: 'CAS 0 → 1, no syscall', 'zh-TW': 'CAS 0 → 1，不用系統呼叫' },
      what: {
        en: 'The lock is just an integer in user memory (0 free, 1 locked, 2 locked with waiters). `pthread_mutex_lock` does one atomic compare-and-swap from 0 to 1. If it succeeds, the lock is taken without ever entering the kernel.',
        'zh-TW':
          '鎖只是使用者記憶體中的一個整數（0 = 空閒、1 = 已鎖、2 = 已鎖且有人在等）。`pthread_mutex_lock` 做一次由 0 改成 1 的原子比較並交換；成功就取得鎖，完全不必進入核心。',
      },
      pitfall: {
        en: 'This is why an uncontended mutex costs a few nanoseconds, not the hundreds of nanoseconds or more of a system call plus any sleep and reschedule.',
        'zh-TW':
          '因此沒有競爭時，互斥鎖只要幾奈秒，而不是系統呼叫動輒數百奈秒以上、再加上可能的睡眠與重新排程的成本。',
      },
    },
    {
      id: 'fx-wait',
      space: 'user',
      name: { en: 'Contended: mark & wait', 'zh-TW': '競爭：標記並等待' },
      sub: { en: 'set 2, futex(WAIT, 2)', 'zh-TW': '設為 2，futex(WAIT, 2)' },
      what: {
        en: 'If the CAS fails, the waiter sets the word to 2 ("locked, someone is waiting") and calls `futex(addr, FUTEX_WAIT, 2)`: "put me to sleep, but only if the word still equals 2".',
        'zh-TW':
          'CAS 失敗時，等待者把值改成 2（「已鎖，有人在等」），再呼叫 `futex(addr, FUTEX_WAIT, 2)`：「若這個字仍等於 2，就讓我睡眠」。',
      },
      pitfall: {
        en: 'The value check is what prevents the lost-wakeup race: if the owner unlocked in between, the word is no longer 2 and the call returns immediately with `EAGAIN`.',
        'zh-TW':
          '這個值檢查可避免「喚醒遺失」的競爭：若持有者在這之間解了鎖，字就不再是 2，呼叫會立刻以 `EAGAIN` 返回。',
      },
    },
    {
      id: 'fx-queue',
      space: 'kernel',
      name: { en: 'Kernel wait queue', 'zh-TW': '核心等待佇列' },
      sub: { en: 'hash bucket, re-check, sleep', 'zh-TW': '雜湊桶、重新檢查、睡眠' },
      what: {
        en: 'The kernel hashes the address to a bucket, locks the bucket, re-reads the word and — if it still equals the expected value — queues the task and sleeps. The kernel never interprets the number; it only compares it and keeps a queue per address.',
        'zh-TW':
          '核心把位址雜湊到某個桶並鎖住該桶、重新讀取該字，若仍等於預期值，就把工作排入佇列並睡眠。核心從不解讀這個數字，只比較它，並為每個位址維護一個佇列。',
      },
      pitfall: {
        en: 'For shared futexes the kernel keys the queue by the underlying memory page and offset, not the virtual address, so the same word mapped at different addresses still works across processes (process-shared mutexes in shared memory).',
        'zh-TW':
          '共享的 futex 在核心裡以底層的記憶體 page（分頁）與偏移量作索引，而不是虛擬位址，所以同一個字即使映射在不同位址，也能跨行程使用（放在共享記憶體中的跨行程互斥鎖）。',
      },
    },
    {
      id: 'fx-wake',
      space: 'user',
      name: { en: 'Unlock & wake', 'zh-TW': '解鎖並喚醒' },
      sub: { en: 'swap to 0, futex(WAKE, 1)', 'zh-TW': '換成 0，futex(WAKE, 1)' },
      what: {
        en: '`pthread_mutex_unlock` atomically swaps the word to 0. If the old value was 1 nobody is waiting and no syscall is needed; if it was 2 it calls `futex(addr, FUTEX_WAKE, 1)` to wake one sleeper, which then retries the lock.',
        'zh-TW':
          '`pthread_mutex_unlock` 以原子操作把字換成 0。若舊值是 1，表示沒人在等，不需要系統呼叫；若是 2，就呼叫 `futex(addr, FUTEX_WAKE, 1)` 喚醒一個睡眠者，由它重新嘗試取鎖。',
      },
      pitfall: {
        en: 'The woken thread must set the word to 2 (not 1) when it retries, because other sleepers may still be queued behind it.',
        'zh-TW': '被喚醒的執行緒重試時要把字設成 2（而非 1），因為後面可能還有其他睡眠者在排隊。',
      },
    },
  ],
  rcu: [
    {
      id: 'rcu-read',
      space: 'kernel',
      name: { en: 'Read (no lock)', 'zh-TW': '讀取（不用鎖）' },
      sub: { en: 'rcu_read_lock()', 'zh-TW': 'rcu_read_lock()' },
      what: {
        en: 'A reader marks a read-side critical section and follows the pointer with `rcu_dereference()`. In a non-preemptible kernel this costs almost nothing at run time; readers never block, never write shared memory and never wait for a writer.',
        'zh-TW':
          '讀者標出讀取端臨界區，並用 `rcu_dereference()` 跟隨指標。在不可搶占的核心中，這在執行時期幾乎沒有成本；讀者不會阻塞、不寫入共享記憶體，也不必等寫者。',
      },
      pitfall: {
        en: 'A reader may not sleep inside the read-side section (except in the sleepable variant, SRCU), and must not use the pointer after `rcu_read_unlock()`.',
        'zh-TW':
          '讀者不可在讀取端臨界區內睡眠（可睡眠的 SRCU 變體除外），也不可在 `rcu_read_unlock()` 之後繼續使用該指標。',
      },
    },
    {
      id: 'rcu-publish',
      space: 'kernel',
      name: { en: 'Copy & publish', 'zh-TW': '複製並發布' },
      sub: { en: 'rcu_assign_pointer()', 'zh-TW': 'rcu_assign_pointer()' },
      what: {
        en: 'A writer builds a modified copy of the object, then publishes it with one pointer store (`rcu_assign_pointer`, which includes the release barrier). Readers see either the complete old version or the complete new one, never a mixture.',
        'zh-TW':
          '寫者先建立物件修改後的副本，再用一次指標寫入發布它（`rcu_assign_pointer`，內含釋放屏障）。讀者看到的不是完整的舊版本，就是完整的新版本，絕不會是兩者混合。',
      },
      pitfall: {
        en: 'Writers still need to exclude each other, usually with a mutex, because `synchronize_rcu()` sleeps; with a spinlock, wait for the grace period only after unlocking. RCU only removes the readers from the picture.',
        'zh-TW':
          '寫者之間仍須互斥，通常用互斥鎖，因為 `synchronize_rcu()` 會睡眠；若用自旋鎖，就要在解鎖之後才等待寬限期。RCU 只是把讀者排除在競爭之外。',
      },
    },
    {
      id: 'rcu-grace',
      space: 'kernel',
      name: { en: 'Grace period', 'zh-TW': '寬限期' },
      sub: { en: 'synchronize_rcu()', 'zh-TW': 'synchronize_rcu()' },
      what: {
        en: 'The old version may still be in use by readers that started before the swap. `synchronize_rcu()` waits until every CPU has passed through a quiescent state (in a non-preemptible kernel: a context switch, idle or user mode), which proves all those readers have finished.',
        'zh-TW':
          '舊版本可能仍被交換之前就開始的讀者使用。`synchronize_rcu()` 會等到每個 CPU 都經過一次靜止狀態（在不可搶占的核心中：context switch、閒置或使用者模式），這證明那些讀者都已結束。',
      },
      pitfall: {
        en: 'The writer pays for this wait (milliseconds); `call_rcu()` defers the cleanup to a callback instead of blocking the writer.',
        'zh-TW':
          '寫者要付出這段等待（毫秒等級）；`call_rcu()` 則把清理延後成 callback，不讓寫者阻塞。',
      },
    },
    {
      id: 'rcu-reclaim',
      space: 'kernel',
      name: { en: 'Reclaim', 'zh-TW': '回收' },
      sub: { en: 'kfree(old)', 'zh-TW': 'kfree(old)' },
      what: {
        en: 'After the grace period no reader can hold the old object, so it is safe to free it. Deferred reclamation like this is also one standard way (besides hazard pointers and epochs) to avoid the ABA and use-after-free hazards of lock-free structures.',
        'zh-TW':
          '寬限期結束後，沒有讀者還拿著舊物件，所以可以安全釋放。這種延遲回收，也是避免無鎖結構出現 ABA 與 use-after-free 問題的標準做法之一（另有 hazard pointer 與 epoch）。',
      },
      pitfall: {
        en: 'RCU suits read-mostly data (routing tables, the dentry cache, module lists); with frequent writers the copying and grace periods cost more than a reader–writer lock.',
        'zh-TW':
          'RCU 適合以讀為主的資料（路由表、dentry 快取、模組串列）；寫入頻繁時，複製與寬限期的成本會高過讀寫鎖。',
      },
    },
  ],
  windows: [
    {
      id: 'win-wait',
      space: 'kernel',
      name: { en: 'Wait on object', 'zh-TW': '等待物件' },
      sub: { en: 'WaitForSingleObject()', 'zh-TW': 'WaitForSingleObject()' },
      what: {
        en: 'A dispatcher object (event, mutex, semaphore, timer, thread, process…) is always in one of two states: signaled or nonsignaled. A thread that waits on a nonsignaled object moves to the waiting state and is put on the object’s wait list.',
        'zh-TW':
          '派送器物件（事件、互斥鎖、號誌、計時器、執行緒、行程等）永遠處於「已發訊號」或「未發訊號」兩種狀態之一。等待未發訊號物件的執行緒會進入等待狀態，並被放進該物件的等待串列。',
      },
      pitfall: {
        en: 'The same wait call works on every object type, and `WaitForMultipleObjects` can wait for any or all of several objects.',
        'zh-TW':
          '同一個等待呼叫適用於所有物件類型，`WaitForMultipleObjects` 還能等候多個物件中的任一個或全部。',
      },
    },
    {
      id: 'win-signal',
      space: 'kernel',
      name: { en: 'Signal', 'zh-TW': '發出訊號' },
      sub: { en: 'SetEvent / ReleaseMutex', 'zh-TW': 'SetEvent / ReleaseMutex' },
      what: {
        en: 'Another thread (or the kernel, for a timer or a terminating thread) changes the object to signaled: `SetEvent`, `ReleaseMutex`, `ReleaseSemaphore`, timer expiry, thread exit.',
        'zh-TW':
          '另一個執行緒（或核心，例如計時器到期、執行緒結束）把物件改成已發訊號：`SetEvent`、`ReleaseMutex`、`ReleaseSemaphore`、計時器到期、執行緒結束。',
      },
      pitfall: {
        en: 'Signaled does not mean "granted": what happens next depends on the object type.',
        'zh-TW': '「已發訊號」不代表「已授權」，接下來怎麼處理要看物件的類型。',
      },
    },
    {
      id: 'win-release',
      space: 'kernel',
      name: { en: 'Release waiters', 'zh-TW': '釋放等待者' },
      sub: { en: 'depends on object type', 'zh-TW': '依物件類型而定' },
      what: {
        en: 'A mutex object releases one waiter and becomes nonsignaled again because that waiter now owns it. An auto-reset (synchronization) event releases one waiter; a manual-reset (notification) event releases all waiters and stays signaled until reset.',
        'zh-TW':
          '互斥鎖物件只釋放一個等待者，並重新變成未發訊號，因為該等待者已成為擁有者。自動重設（同步）事件釋放一個等待者；手動重設（通知）事件釋放所有等待者，並保持已發訊號直到被重設。',
      },
      pitfall: {
        en: 'A mutex object records its owner and is recursive; a semaphore object has a count instead and no owner.',
        'zh-TW': '互斥鎖物件會記錄擁有者且可遞迴取得；號誌物件則只有計數，沒有擁有者。',
      },
    },
    {
      id: 'win-spin',
      space: 'kernel',
      name: { en: 'Inside the kernel', 'zh-TW': '核心內部' },
      sub: { en: 'IRQL + spin locks', 'zh-TW': 'IRQL ＋ 自旋鎖' },
      what: {
        en: 'The dispatcher database itself is protected by kernel spin locks. A kernel spin lock raises the processor’s interrupt request level (IRQL) to DISPATCH_LEVEL (2), where the scheduler cannot preempt the thread, then spins on multiprocessors. User-mode `CRITICAL_SECTION` can be set to spin briefly before it blocks in the kernel.',
        'zh-TW':
          '派送器資料庫本身由核心自旋鎖保護。核心自旋鎖把處理器的 IRQL（interrupt request level，中斷要求層級）提升到 DISPATCH_LEVEL（2），排程器在此層級無法搶占該執行緒，然後在多處理器上自旋。使用者模式的 `CRITICAL_SECTION` 則可以設定成先短暫自旋，再進入核心阻塞。',
      },
      pitfall: {
        en: 'Code running at DISPATCH_LEVEL or above may not block on dispatcher objects or touch pageable memory — the same “never sleep while spinning” rule as in Linux.',
        'zh-TW':
          '在 DISPATCH_LEVEL 或更高層級執行的程式碼，不可阻塞在派送器物件上，也不可存取可 paging（分頁）的記憶體，這與 Linux「自旋時絕不睡眠」是同一條規則。',
      },
    },
  ],
};

export type ContextId =
  'hardirq' | 'softirq' | 'process-short' | 'process-long' | 'read-mostly' | 'user';
export const CONTEXTS: readonly ContextId[] = [
  'hardirq',
  'softirq',
  'process-short',
  'process-long',
  'read-mostly',
  'user',
];

export interface Advice {
  tool: Localized;
  /** Which mechanism tab explains it best. */
  mech: MechId | null;
  why: Localized;
  avoid: Localized;
}

export const ADVICE: Record<ContextId, Advice> = {
  hardirq: {
    tool: {
      en: '`spin_lock()` in the handler; `spin_lock_irqsave()` on the process side',
      'zh-TW': '處理常式內用 `spin_lock()`；行程端用 `spin_lock_irqsave()`',
    },
    mech: 'spinlock',
    why: {
      en: 'A hard interrupt handler cannot sleep, so only spinning locks are allowed. Local interrupts must be masked wherever the same lock is used in process context.',
      'zh-TW':
        '硬體 ISR 不能睡眠，所以只能用自旋鎖；凡是在行程情境也會使用同一把鎖的地方，都要遮蔽本機中斷。',
    },
    avoid: {
      en: 'Mutexes, semaphores, `kmalloc(GFP_KERNEL)` — anything that may sleep.',
      'zh-TW': '互斥鎖、號誌、`kmalloc(GFP_KERNEL)`，任何可能睡眠的東西。',
    },
  },
  softirq: {
    tool: { en: '`spin_lock()` / `spin_lock_bh()`', 'zh-TW': '`spin_lock()`／`spin_lock_bh()`' },
    mech: 'spinlock',
    why: {
      en: 'Softirqs and tasklets cannot sleep either. Process-context code that shares data with them uses `spin_lock_bh()`, which disables bottom-half processing on the local CPU.',
      'zh-TW':
        '軟中斷與 tasklet 同樣不能睡眠。與它們共享資料的行程情境程式碼要用 `spin_lock_bh()`，它會關閉本機 CPU 的下半部處理。',
    },
    avoid: {
      en: 'Sleeping locks, and plain `spin_lock()` in process context if a softirq takes the same lock.',
      'zh-TW': '會睡眠的鎖；以及當軟中斷也取同一把鎖時，行程情境裡用純 `spin_lock()`。',
    },
  },
  'process-short': {
    tool: { en: '`spin_lock()`', 'zh-TW': '`spin_lock()`' },
    mech: 'spinlock',
    why: {
      en: 'A few instructions guarding a counter or a list head: spinning costs less than two context switches (see the break-even in Mutex Locks and Spinlocks).',
      'zh-TW':
        '只有幾個指令的計數器或串列頭保護：自旋比兩次 context switch 便宜（見〈互斥鎖與自旋鎖〉的損益平衡點）。',
    },
    avoid: {
      en: 'Calling anything that can sleep or take long while the lock is held.',
      'zh-TW': '持鎖期間呼叫任何可能睡眠或耗時很久的函式。',
    },
  },
  'process-long': {
    tool: { en: '`mutex_lock()` (or a semaphore)', 'zh-TW': '`mutex_lock()`（或號誌）' },
    mech: null,
    why: {
      en: 'The section may sleep (allocate memory, do I/O, copy from user space) or take long. A sleeping mutex lets the CPU run something else; it also spins optimistically while the owner is running.',
      'zh-TW':
        '臨界區可能睡眠（配置記憶體、做 I/O、從使用者空間複製）或耗時很久。睡眠式互斥鎖讓 CPU 去做別的事；當持有者正在執行時，它也會先樂觀地自旋一下。',
    },
    avoid: {
      en: 'Using it from interrupt context, or releasing it from a different task than the one that took it.',
      'zh-TW': '在中斷情境使用，或由不是取得者的另一個工作來釋放。',
    },
  },
  'read-mostly': {
    tool: { en: 'RCU (`rcu_read_lock()`)', 'zh-TW': 'RCU（`rcu_read_lock()`）' },
    mech: 'rcu',
    why: {
      en: 'Many readers, rare writers, and readers can tolerate seeing the previous version for a moment: readers pay nothing, writers copy and wait for a grace period.',
      'zh-TW':
        '讀者多、寫者少，而且讀者能容忍短暫看到前一個版本：讀者零成本，寫者負責複製並等待寬限期。',
    },
    avoid: {
      en: 'Write-heavy data, or readers that must always see the very latest value.',
      'zh-TW': '寫入頻繁的資料，或讀者必須永遠看到最新值的情況。',
    },
  },
  user: {
    tool: {
      en: '`pthread_mutex_lock()` (futex-based)',
      'zh-TW': '`pthread_mutex_lock()`（以 futex 實作）',
    },
    mech: 'futex',
    why: {
      en: 'A user thread can be preempted while it holds a lock, so long spinning would only burn CPU for a holder that is not running: it tries an atomic fast path and lets the kernel sleep the thread only when the lock is contended.',
      'zh-TW':
        '使用者執行緒持鎖時可能被搶占，長時間自旋只會為了一個沒在執行的持有者白白耗費 CPU：所以先試原子操作的快速路徑，只有發生競爭時才請核心讓執行緒睡眠。',
    },
    avoid: {
      en: 'Hand-written spin loops on a plain `int` without atomics or a futex fallback.',
      'zh-TW': '在一般 `int` 上自己寫、沒有原子操作也沒有 futex 後援的自旋迴圈。',
    },
  },
};
