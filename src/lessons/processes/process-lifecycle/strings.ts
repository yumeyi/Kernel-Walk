import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.loop':
      'One process (PID 100) runs a loop that calls fork() n = {n} times and then prints. Each fork() makes an almost identical copy of the caller; both continue from the same point, so the number of processes doubles with every iteration.',
    'init.loop.one':
      'One process (PID 100) runs a loop that calls fork() n = 1 time and then prints. Each fork() makes an almost identical copy of the caller; both continue from the same point, so the number of processes doubles with every iteration.',
    'init.execwait':
      'A tiny shell: it must run the program `ls` and wait for it. On UNIX this takes three system calls — fork() to create a process, exec() to load a new program in it, and wait() to collect the result.',
    'init.zombie':
      'The child will finish before the parent calls wait(). What does the OS do with a process that has ended, but whose parent has not yet asked for its result?',
    'init.orphan': 'The parent will exit while its child is still running. Who adopts the child?',
    'op.fork':
      'Process {p} calls fork(): the kernel creates process {c}, a copy with its own PID and (copy-on-write) its own address space. The child gets 0 from fork(), the parent gets {c}.',
    'op.exec':
      'Process {p} calls exec("{prog}"): its address space is replaced by the new program. The PID stays the same; the old code and data are gone and the program starts from its beginning.',
    'op.print': 'Process {p} prints “{text}”.',
    'op.waitReap':
      'Process {p} calls wait(): the child {c} has already ended, so the kernel returns its exit status ({status}) immediately and removes the zombie from the process table (the child is reaped).',
    'op.waitBlock':
      'Process {p} calls wait(), but its child is still running: the parent blocks (state waiting) until a child ends.',
    'op.waitNone': 'Process {p} calls wait() but has no children: it returns −1 with errno ECHILD.',
    'op.exitWake':
      'Process {p} calls exit({status}). Its parent {parent} is blocked in wait(), so it is woken at once, receives the status and the child’s entry is removed.',
    'op.exitInit':
      'Process {p} exits with status {status}. Its parent is init, which calls wait() continuously and reaps it immediately — no zombie remains.',
    'op.exitInitOrphans':
      'Process {p} exits. Its child {orphans} is still running and becomes an orphan: the kernel makes init (PID 1) its new parent. {p} itself is reaped by its own parent, the shell that started it (not drawn).',
    'op.exitZombie':
      'Process {p} exits with status {status}, but its parent {parent} has not called wait(). The kernel cannot forget the child yet — the parent may still want the status — so it keeps a small entry: a ZOMBIE (shown as Z in ps). Its address space is already freed; only that process-table entry (holding the exit status) remains.',
    'op.exitOrphan':
      'Process {p} exits with children still running ({orphans}): they are adopted by init.',
    'note.zombieStays':
      'The zombie stays until the parent waits. If a parent never calls wait() and keeps creating children, zombies accumulate until the process table is full.',
    'note.afterWait':
      'wait() returns in the parent: the child’s result has been collected. The parent continues after the child has finished — the classic shell behavior.',
    'step.end': 'Done. {n} processes besides init remain. Notice the PIDs and who the parents are.',
    'step.endLoop':
      'Every process has printed hello. Next each one would reap its children in the wait() loop and return; the simulation stops here, so {n} processes besides init are still shown. Notice the PIDs and who the parents are.',
    'step.endLoop.one':
      'The process has printed hello. It has no children to reap, so it would return next; the simulation stops here, so 1 process besides init is still shown.',
    'step.end.one':
      'Done. 1 process besides init remains. Notice the PIDs and who the parents are.',
    'step.end.none':
      'Done. Both processes have ended and were reaped, 101 by init and 100 by the shell that started it: no zombie is left, only init remains.',
    'scenario.label': 'Scenario',
    'scenario.loop': 'fork() in a loop',
    'scenario.execwait': 'fork + exec + wait',
    'scenario.zombie': 'Zombie process',
    'scenario.orphan': 'Orphan process',
    'in.loop': 'Loop count n',
    'tree.title': 'Process tree',
    'tree.state.running': 'running',
    'tree.state.waiting': 'in wait()',
    'tree.state.zombie': 'zombie (Z)',
    'tree.status': 'exit status {status}',
    'tree.prog': 'program: {p}',
    'tree.empty': '—',
    'out.title': 'Output',
    'out.empty': '(nothing printed yet)',
    'stat.procs': 'Processes (not counting init)',
    'stat.forks': 'fork() calls',
    'stat.expected': '2^n = {n}',
    'panel.compare': 'fork() facts',
    'facts.1':
      'On success fork() returns twice: 0 in the child, the child’s PID in the parent. On failure it returns −1 once, in the parent, and no child exists.',
    'facts.2':
      'The child gets a copy of the parent’s address space (copy-on-write, so it is cheap) and shares the open files; it then runs independently. Changes to variables are NOT seen by the other process.',
    'facts.3':
      'exec() replaces the program in the current process; it does not create a new one. fork() + exec() is how shells start programs.',
    'facts.4':
      'A terminated process stays a zombie until its parent calls wait(); an orphan (parent gone) is adopted by init (PID 1) or the nearest subreaper, which reaps it.',
    'facts.5':
      'Terminating a parent does not automatically terminate its children on UNIX/Linux (unlike some other systems’ cascading termination).',
    'facts.6': 'n forks in a loop create 2^n − 1 new processes, not n.',
  },
  'zh-TW': {
    'init.loop':
      '一個行程（PID 100）執行迴圈，呼叫 fork() n = {n} 次，然後印出一行。每次 fork() 都會產生呼叫者幾乎一模一樣的副本；兩者都從同一點繼續，所以每一輪迴圈行程數就加倍。',
    'init.execwait':
      '一個小小的 shell：它必須執行程式 `ls` 並等它結束。在 UNIX 上，這需要三個系統呼叫：fork() 建立行程、exec() 在其中載入新程式、wait() 取回結果。',
    'init.zombie':
      '子行程會在父行程呼叫 wait() 之前就結束。作業系統要怎麼處理一個已結束、但父行程還沒來要結果的行程？',
    'init.orphan': '父行程會在子行程還在執行時就結束。誰來收養子行程？',
    'op.fork':
      '行程 {p} 呼叫 fork()：核心建立行程 {c}，這是一個有自己 PID、並（以寫入時複製的方式）有自己位址空間的副本。子行程從 fork() 得到 0，父行程得到 {c}。',
    'op.exec':
      '行程 {p} 呼叫 exec("{prog}")：它的位址空間被新的程式取代。PID 不變；舊的程式碼與資料都不見了，新程式從頭開始執行。',
    'op.print': '行程 {p} 印出「{text}」。',
    'op.waitReap':
      '行程 {p} 呼叫 wait()：子行程 {c} 已經終止，所以核心立刻回傳它的結束狀態（{status}），並把殭屍行程從行程表移除（子行程被回收）。',
    'op.waitBlock':
      '行程 {p} 呼叫 wait()，但它的子行程還在執行：父行程阻塞（狀態為 waiting），直到有子行程結束。',
    'op.waitNone': '行程 {p} 呼叫 wait()，但它沒有子行程：回傳 −1，errno 為 ECHILD。',
    'op.exitWake':
      '行程 {p} 呼叫 exit({status})。它的父行程 {parent} 正阻塞在 wait() 中，所以立刻被喚醒、收到狀態，子行程的項目也被移除。',
    'op.exitInit':
      '行程 {p} 以狀態 {status} 結束。它的父行程是 init，init 會持續呼叫 wait()，所以立刻回收它，不會留下殭屍行程。',
    'op.exitInitOrphans':
      '行程 {p} 結束。它的子行程 {orphans} 仍在執行，成為孤兒行程：核心讓 init（PID 1）成為它新的父行程。{p} 本身則由啟動它的 shell（圖中未畫出）回收。',
    'op.exitZombie':
      '行程 {p} 以狀態 {status} 結束，但它的父行程 {parent} 還沒有呼叫 wait()。核心還不能忘掉這個子行程（父行程可能還想要它的狀態），所以保留一個小項目，這個行程成為殭屍行程（在 ps 中顯示為 Z）。它的位址空間已經釋放，只剩這個行程表項目（保存結束狀態）。',
    'op.exitOrphan': '行程 {p} 結束時還有子行程在執行（{orphans}）：它們被 init 收養。',
    'note.zombieStays':
      '殭屍行程會一直留到父行程呼叫 wait()。如果父行程從不呼叫 wait() 又不斷建立子行程，殭屍行程會不斷累積，直到行程表被填滿。',
    'note.afterWait':
      'wait() 在父行程中返回：子行程的結果已被取回。父行程在子行程結束之後才繼續，這就是經典的 shell 行為。',
    'step.end': '完成。除了 init 之外還剩 {n} 個行程。請注意 PID 與各自的父行程是誰。',
    'step.end.none':
      '完成。兩個行程都已結束並被回收：101 由 init 回收，100 由啟動它的 shell 回收。沒有留下殭屍行程，只剩 init。',
    'step.endLoop.one':
      '這個行程印出了 hello。它沒有子行程要回收，接下來會直接返回；模擬在這裡停止，所以畫面上除了 init 之外仍有 1 個行程。',
    'step.endLoop':
      '每個行程都印出了 hello。接下來它們會在 wait() 迴圈中回收各自的子行程並返回；模擬在這裡停止，所以畫面上除了 init 之外仍有 {n} 個行程。請注意 PID 與各自的父行程是誰。',
    'scenario.label': '情境',
    'scenario.loop': '迴圈中的 fork()',
    'scenario.execwait': 'fork + exec + wait',
    'scenario.zombie': '殭屍行程',
    'scenario.orphan': '孤兒行程',
    'in.loop': '迴圈次數 n',
    'tree.title': '行程樹',
    'tree.state.running': '執行中',
    'tree.state.waiting': '在 wait() 中',
    'tree.state.zombie': '殭屍行程（Z）',
    'tree.status': '結束狀態 {status}',
    'tree.prog': '程式：{p}',
    'tree.empty': '—',
    'out.title': '輸出',
    'out.empty': '（還沒有印出任何東西）',
    'stat.procs': '行程數（不含 init）',
    'stat.forks': 'fork() 呼叫數',
    'stat.expected': '2^n = {n}',
    'panel.compare': 'fork() 的重點',
    'facts.1':
      '成功時 fork() 回傳兩次：子行程得到 0，父行程得到子行程的 PID；失敗時只在父行程回傳一次 −1，也沒有子行程。',
    'facts.2':
      '子行程得到父行程位址空間的副本（寫入時複製，所以很便宜），並共用開啟的檔案；之後各自獨立執行。對變數的修改「不會」被另一個行程看到。',
    'facts.3':
      'exec() 取代目前行程中的程式；它不會建立新行程。fork() + exec() 就是 shell 啟動程式的方式。',
    'facts.4':
      '已終止的行程在父行程呼叫 wait() 之前會一直是殭屍行程；孤兒行程（父行程已不在）由 init（PID 1）或最近的 subreaper 收養並回收。',
    'facts.5':
      '在 UNIX／Linux 上，終止父行程不會自動終止它的子行程（和某些其他系統的連鎖終止不同）。',
    'facts.6': '迴圈中的 n 次 fork 會建立 2^n − 1 個新行程，而不是 n 個。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
