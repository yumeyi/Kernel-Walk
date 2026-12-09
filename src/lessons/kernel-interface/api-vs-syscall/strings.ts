import { defineStrings } from '@/i18n/I18nProvider';

export const strings = defineStrings({
  en: {
    'step.call':
      'The program calls a C library function. We follow what happens below it and watch which system calls (as `strace` would print them) it triggers.',
    'step.syscall': 'System call {n} of {of}: `{line}` — one crossing into the kernel.',
    'step.none': 'No system call was made: the library function completed entirely in user space.',
    'func.label': 'Library function',
    'strace.title': 'strace output',
    'strace.empty': '(nothing)',
    'stat.calls': 'System calls',
    'stat.time': 'Estimated time',
    'stat.note': 'About {ns} ns user work + {sys} ns per system call (order of magnitude).',
    'panel.all': 'All functions',
    'all.func': 'Call',
    'all.calls': 'Syscalls',
    'all.ns': 'Time (ns)',
    'all.blocked': ' + 1 s asleep',
    'all.note':
      'Counts are typical for glibc 2.35 on x86-64 Linux; run `strace` on your own machine to see yours. The same function can cause different calls depending on buffering and what ran before. Click a name to step through it.',
    'fn.printf-tty.libc':
      'printf formats the text into the stdio buffer for stdout. It first asks the kernel what stdout is (fstat) to choose a buffering mode: a terminal gets line buffering. (Allocating that buffer is also a malloc; here the heap is assumed to exist already. In apidemo.c this first printf is where the two brk calls of “First malloc” would appear.)',
    'fn.printf-tty.note':
      'The newline triggers a flush: one write() with the 6 bytes. Later printf calls to a terminal need only the write — one system call per line.',
    'fn.printf-tty-later.libc':
      'stdout is already set up for line buffering, so printf only formats into the buffer.',
    'fn.printf-tty-later.note':
      'The newline flushes it: exactly one write() per line. The API call is “printf”; the system call is “write”.',
    'fn.printf-file.libc':
      'With stdout redirected to a file, the first printf checks stdout (fstat), sees a regular file and chooses full buffering (4096 bytes or more). (Allocating that buffer is also a malloc; here the heap is assumed to exist already. In apidemo.c this first printf is where the two brk calls of “First malloc” would appear.)',
    'fn.printf-file.note':
      'Nothing is written yet: the text waits in the user-space buffer until it fills, fflush() is called or the program exits. Thousands of printf calls can become a handful of write() calls — that is why libraries buffer.',
    'fn.flush.libc':
      'Here stdout is redirected to a file, so it is fully buffered: after three printf("hello\\n") calls all the text is still in the buffer. fflush hands the 18 bytes to write(). (On a terminal each newline has already flushed, so this fflush would find nothing to write.)',
    'fn.flush.note':
      'One system call carries the output of many printf calls. Without the buffer it would have been three.',
    'fn.malloc-first.libc':
      'malloc has no memory yet. glibc asks the kernel for a heap by moving the program break: brk(NULL) reads the current end, a second brk grows it (by about 132 KiB — much more than the 100 bytes asked for).',
    'fn.malloc-first.note':
      'Two system calls on the first allocation (in a real program the stdio buffer of the first printf may trigger them). Later small requests are carved out of this arena in user space.',
    'fn.malloc-small.libc':
      'malloc finds a free chunk in the arena it already owns and returns a pointer to it.',
    'fn.malloc-small.note':
      'No system call at all. A user-space allocator turns one big kernel request into thousands of tiny allocations; that is why malloc is fast (tens of nanoseconds).',
    'fn.malloc-large.libc':
      'The request is above glibc’s mmap threshold (128 KiB by default), so malloc gets a dedicated region straight from the kernel with an anonymous mmap (1 MiB plus a 16-byte chunk header, rounded up to whole pages: 1052672 = 1 MiB + 4 KiB).',
    'fn.malloc-large.note':
      'One system call. The kernel only reserves address space; physical pages are assigned on first touch (demand paging).',
    'fn.free-large.libc':
      'free sees that this block was mmap’ed and returns the whole region to the kernel.',
    'fn.free-large.note': 'munmap: one system call, and the memory really goes back to the system.',
    'fn.free-small.libc':
      'free puts the chunk back on the arena’s free lists (and may merge it with neighbors).',
    'fn.free-small.note':
      'No system call: the memory is kept for reuse and normally stays with the process. (Only when a large free area builds up at the top of the heap does glibc trim it with brk.)',
    'fn.abs.libc': 'abs is a few instructions (often inlined by the compiler).',
    'fn.abs.note':
      'No system call, because nothing here needs the kernel. Most of the C library is just ordinary code.',
    'fn.time.libc':
      'time(NULL) reads the clock — but the kernel maps a page of data and tiny code (the vDSO) into every process so that this can be done in user space.',
    'fn.time.note':
      'No kernel entry (strace shows nothing). The vDSO is how Linux makes gettimeofday, clock_gettime and time almost free.',
    'fn.getpid.libc': 'The C function is a direct wrapper around the system call of the same name.',
    'fn.getpid.note':
      'One system call. Since glibc 2.25 the PID is no longer cached in user space, so each getpid() really enters the kernel (this is the classic cheapest syscall to benchmark).',
    'fn.fopen.libc':
      'fopen allocates a FILE object (with malloc) and asks the kernel to open the path.',
    'fn.fopen.note':
      'One system call: openat returns the file descriptor 3. The FILE structure and its buffer are user-space data; the kernel knows only the descriptor.',
    'fn.fread.libc':
      'The first fread must fill the stdio buffer. glibc checks the file (fstat) to pick a buffer size and reads a whole block.',
    'fn.fread.note':
      'Two system calls even though we asked for 10 bytes: the library reads 4096 and serves the next fread calls from memory.',
    'fn.fclose.libc':
      'fclose flushes any buffered output (none here), frees the FILE and closes the descriptor.',
    'fn.fclose.note': 'One system call: close(3).',
    'fn.sleep.libc': 'sleep(1) asks the kernel to block this thread for one second.',
    'fn.sleep.note':
      'One system call, but it blocks: the scheduler runs other processes meanwhile. (glibc implements sleep with clock_nanosleep.)',
  },
  'zh-TW': {
    'step.call':
      '程式呼叫一個 C 函式庫函式。我們跟著看它底下發生什麼事，並觀察它觸發哪些系統呼叫（就像 `strace` 會印出的那樣）。',
    'step.syscall': '第 {n} 個系統呼叫（共 {of} 個）：`{line}`，一次進入核心。',
    'step.none': '沒有發出任何系統呼叫：這個函式庫函式完全在使用者空間完成。',
    'func.label': '函式庫函式',
    'strace.title': 'strace 輸出',
    'strace.empty': '（沒有）',
    'stat.calls': '系統呼叫數',
    'stat.time': '估計時間',
    'stat.note': '約 {ns} ns 的使用者端工作，加上每個系統呼叫 {sys} ns（數量級）。',
    'panel.all': '所有函式',
    'all.func': '呼叫',
    'all.calls': '系統呼叫',
    'all.ns': '時間（ns）',
    'all.blocked': ' + 睡眠 1 秒',
    'all.note':
      '次數是 glibc 2.35 在 x86-64 Linux 上的典型值；請在你自己的機器上執行 `strace` 看實際結果。同一個函式會因為緩衝與先前執行的內容不同，而產生不同的呼叫。點選名稱即可逐步觀看。',
    'fn.printf-tty.libc':
      'printf 把文字格式化到 stdout 的 stdio 緩衝區。它先問核心 stdout 是什麼（fstat）來選擇緩衝模式：終端機採用行緩衝。（配置這個緩衝區也是一次 malloc；這裡假設 heap 已經存在。在 apidemo.c 裡，「第一次 malloc」的兩次 brk 其實會出現在這次 printf 底下。）',
    'fn.printf-tty.note':
      '換行字元觸發一次寫出：一個帶著 6 個位元組的 write()。之後對終端機的 printf 只需要 write，每一行一次系統呼叫。',
    'fn.printf-tty-later.libc': 'stdout 已經設定好行緩衝，所以 printf 只需格式化到緩衝區。',
    'fn.printf-tty-later.note':
      '換行字元把它寫出：每一行剛好一次 write()。API 呼叫是「printf」，系統呼叫是「write」。',
    'fn.printf-file.libc':
      '標準輸出被重導向到檔案時，第一次 printf 會檢查 stdout（fstat），看到是一般檔案，於是選擇完全緩衝（4096 位元組以上）。（配置這個緩衝區也是一次 malloc；這裡假設 heap 已經存在。在 apidemo.c 裡，「第一次 malloc」的兩次 brk 其實會出現在這次 printf 底下。）',
    'fn.printf-file.note':
      '現在還沒有寫出任何東西：文字留在使用者空間的緩衝區，直到緩衝區滿、呼叫 fflush() 或程式結束。幾千次 printf 可以變成寥寥幾次 write()，這就是函式庫要做緩衝的原因。',
    'fn.flush.libc':
      '這裡 stdout 重導向到檔案，所以採完全緩衝：三次 printf("hello\\n") 之後，文字都還在緩衝區。fflush 把這 18 個位元組交給 write()。（輸出到終端機時，每個換行都已經寫出，這次 fflush 就沒有東西可寫。）',
    'fn.flush.note': '一次系統呼叫帶走了許多次 printf 的輸出。沒有緩衝的話，就會是三次。',
    'fn.malloc-first.libc':
      'malloc 還沒有記憶體。glibc 透過移動程式的 break 向核心要一塊 heap：brk(NULL) 讀出目前的結尾，第二次 brk 把它擴大（約 132 KiB，遠大於要求的 100 位元組）。',
    'fn.malloc-first.note':
      '第一次配置有兩次系統呼叫（在真實程式中，第一次 printf 的 stdio 緩衝區可能就會觸發它們）。之後的小型要求都在使用者空間從這塊 arena 切出來。',
    'fn.malloc-small.libc': 'malloc 在它已擁有的 arena 中找到一個空閒的區塊，並回傳指向它的指標。',
    'fn.malloc-small.note':
      '完全沒有系統呼叫。使用者空間的配置器把一次大的核心要求，變成上千次小的配置，這就是 malloc 很快（幾十奈秒）的原因。',
    'fn.malloc-large.libc':
      '要求大於 glibc 的 mmap 門檻（預設 128 KiB），所以 malloc 用匿名 mmap 直接從核心取得一塊專屬區域（1 MiB 加上 16 位元組的區塊標頭，再向上取整到整頁：1052672 = 1 MiB + 4 KiB）。',
    'fn.malloc-large.note':
      '一次系統呼叫。核心只保留位址空間；frame（頁框）要到第一次存取時才指派（demand paging）。',
    'fn.free-large.libc': 'free 看出這個區塊是用 mmap 取得的，把整個區域還給核心。',
    'fn.free-large.note': 'munmap：一次系統呼叫，記憶體真的還給系統。',
    'fn.free-small.libc': 'free 把這個區塊放回 arena 的空閒串列（並可能與相鄰區塊合併）。',
    'fn.free-small.note':
      '沒有系統呼叫：記憶體留著供重複使用，通常仍屬於這個行程。（只有當 heap 頂端累積了一大塊空閒區域時，glibc 才會用 brk 把它縮回去。）',
    'fn.abs.libc': 'abs 只是幾條指令（編譯器常會把它內嵌）。',
    'fn.abs.note': '沒有系統呼叫，因為這裡沒有任何東西需要核心。C 函式庫大部分只是一般的程式碼。',
    'fn.time.libc':
      'time(NULL) 讀取時鐘，但核心會把一頁資料與很小的程式碼（vDSO）映射進每個行程，使這件事可以在使用者空間完成。',
    'fn.time.note':
      '沒有進入核心（strace 什麼也看不到）。vDSO 讓 Linux 的 gettimeofday、clock_gettime 與 time 幾乎不花成本。',
    'fn.getpid.libc': '這個 C 函式是同名系統呼叫的直接包裝。',
    'fn.getpid.note':
      '一次系統呼叫。從 glibc 2.25 起，PID 不再快取在使用者空間，所以每次 getpid() 都真的進入核心（這是最經典、最便宜的系統呼叫基準）。',
    'fn.fopen.libc': 'fopen 配置一個 FILE 物件（用 malloc），並請核心開啟這個路徑。',
    'fn.fopen.note':
      '一次系統呼叫：openat 回傳檔案描述子 3。FILE 結構與它的緩衝區是使用者空間的資料；核心只認得描述子。',
    'fn.fread.libc':
      '第一次 fread 必須填滿 stdio 緩衝區。glibc 先檢查檔案（fstat）來選緩衝區大小，再讀入一整個區塊。',
    'fn.fread.note':
      '雖然只要 10 位元組，卻有兩次系統呼叫：函式庫讀入 4096 位元組，之後的 fread 都從記憶體供應。',
    'fn.fclose.libc': 'fclose 寫出任何緩衝的輸出（這裡沒有）、釋放 FILE，並關閉描述子。',
    'fn.fclose.note': '一次系統呼叫：close(3)。',
    'fn.sleep.libc': 'sleep(1) 請核心讓這個執行緒阻塞一秒。',
    'fn.sleep.note':
      '一次系統呼叫，但它會阻塞：排程器在這段時間執行其他行程。（glibc 以 clock_nanosleep 實作 sleep。）',
  },
});

export type StringKey = keyof (typeof strings)['en'];
