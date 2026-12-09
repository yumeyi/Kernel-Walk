import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'init.basic':
      'Goal: let a parent send bytes to its child. A pipe is a one-way byte channel inside the kernel with a read end and a write end, each accessed through a file descriptor. It connects related processes, usually a parent and its children.',
    'init.leak':
      'The same program with one classic bug: the reader forgets to close the write end it inherited. Watch what happens at end of file.',
    'init.shell':
      'How a shell runs `ls | wc -l`: it builds a pipe, starts two processes and rewires their standard output and input to the two ends of the pipe.',
    'init.fifo':
      'An ordinary pipe has no name, so processes normally share it by inheriting it. A FIFO (named pipe) has a name in the file system, so unrelated processes can connect.',
    'basic.pipe':
      'The parent calls pipe(fd). The kernel creates a pipe object with a buffer and returns two descriptors: fd 3 for reading and fd 4 for writing. There is 1 reader and 1 writer.',
    'basic.fork':
      'The parent calls fork(). The child gets a copy of the descriptor table — both ends of the same pipe. Now there are 2 readers and 2 writers (the counts are over descriptors, not processes).',
    'basic.closeParentRead':
      'The parent will only write, so it closes its read end. Closing unused ends is not tidiness — it makes end-of-file and broken-pipe detection work.',
    'basic.closeChildWrite':
      'The child will only read, so it closes its write end. Now the only write end belongs to the parent.',
    'basic.write':
      'The parent writes “hello” to fd 4. The kernel copies the bytes into the pipe buffer. If the buffer were full (16 pages by default since Linux 2.6.11, 64 KiB with 4 KiB pages), write() would block.',
    'basic.read':
      'The child reads from fd 3 and gets the 5 bytes. The data is removed from the pipe — a pipe is a queue, not a file.',
    'basic.childWaits':
      'The child reads again. The pipe is empty, but a write end is still open, so read() BLOCKS: more data might come.',
    'basic.closeParentWrite': 'The parent closes its write end. Now no write end exists anywhere.',
    'basic.eof':
      'The blocked read() returns 0: end of file. The rule: read returns 0 only when the pipe is empty AND every write end is closed. The parent is already waiting for the child in wait().',
    'leak.forgot':
      'The parent closes its read end. But the child — the reader — does NOT close the write end it inherited. The pipe now has a writer that will never write: the reader itself.',
    'leak.write': 'The parent writes “hello” into the pipe.',
    'leak.parentClose':
      'The parent closes its write end and calls wait(). But the child’s inherited write end (fd 4) is still open: the pipe still has 1 writer.',
    'leak.hang':
      'The child’s next read() blocks forever, waiting for data from a writer that is itself — and the parent’s wait() waits for the child: a deadlock. Fix: close every unused end in every process.',
    'shell.pipe': 'The shell calls pipe(). It will run `ls` (writer) and `wc -l` (reader).',
    'shell.fork':
      'The shell forks twice. Both children inherit the shell’s standard input/output (fd 0, 1) and both pipe ends.',
    'shell.dup2ls':
      'In the `ls` child, dup2(fd[1], 1) makes descriptor 1 (standard output) refer to the pipe’s write end. The program `ls` will write to “stdout” without knowing it is a pipe.',
    'shell.dup2wc': 'In the `wc` child, dup2(fd[0], 0) makes standard input read from the pipe.',
    'shell.closeAll':
      'Every process closes the pipe descriptors it no longer needs, including the shell itself. Now `ls` holds the only write end and `wc` the only read end.',
    'shell.run':
      'exec() replaces each child with its program. `ls` writes the file names to stdout (the pipe) and `wc` counts the lines it reads from stdin (the pipe). The kernel buffer decouples their speeds.',
    'shell.lsExit':
      '`ls` finishes and exits: the kernel closes its descriptors, so the write end disappears.',
    'shell.wcEof':
      '`wc` reads the rest of the data, then gets end of file, prints 3 and exits. Pipelines work because EOF propagates when the writer ends.',
    'fifo.mkfifo':
      'mkfifo creates a special file in the file system. It carries no data on disk; it is a name through which processes reach a kernel pipe.',
    'fifo.openW':
      'The parent forks the writer, which opens the FIFO for writing. open() blocks until another process opens it for reading (a rendezvous).',
    'fifo.openR':
      'The reader (here the parent; an unrelated process could do the same) opens the FIFO. Both opens complete and the writer continues.',
    'fifo.write': 'The writer writes “hi there”.',
    'fifo.read': 'The reader reads it. As with an unnamed pipe, the data are consumed.',
    'fifo.close':
      'The writer closes its end; the reader’s next read() returns 0 (end of file). Remove the name with unlink() when done.',
    'init.sigpipe':
      'What happens when the reader goes away first: the child reads one message and exits, then the parent writes again. This program ignores SIGPIPE so that the error can be seen.',
    'sigpipe.childExit':
      'The child exits. The kernel closes its descriptors, so the last read end is gone: read ends open = 0. The parent still holds a write end.',
    'sigpipe.epipe':
      'waitpid() returns and the parent writes again. With no read end anywhere, the kernel sends SIGPIPE to the writer; its default action terminates the process (this is how `yes | head -n 1` stops `yes`). Here SIGPIPE is ignored, so write() returns -1 with errno EPIPE and perror() prints “Broken pipe”.',
    'init.nonblock':
      'One process holds both ends of a pipe and sets O_NONBLOCK on the write end. On a full pipe write() no longer blocks: it writes what it may and returns, or fails with EAGAIN. Linux gives the pipe 16 pages, here 65536 bytes (4 KiB pages); PIPE_BUF is 4096.',
    'nonblock.pipe':
      'pipe(fd) creates the pipe: fd 3 reads, fd 4 writes. The buffer holds 65536 bytes (the Linux default of 16 pages of 4 KiB).',
    'nonblock.flag':
      'fcntl(fd[1], F_SETFL, fcntl(fd[1], F_GETFL) | O_NONBLOCK) adds O_NONBLOCK to the write end’s flags, keeping the others (F_SETFL replaces them all), so the write end is non-blocking. The flag belongs to the open file, so every descriptor that shares it (for example after fork) is non-blocking too.',
    'nonblock.fit':
      'write(61440): all 61440 bytes fit, so write() writes them and returns 61440. 4096 bytes are left.',
    'nonblock.partial':
      'write(8192): more than PIPE_BUF bytes, and only 4096 fit. A large non-blocking write is not atomic, so the kernel writes the 4096 bytes that fit and returns 4096: a partial write. The caller must send the rest later.',
    'nonblock.eagain':
      'write(100): the pipe is full. A blocking write would wait here; with O_NONBLOCK it returns -1 with errno EAGAIN at once and writes nothing.',
    'nonblock.drain1': 'The process reads 2048 bytes from fd 3, so 2048 bytes are free again.',
    'nonblock.atomic':
      'write(4096): only 2048 bytes are free. A write of at most PIPE_BUF bytes is all or nothing, so instead of writing 2048 bytes it fails with EAGAIN. This is what keeps small writes from different writers from interleaving.',
    'nonblock.drain2': 'Another read of 2048 bytes: 4096 bytes are free.',
    'nonblock.whole':
      'write(4096) again: now all 4096 bytes fit, so the whole write goes in at once and returns 4096. The pipe is full again.',
    'scenario.label': 'Scenario',
    'scenario.basic': 'Parent → child pipe',
    'scenario.leak': 'The forgotten close()',
    'scenario.shell': 'ls | wc -l',
    'scenario.fifo': 'Named pipe (FIFO)',
    'scenario.sigpipe': 'Writing with no reader',
    'scenario.nonblock': 'Non-blocking writes',
    'phase.title': 'Stages',
    'phase.create': 'Create',
    'phase.inherit': 'Share',
    'phase.close': 'Wire up / close',
    'phase.transfer': 'Transfer',
    'phase.full': 'Pipe full',
    'phase.drain': 'Freeing space',
    'phase.eof': 'End of file',
    'phase.broken': 'No reader',
    'proc.fds': 'Descriptor table',
    'name.parent': 'parent',
    'name.child': 'child',
    'name.writer': 'writer',
    'name.reader': 'reader',
    'name.process': 'process',
    'fd.empty': '—',
    'fd.tty-in': 'terminal (in)',
    'fd.tty-out': 'terminal (out)',
    'fd.pipe-r': 'pipe: read end',
    'fd.pipe-w': 'pipe: write end',
    'fd.fifo-r': 'FIFO: read end',
    'fd.fifo-w': 'FIFO: write end',
    'note.notyet': 'not created yet',
    'note.running': 'running',
    'note.blocked': 'BLOCKED',
    'note.got-eof': 'got EOF',
    'note.got-data': 'got data',
    'note.exited': 'exited',
    'note.got-eagain': 'EAGAIN',
    'note.got-epipe': 'EPIPE',
    'pipe.title': 'Kernel pipe',
    'pipe.none': '(not created yet)',
    'pipe.buffer': 'buffer',
    'pipe.empty': 'empty',
    'pipe.readers': 'read ends open',
    'pipe.writers': 'write ends open',
    'pipe.eof': 'a read now would return 0 (EOF)',
    'pipe.wait': 'a read now would block',
    'pipe.data': 'a read now returns the buffered bytes',
    'pipe.unopened': 'waiting for both ends to be opened',
    'pipe.freed': 'every end is closed: the kernel has freed the pipe',
    'pipe.bytes': '{used} of {cap} bytes used',
    'pipe.noReader': 'no read end is open: a write raises SIGPIPE or fails with EPIPE',
    'pipe.full': 'full: a blocking write() would wait; a non-blocking one fails with EAGAIN',
    'out.title': 'Output',
    'out.empty': '—',
    hung: 'DEADLOCK: nothing can ever happen again.',
    'panel.rules': 'Rules to remember',
    'rule.1':
      'read() blocks while the pipe is empty and some write end is open; it returns 0 (EOF) when it is empty and no write end is open.',
    'rule.2':
      'write() blocks while the pipe is full (16 pages by default since Linux 2.6.11, 64 KiB with 4 KiB pages); with O_NONBLOCK it returns early instead (a partial write or EAGAIN). Writing when no read end is open raises SIGPIPE (or fails with EPIPE).',
    'rule.3':
      'Always close the ends a process does not use — in every process, including those that inherited them by fork().',
    'rule.4':
      'A pipe is a byte stream with no message boundaries. Writes of up to PIPE_BUF (4096 bytes on Linux) are atomic: all or nothing, even with O_NONBLOCK.',
    'rule.5':
      'A pipe is unidirectional; for two-way communication use two pipes (or a socket pair).',
  },
  'zh-TW': {
    'init.basic':
      '目標：讓父行程把位元組傳給子行程。pipe 是核心內部的單向位元組通道，有讀取端與寫入端，各自透過一個檔案描述子存取。它連接有親屬關係的行程，通常是父行程與它的子行程。',
    'init.leak':
      '同樣的程式，但有一個經典的錯誤：讀取者忘了關掉它繼承來的寫入端。看看到了檔案結尾時會發生什麼。',
    'init.shell':
      'shell 如何執行 `ls | wc -l`：它建立 pipe、啟動兩個行程，並把它們的標準輸出與輸入重新接到 pipe 的兩端。',
    'init.fifo':
      '一般的 pipe 沒有名稱，所以行程通常是靠繼承共用它。FIFO（named pipe）在檔案系統中有名稱，所以沒有親屬關係的行程也能連上。',
    'basic.pipe':
      '父行程呼叫 pipe(fd)。核心建立一個帶有緩衝區的 pipe 物件，並回傳兩個描述子：fd 3 用來讀、fd 4 用來寫。目前有 1 個讀取端與 1 個寫入端。',
    'basic.fork':
      '父行程呼叫 fork()。子行程得到描述子表的副本，也就是同一個 pipe 的兩端。現在有 2 個讀取端與 2 個寫入端（計數是針對描述子，不是行程）。',
    'basic.closeParentRead':
      '父行程只會寫，所以關閉它的讀取端。關掉不用的端點不只是整潔：它讓檔案結尾與 pipe 破裂的偵測得以運作。',
    'basic.closeChildWrite': '子行程只會讀，所以關閉它的寫入端。現在唯一的寫入端屬於父行程。',
    'basic.write':
      '父行程對 fd 4 寫入「hello」。核心把位元組複製進 pipe 的緩衝區。如果緩衝區滿了（Linux 2.6.11 起預設 16 個 page，在 4 KiB 的 page 上是 64 KiB），write() 就會阻塞。',
    'basic.read':
      '子行程從 fd 3 讀取，得到那 5 個位元組。資料會從 pipe 中移除，pipe 是一個佇列，不是檔案。',
    'basic.childWaits':
      '子行程再讀一次。pipe 是空的，但仍有寫入端開著，所以 read() 會「阻塞」：還可能有更多資料送來。',
    'basic.closeParentWrite': '父行程關閉它的寫入端。現在任何地方都沒有寫入端了。',
    'basic.eof':
      '被阻塞的 read() 回傳 0：檔案結尾。規則是：只有在 pipe 是空的、而且每個寫入端都已關閉時，read 才會回傳 0。父行程這時已經在 wait() 中等待子行程。',
    'leak.forgot':
      '父行程關閉它的讀取端。但子行程，也就是讀取者，「沒有」關閉它繼承來的寫入端。現在 pipe 裡有一個永遠不會寫入的寫入者：就是讀取者自己。',
    'leak.write': '父行程把「hello」寫進 pipe。',
    'leak.parentClose':
      '父行程關閉它的寫入端並呼叫 wait()。但子行程繼承來的寫入端（fd 4）仍然開著：pipe 還有 1 個寫入者。',
    'leak.hang':
      '子行程的下一次 read() 永遠阻塞，等待一個寫入者的資料，而那個寫入者就是它自己；父行程的 wait() 又在等子行程：這是死結。修正方法：在每個行程中關閉每個不用的端點。',
    'shell.pipe': 'shell 呼叫 pipe()。它要執行 `ls`（寫入者）與 `wc -l`（讀取者）。',
    'shell.fork':
      'shell fork 兩次。兩個子行程都繼承了 shell 的標準輸入／輸出（fd 0、1）與 pipe 的兩端。',
    'shell.dup2ls':
      '在 `ls` 子行程中，dup2(fd[1], 1) 讓描述子 1（標準輸出）指向 pipe 的寫入端。程式 `ls` 會寫入「stdout」，卻不知道那其實是 pipe。',
    'shell.dup2wc': '在 `wc` 子行程中，dup2(fd[0], 0) 讓標準輸入從 pipe 讀取。',
    'shell.closeAll':
      '每個行程都關閉它不再需要的 pipe 描述子，包括 shell 自己。現在 `ls` 持有唯一的寫入端，`wc` 持有唯一的讀取端。',
    'shell.run':
      'exec() 把每個子行程換成它的程式。`ls` 把檔名寫到 stdout（pipe），`wc` 計算它從 stdin（pipe）讀到的行數。核心緩衝區讓兩者的速度解耦。',
    'shell.lsExit': '`ls` 結束並退出：核心關閉它的描述子，所以寫入端消失。',
    'shell.wcEof':
      '`wc` 讀完剩下的資料，然後得到檔案結尾，印出 3 並退出。Pipeline 能運作，是因為寫入者結束時 EOF 會往下傳。',
    'fifo.mkfifo':
      'mkfifo 在檔案系統中建立一個特殊檔案。它不在磁碟上存放資料，而是行程用來接到核心 pipe 的一個名稱。',
    'fifo.openW':
      '父行程 fork 出寫入者，寫入者以寫入模式開啟 FIFO。open() 會阻塞，直到另一個行程以讀取模式開啟它（會合）。',
    'fifo.openR':
      '讀取者（這裡是父行程；沒有親屬關係的行程也能這麼做）開啟 FIFO。兩個 open 都完成，寫入者繼續。',
    'fifo.write': '寫入者寫入「hi there」。',
    'fifo.read': '讀取者讀到它。和 unnamed pipe 一樣，資料被消耗掉了。',
    'fifo.close':
      '寫入者關閉它的端點；讀取者的下一次 read() 回傳 0（檔案結尾）。用完後以 unlink() 移除名稱。',
    'init.sigpipe':
      '讀取者先離開時會怎樣：子行程讀一則訊息就結束，父行程接著再寫一次。這個程式忽略 SIGPIPE，好讓我們看見錯誤。',
    'sigpipe.childExit':
      '子行程結束。核心關閉它的描述子，最後一個讀取端也消失了：開著的讀取端 = 0。父行程仍持有寫入端。',
    'sigpipe.epipe':
      // term-ok: literal perror() message
      'waitpid() 返回，父行程再寫一次。任何地方都沒有讀取端，核心就對寫入者送出 SIGPIPE；它的預設動作是終止行程（`yes | head -n 1` 就是這樣讓 `yes` 停下來）。這裡忽略了 SIGPIPE，所以 write() 回傳 -1、errno 為 EPIPE，perror() 印出「Broken pipe」。',
    'init.nonblock':
      '一個行程持有 pipe 的兩端，並在寫入端設定 O_NONBLOCK。pipe 滿了時 write() 不再阻塞，而是寫入允許的部分就返回，或以 EAGAIN 失敗。Linux 的 pipe 預設是 16 個 page，在這裡（4 KiB 的 page）是 65536 位元組；PIPE_BUF 是 4096。',
    'nonblock.pipe':
      'pipe(fd) 建立 pipe：fd 3 讀、fd 4 寫。緩衝區可容納 65536 位元組（Linux 的預設值：16 個 4 KiB 的 page）。',
    'nonblock.flag':
      'fcntl(fd[1], F_SETFL, fcntl(fd[1], F_GETFL) | O_NONBLOCK) 在寫入端原有的旗標上加上 O_NONBLOCK，保留其他旗標（F_SETFL 會整組取代旗標），所以寫入端變成非阻塞。這個旗標屬於開啟的檔案，所以共用它的每個描述子（例如 fork 之後）也都是非阻塞的。',
    'nonblock.fit':
      'write(61440)：61440 位元組全部放得下，write() 寫入後回傳 61440。還剩 4096 位元組的空間。',
    'nonblock.partial':
      'write(8192)：超過 PIPE_BUF，而且只放得下 4096 位元組。大的非阻塞寫入不是原子的，所以核心寫入放得下的 4096 位元組並回傳 4096，這就是部分寫入（partial write）。剩下的部分要由呼叫者之後再送。',
    'nonblock.eagain':
      'write(100)：pipe 已滿。阻塞式的寫入會在這裡等待；設了 O_NONBLOCK 就立刻回傳 -1、errno 為 EAGAIN，什麼也沒寫入。',
    'nonblock.drain1': '行程從 fd 3 讀出 2048 位元組，所以又空出 2048 位元組。',
    'nonblock.atomic':
      'write(4096)：只空出 2048 位元組。不超過 PIPE_BUF 的寫入是全有或全無，所以它不會只寫 2048 位元組，而是以 EAGAIN 失敗。正因如此，不同寫入者的小筆寫入才不會交錯。',
    'nonblock.drain2': '再讀出 2048 位元組：空出 4096 位元組。',
    'nonblock.whole':
      '再次 write(4096)：4096 位元組都放得下，整筆一次寫入並回傳 4096。pipe 又滿了。',
    'scenario.label': '情境',
    'scenario.basic': '父行程到子行程的 pipe',
    'scenario.leak': '忘了 close()',
    'scenario.shell': 'ls | wc -l',
    'scenario.fifo': 'Named pipe（FIFO）',
    'scenario.sigpipe': '沒有讀取端時寫入',
    'scenario.nonblock': '非阻塞寫入',
    'phase.title': '階段',
    'phase.create': '建立',
    'phase.inherit': '共用',
    'phase.close': '接線／關閉',
    'phase.transfer': '傳輸',
    'phase.full': 'Pipe 已滿',
    'phase.drain': '騰出空間',
    'phase.eof': '檔案結尾',
    'phase.broken': '沒有讀取端',
    'proc.fds': '描述子表',
    'name.parent': '父行程',
    'name.child': '子行程',
    'name.writer': '寫入者',
    'name.reader': '讀取者',
    'name.process': '行程',
    'fd.empty': '—',
    'fd.tty-in': '終端機（輸入）',
    'fd.tty-out': '終端機（輸出）',
    'fd.pipe-r': 'Pipe：讀取端',
    'fd.pipe-w': 'Pipe：寫入端',
    'fd.fifo-r': 'FIFO：讀取端',
    'fd.fifo-w': 'FIFO：寫入端',
    'note.notyet': '尚未建立',
    'note.running': '執行中',
    'note.blocked': '阻塞',
    'note.got-eof': '收到 EOF',
    'note.got-data': '收到資料',
    'note.exited': '已結束',
    'note.got-eagain': 'EAGAIN',
    'note.got-epipe': 'EPIPE',
    'pipe.title': '核心中的 pipe',
    'pipe.none': '（尚未建立）',
    'pipe.buffer': '緩衝區',
    'pipe.empty': '空',
    'pipe.readers': '開著的讀取端',
    'pipe.writers': '開著的寫入端',
    'pipe.eof': '現在 read 會回傳 0（EOF）',
    'pipe.wait': '現在 read 會阻塞',
    'pipe.data': '現在 read 會立刻讀出緩衝區中的資料',
    'pipe.unopened': '等待讀取端與寫入端同時開啟',
    'pipe.freed': '所有端點都已關閉：核心已釋放這個 pipe',
    'pipe.bytes': '已使用 {used}／{cap} 位元組',
    'pipe.noReader': '沒有開著的讀取端：寫入會引發 SIGPIPE 或以 EPIPE 失敗',
    'pipe.full': '已滿：阻塞式 write() 會等待，非阻塞的則以 EAGAIN 失敗',
    'out.title': '輸出',
    'out.empty': '—',
    hung: '死結：再也不可能發生任何事。',
    'panel.rules': '要記住的規則',
    'rule.1':
      'pipe 是空的、而且還有某個寫入端開著時，read() 會阻塞；pipe 是空的、而且沒有任何寫入端開著時，它回傳 0（EOF）。',
    'rule.2':
      'pipe 滿了（Linux 2.6.11 起預設 16 個 page，在 4 KiB 的 page 上是 64 KiB）時，write() 會阻塞；設了 O_NONBLOCK 則提早返回（部分寫入或 EAGAIN）。沒有任何讀取端開著時寫入，會引發 SIGPIPE（或以 EPIPE 失敗）。',
    'rule.3': '一定要關閉行程不用的端點，每個行程都一樣，包括那些用 fork() 繼承到它們的行程。',
    'rule.4':
      'pipe 是沒有訊息邊界的位元組串流。不超過 PIPE_BUF（Linux 為 4096 位元組）的寫入是原子的：全有或全無，設了 O_NONBLOCK 也一樣。',
    'rule.5': 'pipe 是單向的；要雙向通訊，請用兩個 pipe（或一對 socket）。',
  },
});

export type StringKey = keyof (typeof strings)['en'];
