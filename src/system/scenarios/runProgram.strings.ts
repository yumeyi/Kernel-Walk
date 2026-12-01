/** Narration for the run-a-program scenario. */
export const runProgramStrings = {
  en: {
    'scenario.run-program': 'Run a program',
    'variant.shell': 'From a shell',
    'rp.cell.pcb1': 'bash',
    'rp.cell.pcb2': 'bash + child',
    'rp.cell.bash': 'bash',
    'rp.cell.bashOnly': 'bash only',
    'rp.cell.inCache': 'in page cache',
    'rp.cell.mapped': 'mapped',
    'rp.start.1':
      'You typed `./hello`. bash (P1) has read the command line and runs in user mode on CPU 0.',
    'rp.start.2':
      'You typed `./hello`. bash (P1) has read the command line and runs in user mode on CPU 0; CPU 1 is idle.',
    'rp.fork':
      'bash calls `fork()` to create a child process. The `syscall` instruction switches CPU 0 to kernel mode.',
    'rp.copy':
      'The kernel builds the child’s PCB with a copy of bash’s registers, open-file table and signal settings. The memory is not copied: parent and child share every page. The writable ones (heap, stack) are marked read-only in both, and copy-on-write copies such a page only if one of them writes to it; the code was read-only to begin with.',
    'rp.enqueue.1':
      'The child joins CPU 0’s ready queue. `fork()` returns twice: the child’s PID to bash, and 0 to the child.',
    'rp.enqueue.2':
      'The scheduler places the child on idle CPU 1 and sends it an inter-processor interrupt (IPI) to wake it from `hlt`; CPU 1 starts running the child right away. `fork()` returns twice: the child’s PID to bash, and 0 to the child.',
    'rp.wait':
      'bash calls `waitpid()` for the child and sleeps (Waiting) until the child finishes.',
    'rp.switch':
      'CPU 0 has a ready process, so the scheduler switches to the child (context switch).',
    'rp.idle': 'CPU 0 has nothing left to run and idles; the child is already running on CPU 1.',
    'rp.exec':
      'The child calls `execve("./hello")`. The kernel resolves the path through the VFS and checks that the file is executable for this user.',
    'rp.load':
      'The kernel reads and checks the ELF header of hello, then drops the child’s share of bash’s pages and builds a new address space: the code and data segments are mapped from the file but not loaded yet, a fresh stack holds argv and envp, and the PC is set to the entry point. (This hello is statically linked; a dynamically linked program would start in the dynamic loader `ld.so` instead.)',
    'rp.entry':
      '`execve()` does not return to bash’s code, which it replaced: the CPU drops back to user mode at hello’s entry point `_start` (0x401000, address illustrative) on the fresh stack. Because start_thread() rewrote the saved registers, the kernel returns with `IRET` rather than the faster `SYSRET`.',
    'rp.fault':
      'The very first instruction fetch at `_start` fails: its page is mapped in the address space but not present in the page table. The MMU raises a page fault and the CPU enters the page-fault handler.',
    'rp.map':
      'The code page is already in the page cache (hello was just compiled), so the handler only points the page-table entry at it and returns; the instruction is retried and succeeds. Had it not been cached, the kernel would read it from the SSD as in “Read a file”.',
    'rp.write':
      'hello calls `write(1, "hello\\n", 6)`. The string lies in `.rodata`. In this simplified model the page holding it has not been touched yet, so when the kernel copies it, it takes one more page fault (in kernel mode, again served from the page cache; in a real static binary libc start-up has usually mapped that page already). Standard output is the terminal, so the console driver draws the text on the screen.',
    'rp.exit':
      'hello returns from main and `exit(0)` runs: its memory and open files are released, and only a small zombie entry with the exit status remains. The kernel sends SIGCHLD to bash and wakes it from `waitpid()`.',
    'rp.back.1':
      'The scheduler switches CPU 0 back to bash. `waitpid()` returns the child’s PID (2831) and stores its exit status 0 in `status`; the zombie entry is removed. bash prints the next prompt.',
    'rp.back.2':
      'CPU 1 sends an inter-processor interrupt (IPI) to wake CPU 0 from `hlt`, and CPU 0 runs bash at once. `waitpid()` returns the child’s PID (2831) and stores its exit status 0 in `status`; the zombie entry is removed. bash prints the next prompt.',
    'rp.done':
      'Done: fork made a cheap copy, exec replaced it with hello, demand paging loaded only what ran, and exit plus wait cleaned up.',
    'obs.rp.0': 'The fork (clone), execve, wait and exit calls of a shell running hello.',
    'obs.rp.1':
      'The program headers that execve maps: which segments, at which addresses, with which permissions.',
    'obs.rp.2':
      'How many page faults and context switches one short run costs. Expect a few dozen faults, not the two shown here: libc start-up also touches .data, .bss, thread-local storage and more code pages.',
    'obs.rp.3':
      'The address space of a running process (here cat itself): text, heap, libraries, stack.',
  },
  'zh-TW': {
    'scenario.run-program': '執行程式',
    'variant.shell': '從 shell 執行',
    'rp.cell.pcb1': 'bash',
    'rp.cell.pcb2': 'bash＋子行程',
    'rp.cell.bash': 'bash',
    'rp.cell.bashOnly': '只剩 bash',
    'rp.cell.inCache': '在 page cache 中',
    'rp.cell.mapped': '已映射',
    'rp.start.1': '你輸入了 `./hello`。bash（P1）讀到這行命令，在 CPU 0 上以使用者模式執行。',
    'rp.start.2':
      '你輸入了 `./hello`。bash（P1）讀到這行命令，在 CPU 0 上以使用者模式執行；CPU 1 閒置。',
    'rp.fork': 'bash 呼叫 `fork()` 建立子行程。`syscall` 指令讓 CPU 0 切換到核心模式。',
    'rp.copy':
      '核心為子行程建立 PCB，複製 bash 的暫存器、開啟檔案表與訊號設定。記憶體並不複製：父子行程共享所有 page（分頁）。可寫的 page（heap、stack）在雙方都被標成唯讀，直到其中一方寫入某個這樣的 page，寫入時複製（copy-on-write）才會複製那一頁；程式碼本來就是唯讀的。',
    'rp.enqueue.1':
      '子行程加入 CPU 0 的就緒佇列。`fork()` 會回傳兩次：對 bash 回傳子行程的 PID，對子行程回傳 0。',
    'rp.enqueue.2':
      '排程器把子行程放到閒置的 CPU 1，並送出處理器間中斷（IPI，inter-processor interrupt）把它從 `hlt` 喚醒；CPU 1 立刻開始執行子行程。`fork()` 會回傳兩次：對 bash 回傳子行程的 PID，對子行程回傳 0。',
    'rp.wait': 'bash 呼叫 `waitpid()` 等待子行程，並睡眠（等待狀態）直到子行程結束。',
    'rp.switch': 'CPU 0 上有就緒的行程，於是排程器切換到子行程：一次 context switch（內容切換）。',
    'rp.idle': 'CPU 0 已沒有工作可執行而閒置；子行程已經在 CPU 1 上執行。',
    'rp.exec':
      '子行程呼叫 `execve("./hello")`。核心透過 VFS 解析路徑，並檢查這個使用者是否有執行這個檔案的權限。',
    'rp.load':
      '核心讀取並檢查 hello 的 ELF 標頭，接著丟掉子行程與 bash 共享的那些 page，建立新的位址空間：程式碼與資料區段從檔案映射進來，但還沒載入；新的 stack 放入 argv 與 envp，PC 設為程式進入點。（這裡的 hello 是靜態連結的；動態連結的程式會先從動態載入器 `ld.so` 開始執行。）',
    'rp.entry':
      '`execve()` 不會回到已被取代的 bash 程式碼：CPU 回到使用者模式，在新的 stack 上從 hello 的進入點 `_start`（0x401000，位址為示意）開始執行。因為 start_thread() 改寫了保存的暫存器，核心這次用 `IRET` 返回，而不是較快的 `SYSRET`。',
    'rp.fault':
      '在 `_start` 第一次取指令就失敗：那一頁在位址空間裡有映射，但 page table（頁表）裡標示不在記憶體。MMU 引發 page fault（分頁錯誤），CPU 進入 page fault 處理常式。',
    'rp.map':
      '這個程式碼 page 已在 page cache（分頁快取）中（hello 剛編譯好），處理常式只需讓 page-table entry（頁表項目）指向它再返回；指令重新執行後就成功了。若不在快取中，核心會像「讀取檔案」情境那樣從 SSD 讀進來。',
    'rp.write':
      'hello 呼叫 `write(1, "hello\\n", 6)`。字串位在 `.rodata`；在這個簡化模型中，字串所在的 page 還沒被碰過，所以核心複製它時又發生一次 page fault（發生在核心模式，同樣由 page cache 供應；真實的靜態執行檔通常在 libc 啟動時就已經映射了這一頁）。標準輸出是終端機，所以由主控台驅動程式把文字畫到螢幕上。',
    'rp.exit':
      'hello 從 main 返回，執行 `exit(0)`：釋放記憶體與開啟的檔案，只留下一個記錄結束狀態的小小項目，也就是殭屍行程（zombie）。核心送 SIGCHLD 給 bash，並把它從 `waitpid()` 中喚醒。',
    'rp.back.1':
      '排程器把 CPU 0 切回 bash。`waitpid()` 回傳子行程的 PID（2831），並把結束狀態 0 寫進 `status`；殭屍行程的項目隨之移除。bash 印出下一個提示符號。',
    'rp.back.2':
      'CPU 1 送出處理器間中斷（IPI）把 CPU 0 從 `hlt` 喚醒，CPU 0 立刻執行 bash。`waitpid()` 回傳子行程的 PID（2831），並把結束狀態 0 寫進 `status`；殭屍行程的項目隨之移除。bash 印出下一個提示符號。',
    'rp.done':
      '完成：fork 便宜地複製出子行程，exec 把它換成 hello，demand paging（需求分頁）只載入真正執行到的部分，exit 與 wait 負責善後。',
    'obs.rp.0': 'shell 執行 hello 時的 fork（clone）、execve、wait 與 exit 呼叫。',
    'obs.rp.1': 'execve 要映射的程式標頭：哪些區段、在哪個位址、有什麼權限。',
    'obs.rp.2':
      '執行一次短程式要付出多少次 page fault 與 context switch。實際會看到數十次 page fault，而不是這裡的兩次：libc 啟動時還會碰到 .data、.bss、執行緒區域儲存與更多程式碼 page。',
    'obs.rp.3': '執行中行程（這裡是 cat 自己）的位址空間：程式碼、heap、函式庫、stack。',
  },
};
