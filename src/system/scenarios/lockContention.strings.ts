import { defineStrings } from '@/i18n/I18nProvider';

export const lockContentionStrings = defineStrings({
  en: {
    'scenario.lock-contention': 'Lock contention',
    'variant.futex': 'Mutex / futex (sleep)',
    'variant.spinlock': 'Spinlock (busy-wait)',
    'lc.prog.w1': 'worker T1',
    'lc.prog.w2': 'worker T2',
    'lc.lbl.futex': 'Futex / wait queue',
    'lc.ram.lock': 'Lock word',
    'lc.cell.locked': 'lock = 1 (T1)',
    'lc.cell.unlocked': 'lock = 0 (free)',
    'lc.cell.waiters': 'lock = 2 (wait)',
    'lc.cell.locked2': 'lock = 1 (T2)',
    'lc.cell.held2': 'lock = 2 (T2)',
    'lc.wait.mutex': 'futex wait queue (&lock)',
    'lc.obs.0':
      'Every futex call of the threads: FUTEX_WAIT when a thread has to sleep, FUTEX_WAKE when an unlock finds waiters. An uncontended mutex makes no system call at all.',
    'lc.obs.1':
      'Cache misses and context switches of the whole run: a sleeping lock costs switches, a spinning one costs CPU time and cache-line transfers.',
    'lc.obs.2':
      'Voluntary (cswch/s: the thread slept) and involuntary (nvcswch/s: it was preempted) context switches per second.',
    'lc.obs.3':
      'A summary of the system calls per thread: how many futex calls, and how long they took.',
    'lc.start.2':
      'Thread T1 (P1) holds the lock on CPU 0 inside its critical section. Thread T2 (P2) runs on CPU 1 and tries to take the same lock.',
    'lc.start.1':
      'Thread T1 (P1) took the lock, then was preempted inside its critical section, so thread T2 (P2) now runs on the single core and tries to take the same lock.',
    'lc.cas.2':
      'CPU 1 executes `LOCK CMPXCHG` (0 → 1) on the lock word. A locked instruction needs the cache line exclusively, so cache coherence moves the modified line from CPU 0 to CPU 1 over the interconnect and invalidates CPU 0’s copy. The CAS sees `1` and fails.',
    'lc.cas.1':
      'CPU 0 executes `LOCK CMPXCHG` (0 → 1) on the lock word in its cache. It sees `1` (held by T1) and fails.',
    'lc.futex.trap':
      'Slow path: T2 atomically exchanges `2` into the lock word to mark it contended (the old value `1` shows it is still held) and enters the kernel with `futex(&lock, FUTEX_WAIT, 2)`. There `futex_wait_setup()` checks that the lock word still holds `2` (otherwise the lock was freed meanwhile and T2 retries at once), and `futex_wait_queue()` puts T2 on the futex wait queue.',
    'lc.futex.sleep': 'T2 is marked Waiting, and the kernel calls `schedule()` to give up the CPU.',
    'lc.futex.run1.2':
      'CPU 1 goes idle while T2 sleeps. On CPU 0, T1 finishes the critical section and unlocks by atomically exchanging `0` into the lock word. The old value is `2`, so someone may be waiting: T1 calls `futex(&lock, FUTEX_WAKE, 1)`.',
    'lc.futex.run1.1':
      'With T2 asleep, CPU 0 runs T1 again. T1 finishes the critical section and unlocks by atomically exchanging `0` into the lock word. The old value is `2`, so someone may be waiting: T1 calls `futex(&lock, FUTEX_WAKE, 1)`.',
    'lc.futex.wake.1':
      'The kernel takes T2 off the futex wait queue and makes it Ready (`wake_up_q()`).',
    'lc.futex.wake.2':
      'The kernel takes T2 off the futex wait queue and makes it Ready (`wake_up_q()`). T2’s CPU is halted, so the kernel also sends it an inter-processor interrupt (IPI) to wake it up.',
    'lc.futex.acq.1':
      'The scheduler usually preempts T1 at once (it goes back to ready) and switches the only core to T2. T2 retries in user space: it exchanges `2` into the lock word once more, and the old value `0` means it now owns the mutex. It keeps `2` rather than `1` because other threads might still be asleep, so its own unlock will call FUTEX_WAKE once more, just in case.',
    'lc.futex.acq':
      'T2 runs again and retries in user space: it exchanges `2` into the lock word once more, and the old value `0` means it now owns the mutex. It keeps `2` rather than `1` because other threads might still be asleep, so its own unlock will call FUTEX_WAKE once more, just in case.',
    'lc.spin.fail.2':
      'CPU 1 runs a spinlock: `LOCK XCHG` pulls the line over from CPU 0 (CPU 0’s copy becomes invalid) and reads `1`. Instead of sleeping, T2 retries in a tight loop and keeps CPU 1 busy; the step’s time covers that first transfer (about 45 ns, as in the futex case) plus a few rounds of spinning. (Real spinlocks retry with a plain read until the word looks free, so the line can stay shared meanwhile.)',
    'lc.spin.fail.1':
      'Single-core hazard: T2 spins in a tight `LOCK XCHG` loop on CPU 0. T1, which holds the lock, cannot run while T2 has the only core, so T2 burns its whole time slice until the timer interrupt lets the scheduler switch to T1.',
    'lc.spin.unlock.2':
      'On CPU 0, T1 finishes its critical section and stores `0` to the lock word. The store needs the line exclusively, so coherence brings it back from CPU 1 and invalidates CPU 1’s copy. The new value sits in CPU 0’s cache; RAM is updated only when the line is written back.',
    'lc.spin.unlock.1':
      'Now T1 runs on CPU 0. It finishes its critical section and releases the lock with a plain store of `0`. T2 can only retry when the scheduler runs it again.',
    'lc.spin.win':
      'On the next `LOCK XCHG`, T2 reads `0` and atomically swaps in `1`: it owns the lock without a system call or a sleep.',
    'lc.spin.win.1':
      'T1 keeps the CPU after unlocking; only at the next timer interrupt does the scheduler switch back to T2. On its next `LOCK XCHG`, T2 reads `0` and atomically swaps in `1`, taking the lock without a system call, but only after waiting a whole tick.',
    'lc.done': 'T2 now holds the lock and runs its critical section.',
  },
  'zh-TW': {
    'scenario.lock-contention': '鎖競爭',
    'variant.futex': '互斥鎖／futex（睡眠等待）',
    'variant.spinlock': '自旋鎖（忙碌等待）',
    'lc.prog.w1': '工作執行緒 T1',
    'lc.prog.w2': '工作執行緒 T2',
    'lc.lbl.futex': 'Futex／等待佇列',
    'lc.ram.lock': '鎖定字組',
    'lc.cell.locked': 'lock = 1（T1）',
    'lc.cell.unlocked': 'lock = 0（空閒）',
    'lc.cell.waiters': 'lock = 2（等待）',
    'lc.cell.locked2': 'lock = 1（T2）',
    'lc.cell.held2': 'lock = 2（T2）',
    'lc.wait.mutex': 'futex 等待佇列（&lock）',
    'lc.obs.0':
      '列出執行緒的每一個 futex 呼叫：要睡眠時是 FUTEX_WAIT，解鎖時發現有等待者才是 FUTEX_WAKE。沒有競爭的互斥鎖完全不做系統呼叫。',
    'lc.obs.1':
      '整次執行的快取未命中與 context switch 次數：睡眠型的鎖花在切換上，自旋型的鎖花在 CPU 時間與 cache line 搬移上。',
    'lc.obs.2':
      '每秒的自願（cswch/s：執行緒自己睡了）與非自願（nvcswch/s：被搶占）context switch 次數。',
    'lc.obs.3': '每個執行緒的系統呼叫摘要：做了幾次 futex 呼叫、各花多少時間。',
    'lc.start.2':
      '執行緒 T1（P1）在 CPU 0 上持有這把鎖並處於臨界區；同時執行緒 T2（P2）在 CPU 1 執行，想取得同一把鎖。',
    'lc.start.1':
      '執行緒 T1（P1）取得鎖後，在臨界區裡被搶占，現在由執行緒 T2（P2）在單一 CPU 核心上執行，想取得同一把鎖。',
    'lc.cas.2':
      'CPU 1 對鎖定字組執行 `LOCK CMPXCHG`（0 → 1）。帶 LOCK 的指令必須獨占該 cache line，所以快取一致性協定經由互連把修改過的 cache line 從 CPU 0 移到 CPU 1，並讓 CPU 0 的副本失效。CAS 讀到 `1`，搶鎖失敗。',
    'lc.cas.1':
      'CPU 0 對快取中的鎖定字組執行 `LOCK CMPXCHG`（0 → 1），看到值為 `1`（由 T1 持有），搶鎖失敗。',
    'lc.futex.trap':
      '慢速路徑：T2 以原子交換把 `2` 寫入鎖定字組，標示「有人在等」（換出的舊值 `1` 表示鎖仍被持有），接著以 `futex(&lock, FUTEX_WAIT, 2)` 進入核心。在核心裡，`futex_wait_setup()` 確認鎖定字組仍是 `2`（若已變動，代表鎖剛被釋放，T2 會立刻重試），接著 `futex_wait_queue()` 把 T2 放進 futex 等待佇列。',
    'lc.futex.sleep': 'T2 被標為等待中，核心呼叫 `schedule()` 讓出 CPU。',
    'lc.futex.run1.2':
      'T2 睡眠期間 CPU 1 進入閒置。CPU 0 上的 T1 離開臨界區，以原子交換把 `0` 寫入鎖定字組來解鎖。換出的舊值是 `2`，表示可能有人在等，所以 T1 呼叫 `futex(&lock, FUTEX_WAKE, 1)`。',
    'lc.futex.run1.1':
      'T2 睡了之後，CPU 0 再度執行 T1。T1 離開臨界區，以原子交換把 `0` 寫入鎖定字組來解鎖。換出的舊值是 `2`，表示可能有人在等，所以 T1 呼叫 `futex(&lock, FUTEX_WAKE, 1)`。',
    'lc.futex.wake.1': '核心把 T2 從 futex 等待佇列取出，讓它變成就緒（`wake_up_q()`）。',
    'lc.futex.wake.2':
      '核心把 T2 從 futex 等待佇列取出，讓它變成就緒（`wake_up_q()`）。T2 所在的 CPU 正在暫停，所以核心還要送出處理器間中斷（IPI，inter-processor interrupt）把它喚醒。',
    'lc.futex.acq.1':
      '排程器通常會立刻搶占 T1（它回到就緒），把唯一的 CPU 核心切給 T2。T2 在使用者空間重試：再把 `2` 交換進鎖定字組，換出的舊值是 `0`，表示它現在擁有這把鎖。它寫 `2` 而不是 `1`，因為可能還有其他執行緒在睡；代價是它解鎖時會保險起見再呼叫一次 FUTEX_WAKE。',
    'lc.futex.acq':
      'T2 再次執行，在使用者空間重試：再把 `2` 交換進鎖定字組，換出的舊值是 `0`，表示它現在擁有這把鎖。它寫 `2` 而不是 `1`，因為可能還有其他執行緒在睡；代價是它解鎖時會保險起見再呼叫一次 FUTEX_WAKE。',
    'lc.spin.fail.2':
      'CPU 1 使用自旋鎖：`LOCK XCHG` 把 cache line 從 CPU 0 拉過來（CPU 0 的副本失效），讀到 `1`。T2 不睡眠，而是在緊密迴圈裡不斷重試，讓 CPU 1 一直忙著；這一步的時間包含第一次轉移（約 45 ns，與 futex 情境相同）以及之後幾輪自旋。（實際的自旋鎖會先用一般讀取等到值看起來是空閒才再交換，等待期間 cache line 可以維持共享狀態。）',
    'lc.spin.fail.1':
      '單核心陷阱：T2 在 CPU 0 上以 `LOCK XCHG` 緊密自旋。持有鎖的 T1 在 T2 占用唯一的 CPU 核心時根本無法執行，所以 T2 白白燒完整個時間配額，直到計時器中斷讓排程器切換到 T1。',
    'lc.spin.unlock.2':
      'CPU 0 上的 T1 離開臨界區，把 `0` 存入鎖定字組。寫入必須獨占 cache line，所以一致性協定把它從 CPU 1 取回，並讓 CPU 1 的副本失效。新值留在 CPU 0 的快取裡，要等 cache line 寫回時 RAM 才會更新。',
    'lc.spin.unlock.1':
      '現在 CPU 0 執行 T1。T1 完成臨界區，用一般的寫入把 `0` 存入鎖定字組來釋放鎖。T2 要等排程器再次執行它才能重試。',
    'lc.spin.win':
      '下一次 `LOCK XCHG` 時，T2 讀到 `0` 並以原子交換寫入 `1`：不需系統呼叫、也不必睡眠就取得了鎖。',
    'lc.spin.win.1':
      'T1 解鎖後繼續使用 CPU，直到下一次計時器中斷，排程器才切回 T2。T2 的下一次 `LOCK XCHG` 讀到 `0` 並以原子交換寫入 `1`：不需系統呼叫就取得了鎖，但已經多等了一整個 tick。',
    'lc.done': '現在 T2 持有這把鎖，執行它的臨界區。',
  },
});
