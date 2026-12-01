import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'scenario.label': 'Issue',
    'scenario.fork': 'fork() and exec()',
    'scenario.async': 'Asynchronous cancel',
    'scenario.deferred': 'Deferred cancel',
    'scenario.signal': 'Signals',
    'scenario.tls': 'Thread-local storage',
    'phase.title': 'Stages',
    'phase.setup': 'Set-up',
    'phase.event': 'The event',
    'phase.consequence': 'Consequence',
    'phase.takeaway': 'Takeaway',
    'proc.title': 'Process {n}',
    'proc.shared': 'Shared by all threads',
    'thread.running': 'running',
    'thread.blocked': 'blocked',
    'thread.dead': 'terminated',
    'thread.absent': 'does not exist here',
    'thread.vars': 'own copy',
    'out.title': 'Output',
    'out.empty': '(nothing printed yet)',
    'badge.holdsLock': 'holds mutex m',
    'badge.risky': 'only async-signal-safe calls allowed',
    'badge.newImage': 'running a new program',
    'badge.async': 'async cancel type',
    'badge.deferred': 'deferred cancel type',
    'badge.cancelPending': 'cancel pending',
    'badge.joining': 'in pthread_join',
    'badge.waitsForever': 'waits forever for the lock',
    'badge.blocked': 'SIGUSR1 blocked',
    'badge.accepts': 'SIGUSR1 unblocked',
    'badge.ranHandler': 'ran the handler',
    'badge.pending': 'SIGUSR1 pending',
    'val.free': 'free',
    'val.heldByT1': 'held by T1',
    'val.lockedByT1': 'locked by T1',
    'val.lockedByT1Gone': 'locked by T1 (gone)',
    'fork.start':
      'A process with one thread (main). We will see what fork() does when a process has several threads.',
    'fork.create': 'main creates a second thread T1. Both threads share the process’s memory.',
    'fork.lock': 'T1 locks a mutex and starts a long critical section.',
    'fork.fork':
      'main calls fork(). The child, Process 2, gets a copy of the memory — but POSIX copies only the CALLING thread. T1 does not exist in the child, yet the child’s copy of the mutex is still locked by it.',
    'fork.hazard':
      'The child is now a one-thread process whose memory may be half-way through another thread’s work. If it calls malloc() or printf() it may wait forever for a lock nobody can release, so it should only call async-signal-safe functions until it calls exec.',
    'fork.exec':
      'The child calls exec(): the whole program image is replaced. The calling thread continues as the only thread of the new program. Locks and half-finished state vanish with the old image, so fork-then-exec is the safe pattern.',
    'fork.end':
      'The child exits and the parent’s wait() returns; the parent still has both threads. (Some systems offer a fork that duplicates all threads, but POSIX fork() does not.)',
    'async.start':
      'A shared account with a + b = 200 and a mutex. A worker thread will move money from a to b; main will cancel it.',
    'async.type':
      'The worker T1 sets its cancellation type to ASYNCHRONOUS: it can be canceled at any instruction.',
    'async.lock': 'T1 locks the mutex.',
    'async.debit': 'T1 executes a −= 10. It is half-way through the transfer.',
    'async.cancel':
      'main calls pthread_cancel(T1). With asynchronous cancellation the thread is usually terminated on the spot — here between the debit and the credit.',
    'async.broken':
      'The invariant is broken: a + b = 190, ten units vanished. The credit line never ran.',
    'async.hang':
      'In this run T1 was cancelled while holding the mutex. It is still owned by a thread that no longer exists, so main’s next pthread_mutex_lock hangs forever (a real run hangs only when the cancel lands inside the locked region). Asynchronous cancellation is only safe for code that calls no library functions, such as a pure computation loop.',
    'deferred.start':
      'The same account, but this time the worker uses the default DEFERRED cancellation type.',
    'deferred.create':
      'main creates the worker T1. A cancellation request will only take effect at a cancellation point.',
    'deferred.lock': 'T1 locks the mutex.',
    'deferred.debit': 'T1 executes a −= 10.',
    'deferred.cancel':
      'main calls pthread_cancel(T1) and then pthread_join. The request is only recorded as pending; T1 keeps running.',
    'deferred.credit': 'T1 finishes the transfer: b += 10. The invariant a + b = 200 holds again.',
    'deferred.unlock': 'T1 releases the mutex.',
    'deferred.point':
      'At pthread_testcancel() — a cancellation point — T1 notices the pending request and terminates, with consistent data and no lock held. (Cleanup handlers, pthread_cleanup_push, run here too.)',
    'deferred.end':
      'pthread_join returns. Deferred cancellation lets the target reach a safe point first, so it is the default and the recommended type.',
    'signal.start':
      'A process installs a handler for SIGUSR1. A signal can be sent to the PROCESS (kill) or to one THREAD (pthread_kill).',
    'signal.mask': 'main blocks SIGUSR1 with pthread_sigmask. The signal mask is per thread.',
    'signal.create':
      'main creates T1 and T2. New threads INHERIT the creator’s mask, so both start with SIGUSR1 blocked.',
    'signal.unblock': 'T2 unblocks SIGUSR1. It is now the only thread that can receive it.',
    'signal.kill':
      'kill(getpid(), SIGUSR1) sends the signal to the process. The kernel delivers it to any one thread that does not block it — here only T2 — and T2 runs the handler.',
    'signal.tkill':
      'pthread_kill(T1, SIGUSR1) targets T1 specifically. T1 blocks the signal, so it stays pending in T1 until T1 unblocks it.',
    'signal.end':
      'Rules of thumb: a process-directed signal goes to one arbitrary unblocking thread; thread-directed signals (and synchronous ones such as SIGSEGV) go to the thread concerned. Many programs block signals in all threads but one and dedicate that thread to handling them.',
    'tls.start':
      'Two threads and two variables: shared_err (one copy for the process) and tls_err (declared thread-local: one copy per thread, like errno).',
    'tls.write1': 'T1 stores {n} in both variables: shared_err = {n}, T1’s own tls_err = {n}.',
    'tls.write2':
      'T2 stores {n} in both. shared_err is overwritten — T1 will never know — while T1’s tls_err is untouched.',
    'tls.read1':
      'T1 wakes up and reads: shared_err = 2 (T2’s value, not what T1 wrote!) but its own tls_err = 1.',
    'tls.read2': 'T2 reads shared_err = 2 and tls_err = 2.',
    'tls.end':
      'Without thread-local storage, errno would be a single global that threads overwrite — so errno is really a macro that resolves to the calling thread’s copy. Use TLS (_Thread_local, __thread, pthread_key_create) for per-thread state such as a transaction id.',
  },
  'zh-TW': {
    'scenario.label': '議題',
    'scenario.fork': 'fork() 與 exec()',
    'scenario.async': '非同步取消',
    'scenario.deferred': '延遲取消',
    'scenario.signal': '訊號',
    'scenario.tls': '執行緒區域儲存',
    'phase.title': '階段',
    'phase.setup': '準備',
    'phase.event': '事件',
    'phase.consequence': '後果',
    'phase.takeaway': '重點',
    'proc.title': '行程 {n}',
    'proc.shared': '所有執行緒共用',
    'thread.running': '執行中',
    'thread.blocked': '阻塞',
    'thread.dead': '已終止',
    'thread.absent': '這裡不存在',
    'thread.vars': '自己的副本',
    'out.title': '輸出',
    'out.empty': '（還沒有輸出）',
    'badge.holdsLock': '持有 mutex m', // term-ok: mutex m is a variable label
    'badge.risky': '只能呼叫非同步訊號安全（async-signal-safe）的函式',
    'badge.newImage': '正在執行新程式',
    'badge.async': '非同步取消型態',
    'badge.deferred': '延遲取消型態',
    'badge.cancelPending': '取消請求待處理',
    'badge.joining': '在 pthread_join 中',
    'badge.waitsForever': '永遠等不到鎖',
    'badge.blocked': 'SIGUSR1 被阻擋',
    'badge.accepts': 'SIGUSR1 已解除阻擋',
    'badge.ranHandler': '執行了處理常式',
    'badge.pending': 'SIGUSR1 待處理',
    'val.free': '未上鎖',
    'val.heldByT1': '由 T1 持有',
    'val.lockedByT1': '由 T1 鎖定',
    'val.lockedByT1Gone': '由 T1 鎖定（該執行緒已消失）',
    'fork.start': '一個只有一個執行緒（main）的行程。我們來看行程有多個執行緒時，fork() 會怎麼做。',
    'fork.create': 'main 建立第二個執行緒 T1。兩個執行緒共用行程的記憶體。',
    'fork.lock': 'T1 鎖住一個互斥鎖，開始一段很長的臨界區。',
    'fork.fork':
      'main 呼叫 fork()。子行程（行程 2）得到記憶體的副本，但 POSIX 只複製「呼叫者」那個執行緒。T1 在子行程中不存在，子行程那份互斥鎖的副本卻仍然被它鎖著。',
    'fork.hazard':
      '子行程現在是只有一個執行緒的行程，它的記憶體可能停在另一個執行緒做到一半的狀態。如果它呼叫 malloc() 或 printf()，可能永遠等著沒有人能釋放的鎖，所以在呼叫 exec 之前只能呼叫非同步訊號安全函式。',
    'fork.exec':
      '子行程呼叫 exec()：整個程式映像被取代，呼叫的執行緒成為新程式唯一的執行緒繼續執行。鎖與做到一半的狀態隨舊映像一起消失，所以 fork 之後立刻 exec 是安全的模式。',
    'fork.end':
      '子行程結束，父行程的 wait() 返回；父行程仍然有兩個執行緒。（有些系統提供會複製所有執行緒的 fork，但 POSIX 的 fork() 不是這樣。）',
    'async.start':
      '一個共用帳戶，a + b = 200，並有一個互斥鎖。工作執行緒要把錢從 a 轉到 b；main 會取消它。',
    'async.type': '工作執行緒 T1 把取消型態設為「非同步」：它可以在任何一個指令被取消。',
    'async.lock': 'T1 鎖住互斥鎖。',
    'async.debit': 'T1 執行 a −= 10。轉帳做到一半。',
    'async.cancel':
      'main 呼叫 pthread_cancel(T1)。使用非同步取消時，執行緒通常會當場被終止，這裡剛好卡在扣款與入帳之間。',
    'async.broken': '不變式被破壞：a + b = 190，少了 10 單位。入帳那一行從未執行。',
    'async.hang':
      '這次執行中，T1 在持有互斥鎖時被取消。互斥鎖仍然屬於一個已不存在的執行緒，所以 main 接下來的 pthread_mutex_lock 會永遠卡住（實際執行時，只有取消剛好落在加鎖區段內才會卡住）。非同步取消只適用於不呼叫函式庫函式的程式碼，例如純運算的迴圈。',
    'deferred.start': '同樣的帳戶，但這次工作執行緒使用預設的「延遲」取消型態。',
    'deferred.create': 'main 建立工作執行緒 T1。取消請求只會在取消點生效。',
    'deferred.lock': 'T1 鎖住互斥鎖。',
    'deferred.debit': 'T1 執行 a −= 10。',
    'deferred.cancel':
      'main 呼叫 pthread_cancel(T1)，接著呼叫 pthread_join。請求只是被記錄為待處理；T1 繼續執行。',
    'deferred.credit': 'T1 完成轉帳：b += 10。不變式 a + b = 200 又成立了。',
    'deferred.unlock': 'T1 釋放互斥鎖。',
    'deferred.point':
      '在 pthread_testcancel() 這個取消點，T1 發現有待處理的請求而終止，資料一致，也沒有持有任何鎖。（清理處理常式 pthread_cleanup_push 也在這時執行。）',
    'deferred.end':
      'pthread_join 返回。延遲取消讓目標先走到安全的點，所以它是預設且建議使用的型態。',
    'signal.start':
      '行程為 SIGUSR1 安裝了處理常式。訊號可以送給「行程」（kill），也可以送給「某一個執行緒」（pthread_kill）。',
    'signal.mask': 'main 以 pthread_sigmask 阻擋 SIGUSR1。訊號遮罩是每個執行緒各自一份。',
    'signal.create':
      'main 建立 T1 與 T2。新執行緒會「繼承」建立者的遮罩，所以兩者一開始都阻擋 SIGUSR1。',
    'signal.unblock': 'T2 解除對 SIGUSR1 的阻擋，現在它是唯一能接收這個訊號的執行緒。',
    'signal.kill':
      'kill(getpid(), SIGUSR1) 把訊號送給行程。核心會把它遞送給任何一個沒有阻擋它的執行緒，這裡只有 T2，於是 T2 執行處理常式。',
    'signal.tkill':
      'pthread_kill(T1, SIGUSR1) 明確指定 T1。T1 阻擋這個訊號，所以它在 T1 中保持待處理，直到 T1 解除阻擋。',
    'signal.end':
      '經驗法則：送給行程的訊號會交給任意一個沒有阻擋它的執行緒；送給執行緒的訊號（以及 SIGSEGV 等同步訊號）則交給相關的那個執行緒。許多程式會在除了一個之外的所有執行緒中阻擋訊號，讓那個執行緒專門處理訊號。',
    'tls.start':
      '兩個執行緒、兩個變數：shared_err（整個行程一份）與 tls_err（宣告為執行緒區域：每個執行緒一份，就像 errno）。',
    'tls.write1': 'T1 把 {n} 存進兩個變數：shared_err = {n}，T1 自己的 tls_err = {n}。',
    'tls.write2':
      'T2 也把 {n} 存進兩個變數。shared_err 被覆寫，T1 完全不知道；而 T1 的 tls_err 沒有被動到。',
    'tls.read1':
      'T1 醒來後讀取：shared_err = 2（是 T2 的值，不是 T1 寫的！），但自己的 tls_err = 1。',
    'tls.read2': 'T2 讀到 shared_err = 2 與 tls_err = 2。',
    'tls.end':
      '如果沒有執行緒區域儲存，errno 會是一個被各執行緒互相覆寫的全域變數，所以 errno 其實是一個會解析成呼叫者那份副本的巨集。每個執行緒自己的狀態（例如交易編號）請用 TLS（_Thread_local、__thread、pthread_key_create）。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
