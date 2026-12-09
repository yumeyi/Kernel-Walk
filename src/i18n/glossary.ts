import type { Localized } from './locales';

export interface GlossaryEntry extends Localized {
  /** Short one-sentence explanation shown on the Glossary page and in the Term tooltip. */
  definition?: Localized;
  /**
   * Chinese gloss for entries whose zh-TW term stays English (e.g. `page fault` → 分頁錯誤).
   * `<Term first />` in zh-TW then renders `page fault（分頁錯誤）` instead of appending English.
   */
  zhGloss?: string;
}

/**
 * Shared terminology (Taiwan textbook usage). Lessons should use `<Term id="..." />` (or `first`
 * on first mention in zh-TW) so terminology stays consistent across the site.
 * Some terms stay English in zh-TW text (page, frame, page table, segment, metadata, ISR …,
 * see docs/CONTENT_GUIDE.md §2): their zh-TW value is the English term (lower case, as in `en`,
 * or the acronym) and `zhGloss` holds the Chinese shown on first mention.
 * Keep zh-TW values free of parentheses — `<Term first />` appends them.
 */
export const GLOSSARY: Record<string, GlossaryEntry> = {
  kernel: {
    en: 'kernel',
    'zh-TW': '核心',
    definition: {
      en: 'The part of the operating system that runs in kernel mode and manages the CPU, memory, devices and files for all programs.',
      'zh-TW': '作業系統中在核心模式下執行、為所有程式管理 CPU、記憶體、裝置與檔案的部分。',
    },
  },
  'virtual-memory': {
    en: 'virtual memory',
    'zh-TW': '虛擬記憶體',
    definition: {
      en: 'Giving each process its own address space, which the hardware maps to physical memory and the OS backs with disk, so a program can be larger than the memory it is given.',
      'zh-TW':
        '讓每個行程擁有自己的位址空間，由硬體映射到實體記憶體、由作業系統以磁碟作為後備，使程式可以比分配給它的記憶體還大。',
    },
  },
  ipc: {
    en: 'interprocess communication',
    'zh-TW': '行程間通訊',
    definition: {
      en: 'Mechanisms by which processes exchange data and synchronize, such as pipes, shared memory, message passing and sockets; abbreviated IPC.',
      'zh-TW': '行程之間交換資料與同步的機制，例如 pipe、共享記憶體、訊息傳遞與 socket，簡稱 IPC。',
    },
  },
  process: {
    en: 'process',
    'zh-TW': '行程',
    definition: {
      en: 'A program in execution together with its address space, open files and OS resources.',
      'zh-TW': '正在執行的程式，連同其位址空間、開啟的檔案與作業系統資源。',
    },
  },
  thread: {
    en: 'thread',
    'zh-TW': '執行緒',
    definition: {
      en: 'A single flow of execution within a process, with its own registers and stack.',
      'zh-TW': '行程內的一條執行流程，擁有獨立的暫存器與 stack。',
    },
  },
  file: {
    en: 'file',
    'zh-TW': '檔案',
    definition: {
      en: 'A named collection of related data on secondary storage, which the OS presents as a sequence of bytes or records.',
      'zh-TW': '存放在輔助儲存裝置上、具名且相關的資料集合，作業系統將它呈現為位元組或記錄的序列。',
    },
  },
  'file-attribute': {
    en: 'file attribute',
    'zh-TW': '檔案屬性',
    definition: {
      en: 'Metadata the file system keeps about a file, such as its name, size, type, owner, permissions and timestamps.',
      'zh-TW': '檔案系統為檔案保存的 metadata，例如名稱、大小、類型、擁有者、權限與時間戳記。',
    },
  },
  directory: {
    en: 'directory',
    'zh-TW': '目錄',
    definition: {
      en: 'A file system object that maps names to files or to other directories, forming the naming hierarchy.',
      'zh-TW': '把名稱映射到檔案或其他目錄的檔案系統物件，用來組成命名階層。',
    },
  },
  'symbolic-link': {
    en: 'symbolic link',
    'zh-TW': '符號連結',
    definition: {
      en: 'A special file that stores a path to another file; the path is resolved each time the link is followed, so it may dangle.',
      'zh-TW':
        '儲存另一個檔案路徑的特殊檔案；每次跟隨連結時才解析該路徑，因此可能指向不存在的目標。',
    },
  },
  'sparse-file': {
    en: 'sparse file',
    'zh-TW': '稀疏檔案',
    definition: {
      en: 'A file whose unwritten ranges (holes) read as zeros but occupy no disk blocks.',
      'zh-TW': '未寫入的範圍（洞）讀出來全為零、卻不占用磁碟區塊的檔案。',
    },
  },
  scheduling: {
    en: 'scheduling',
    'zh-TW': '排程',
    definition: {
      en: 'Choosing which ready process or thread gets a resource, usually the CPU, and for how long.',
      'zh-TW': '決定由哪個就緒的行程或執行緒取得資源（通常是 CPU）以及使用多久。',
    },
  },
  dispatcher: {
    en: 'dispatcher',
    'zh-TW': '派送器',
    definition: {
      en: 'The kernel component that hands the CPU to the process the scheduler picked: it switches context, returns to user mode and jumps to the saved instruction.',
      'zh-TW':
        '把 CPU 交給排程器所選行程的核心元件：負責 context switch、切回使用者模式，並跳到該行程上次中斷的指令。',
    },
  },
  'ready-queue': {
    en: 'ready queue',
    'zh-TW': '就緒佇列',
    definition: {
      en: 'The set of processes that are in memory and ready to run, waiting only for a CPU.',
      'zh-TW': '已在記憶體中、只等待 CPU 即可執行的行程集合。',
    },
  },
  'context-switch': {
    en: 'context switch',
    'zh-TW': 'context switch',
    zhGloss: '內容切換',
    definition: {
      en: 'Saving the state of the running process and loading the saved state of another so the CPU can switch between them.',
      'zh-TW':
        '儲存正在執行行程的狀態，並載入另一個行程先前儲存的狀態，使 CPU 得以在兩者間切換；中文又稱內容切換。',
    },
  },
  'burst-time': {
    en: 'burst time',
    'zh-TW': 'burst time',
    zhGloss: 'CPU 爆發時間',
    definition: {
      en: 'The amount of CPU time a process needs in one stretch before it blocks or finishes.',
      'zh-TW': '行程在阻塞或結束之前，一次連續需要的 CPU 時間。',
    },
  },
  'arrival-time': {
    en: 'arrival time',
    'zh-TW': '到達時間',
    definition: {
      en: 'The moment a process enters the ready queue.',
      'zh-TW': '行程進入就緒佇列的時間點。',
    },
  },
  'waiting-time': {
    en: 'waiting time',
    'zh-TW': '等待時間',
    definition: {
      en: 'The total time a process spends in the ready queue, not running.',
      'zh-TW': '行程待在就緒佇列中、沒有執行的時間總和。',
    },
  },
  'turnaround-time': {
    en: 'turnaround time',
    'zh-TW': '周轉時間',
    definition: {
      en: "The time from a process's arrival to its completion, including waiting and running.",
      'zh-TW': '從行程到達到完成的總時間，包含等待與執行。',
    },
  },
  'response-time': {
    en: 'response time',
    'zh-TW': '回應時間',
    definition: {
      en: 'The time from a request until the first response is produced. Scheduling simulations approximate it as the time until the process first gets the CPU.',
      'zh-TW':
        '從送出請求到產生第一個回應的時間。排程模擬通常近似為行程到達後第一次取得 CPU 的時間。',
    },
  },
  throughput: {
    en: 'throughput',
    'zh-TW': '吞吐量',
    definition: {
      en: 'The number of processes completed per unit of time.',
      'zh-TW': '單位時間內完成的行程數量。',
    },
  },
  preemptive: {
    en: 'preemptive',
    'zh-TW': '可搶占',
    definition: {
      en: 'A scheduling mode in which the OS may take the CPU away from a running process, for example on a timer interrupt or when a higher-priority process arrives.',
      'zh-TW':
        '作業系統可以在行程執行中收回 CPU 的排程方式，例如計時器中斷或更高優先權行程到達時。',
    },
  },
  'non-preemptive': {
    en: 'non-preemptive',
    'zh-TW': '不可搶占',
    definition: {
      en: 'A scheduling mode in which a process keeps the CPU until it blocks, yields or terminates.',
      'zh-TW': '行程一旦取得 CPU 就持續執行，直到阻塞、讓出或結束的排程方式。',
    },
  },
  starvation: {
    en: 'starvation',
    'zh-TW': '飢餓',
    definition: {
      en: 'A process, thread or request waits indefinitely because others are always chosen ahead of it.',
      'zh-TW': '行程、執行緒或請求因為總是有其他對象優先被選中，而無限期地等待下去。',
    },
  },
  aging: {
    en: 'aging',
    'zh-TW': '老化',
    definition: {
      en: 'Gradually raising the priority of a process the longer it waits, so it cannot starve.',
      'zh-TW': '隨等待時間增加而逐步提高行程的優先權，避免它發生飢餓。',
    },
  },
  'time-quantum': {
    en: 'time quantum',
    'zh-TW': '時間配額',
    definition: {
      en: 'The fixed slice of CPU time a process may use before round-robin scheduling preempts it.',
      'zh-TW': '循環排程（round-robin, RR）中，行程被搶占前可使用的固定 CPU 時間片段。',
    },
  },
  'demand-paging': {
    en: 'demand paging',
    'zh-TW': 'demand paging',
    zhGloss: '需求分頁',
    definition: {
      en: 'Loading a page into memory only when it is first referenced, instead of loading the whole program up front.',
      'zh-TW': 'page 在第一次被參照時才載入記憶體，而不是一開始就載入整個程式；中文稱需求分頁。',
    },
  },
  'page-fault': {
    en: 'page fault',
    'zh-TW': 'page fault',
    zhGloss: '分頁錯誤',
    definition: {
      en: 'An exception the CPU raises when a program touches a page that is not mapped to a valid frame, or uses a mapped page in a way its protection bits forbid (a write to a read-only page, an instruction fetch from a no-execute page); it traps into the kernel, which brings the page in, resolves it (for example by copy-on-write) or rejects the access.',
      'zh-TW':
        '程式存取未映射到有效 frame 的 page，或以保護位元不允許的方式使用已映射的 page（寫入唯讀 page、從不可執行的 page 取指令）時，CPU 產生的例外；它陷入核心，由作業系統把 page 載入、處理（例如寫入時複製）或拒絕這次存取；中文稱分頁錯誤。',
    },
  },
  thrashing: {
    en: 'thrashing',
    'zh-TW': 'thrashing',
    zhGloss: '輾轉現象',
    definition: {
      en: 'A state in which the system spends more time paging than executing because processes lack enough frames for their working sets.',
      'zh-TW':
        '行程分得的 frame 不足以容納工作集，使系統花在 paging 的時間多於執行的時間；中文稱輾轉現象。',
    },
  },
  locality: {
    en: 'locality of reference',
    'zh-TW': '區域性',
    definition: {
      en: 'The tendency of programs to reuse recently accessed data and to access nearby addresses, which makes caches and paging effective.',
      'zh-TW': '程式傾向重複使用最近存取過的資料、並存取鄰近位址，使快取與 paging 得以發揮效果。',
    },
  },
  'critical-section': {
    en: 'critical section',
    'zh-TW': '臨界區',
    definition: {
      en: 'A segment of code that accesses shared data and must not be executed by more than one thread at a time.',
      'zh-TW': '存取共享資料的一段程式碼，同一時間不得有多個執行緒同時執行。',
    },
  },
  deadlock: {
    en: 'deadlock',
    'zh-TW': '死結',
    definition: {
      en: 'A situation in which every process in a set waits for a resource held by another process in the set, so none can proceed.',
      'zh-TW': '一組行程中，每個行程都在等待該組內另一個行程持有的資源，因此全部無法繼續。',
    },
  },
  'race-condition': {
    en: 'race condition',
    'zh-TW': '競爭條件',
    definition: {
      en: 'A bug in which the result depends on the timing or interleaving of concurrent accesses to shared data.',
      'zh-TW': '結果取決於多個並行存取共享資料的時序或交錯方式的錯誤。',
    },
  },
  semaphore: {
    en: 'semaphore',
    'zh-TW': '號誌',
    definition: {
      en: 'A synchronization variable with atomic wait and signal operations, used to count resources or to enforce ordering.',
      'zh-TW': '具有不可分割的 wait 與 signal 操作的同步變數，可用來計算資源數量或強制執行順序。',
    },
  },
  interrupt: {
    en: 'interrupt',
    'zh-TW': '中斷',
    definition: {
      en: 'A signal from hardware that makes the CPU suspend the current code and run a handler.',
      'zh-TW': '來自硬體的訊號，使 CPU 暫停目前的程式並執行處理常式。',
    },
  },
  trap: {
    en: 'trap',
    'zh-TW': 'trap',
    zhGloss: '陷阱',
    definition: {
      en: 'A synchronous transfer of control to the kernel caused by the running instruction, such as a system call or breakpoint; many textbooks also call every exception a trap.',
      'zh-TW':
        '由正在執行的指令同步引起、轉移到核心的控制權轉移，例如系統呼叫或中斷點；許多教科書也把所有例外都稱為 trap。動詞寫「陷入」。',
    },
  },
  exception: {
    en: 'exception',
    'zh-TW': '例外',
    definition: {
      en: 'A synchronous event raised by the CPU while executing an instruction, such as division by zero or an invalid memory access.',
      'zh-TW': 'CPU 執行指令時同步產生的事件，例如除以零或無效的記憶體存取。',
    },
  },
  'system-call': {
    en: 'system call',
    'zh-TW': '系統呼叫',
    definition: {
      en: 'The interface through which a user program asks the kernel to perform a privileged service.',
      'zh-TW': '使用者程式請求核心執行特權服務的介面。',
    },
  },
  pcb: {
    en: 'process control block',
    'zh-TW': '行程控制區塊',
    definition: {
      en: 'The kernel data structure that holds everything the OS knows about a process: state, registers, memory maps, open files and accounting.',
      'zh-TW': '核心中記錄行程所有資訊的資料結構：狀態、暫存器、記憶體映射、開啟的檔案與統計資料。',
    },
  },
  tcb: {
    en: 'thread control block',
    'zh-TW': '執行緒控制區塊',
    definition: {
      en: "The per-thread kernel record holding a thread's state, saved registers and stack pointers.",
      'zh-TW': '核心為每個執行緒保存的紀錄，包含執行緒的狀態、暫存器與 stack pointer。',
    },
  },
  stack: {
    en: 'stack',
    'zh-TW': 'stack',
    zhGloss: '堆疊',
    definition: {
      en: "A last-in, first-out memory region holding a thread's function call frames, local variables and return addresses.",
      'zh-TW': '後進先出的記憶體區域，存放執行緒的 stack frame、區域變數與返回位址。',
    },
  },
  heap: {
    en: 'heap',
    'zh-TW': 'heap',
    zhGloss: '堆積',
    definition: {
      en: 'The memory region from which a program allocates and frees blocks dynamically at run time, for example with malloc.',
      'zh-TW': '程式在執行時期動態配置與釋放區塊（例如透過 malloc）所使用的記憶體區域。',
    },
  },
  tls: {
    en: 'thread-local storage',
    'zh-TW': '執行緒區域儲存',
    definition: {
      en: 'Storage in which each thread has its own private copy of a variable that is otherwise global in name.',
      'zh-TW': '讓每個執行緒對同名變數各自擁有一份私有副本的儲存機制。',
    },
  },
  mutex: {
    en: 'mutex',
    'zh-TW': '互斥鎖',
    definition: {
      en: 'A lock that only one thread can hold at a time; others that try to acquire it wait, usually by sleeping (blocking) rather than spinning.',
      'zh-TW':
        '同一時間只允許一個執行緒持有的鎖，其他嘗試取得的執行緒必須等待，通常是睡眠（阻塞）而不是自旋。',
    },
  },
  'mutual-exclusion': {
    en: 'mutual exclusion',
    'zh-TW': '互斥',
    definition: {
      en: 'The guarantee that at most one thread is inside a critical section at any moment.',
      'zh-TW': '任何時刻最多只有一個執行緒位於臨界區內的保證。',
    },
  },
  atomic: {
    en: 'atomic operation',
    'zh-TW': '原子操作',
    definition: {
      en: 'An operation that appears to happen all at once: no other thread can observe it half-done.',
      'zh-TW': '看起來一次完成的操作：其他執行緒不可能觀察到它做到一半的狀態。',
    },
  },
  'busy-waiting': {
    en: 'busy waiting',
    'zh-TW': '忙碌等待',
    definition: {
      en: 'Repeatedly testing a condition in a loop while holding the CPU, instead of blocking.',
      'zh-TW': '不阻塞、而是持有 CPU 並在迴圈中反覆檢查條件。',
    },
  },
  spinlock: {
    en: 'spinlock',
    'zh-TW': '自旋鎖',
    definition: {
      en: 'A lock whose waiters busy-wait until it is released; suited to very short critical sections.',
      'zh-TW': '等待者以忙碌等待直到鎖被釋放的鎖，適合非常短的臨界區。',
    },
  },
  futex: {
    en: 'futex',
    'zh-TW': 'futex',
    zhGloss: 'fast userspace mutex，快速使用者空間互斥鎖',
    definition: {
      en: 'Fast userspace mutex: a Linux primitive for building locks: the uncontended path is a user-space atomic operation, and the kernel is entered only to sleep or wake waiters.',
      'zh-TW':
        '用來建構鎖的 Linux 機制：沒有競爭時只需使用者空間的原子操作，只有要睡眠或喚醒等待者時才進入核心。',
    },
  },
  rcu: {
    en: 'RCU',
    'zh-TW': 'RCU',
    zhGloss: 'read-copy-update，讀－複製－更新',
    definition: {
      en: 'Read-copy-update: a synchronization technique in which readers run without locks while writers publish a modified copy and free the old one after all pre-existing readers are done.',
      'zh-TW':
        '讀者不需加鎖、寫者發布修改後的副本，並在所有先前的讀者結束後才釋放舊版本的同步技術。',
    },
  },
  'bounded-waiting': {
    en: 'bounded waiting',
    'zh-TW': '有限等待',
    definition: {
      en: 'A limit on how many times other threads may enter their critical sections after a thread has requested entry, so it cannot wait forever.',
      'zh-TW': '執行緒提出進入請求後，其他執行緒能先進入臨界區的次數有上限，因此不會永遠等待。',
    },
  },
  progress: {
    en: 'progress',
    'zh-TW': '前進性',
    definition: {
      en: 'If no thread is in its critical section, only threads wanting to enter take part in choosing who goes next, and the choice cannot be postponed forever.',
      'zh-TW':
        '當沒有執行緒位於臨界區時，只有想進入的執行緒參與決定誰先進入，且這個決定不能被無限期拖延。',
    },
  },
  'safe-state': {
    en: 'safe state',
    'zh-TW': '安全狀態',
    definition: {
      en: 'A state in which the OS can order the processes so that each can obtain its maximum remaining demand and finish; being safe means deadlock is avoidable.',
      'zh-TW':
        '作業系統能找到一個行程順序，使每個行程都能取得其剩餘最大需求並完成的狀態；處於安全狀態表示可以避免死結。',
    },
  },
  'page-table': {
    en: 'page table',
    'zh-TW': 'page table',
    zhGloss: '頁表',
    definition: {
      en: 'The per-process table that maps virtual page numbers to physical frames, with valid, protection and status bits.',
      'zh-TW':
        '每個行程各有一份、把 virtual page number 映射到 frame 的表，並含有效、保護與狀態位元；中文稱頁表。',
    },
  },
  tlb: {
    en: 'translation look-aside buffer',
    'zh-TW': '轉譯後備緩衝區',
    definition: {
      en: 'A small, fast hardware cache of recent page-table entries that avoids the page-table walk (one memory access per level) for most address translations.',
      'zh-TW':
        '快取近期 page-table entry 的小型高速硬體，使多數位址轉譯不必走一遍 page table（每一層各讀一次記憶體）。',
    },
  },
  'hashed-page-table': {
    en: 'hashed page table',
    'zh-TW': 'hashed page table',
    zhGloss: '雜湊頁表',
    definition: {
      en: 'A page table indexed by a hash of the virtual page number, with chained entries to resolve collisions; common for sparse large address spaces.',
      'zh-TW':
        '以 virtual page number 的雜湊值為索引、用串列解決碰撞的 page table，常用於稀疏的大型位址空間。',
    },
  },
  'inverted-page-table': {
    en: 'inverted page table',
    'zh-TW': 'inverted page table',
    zhGloss: '反向頁表',
    definition: {
      en: 'A single system-wide table with one entry per physical frame that records which process and page occupies it.',
      'zh-TW': '全系統只有一份的表格，每個 frame 一個項目，記錄占用該 frame 的行程與 page。',
    },
  },
  segment: {
    en: 'segment',
    'zh-TW': 'segment',
    zhGloss: '段',
    definition: {
      en: 'A logical unit of a program, such as code, stack or a data array, with its own base and limit.',
      'zh-TW': '程式的邏輯單位（例如程式碼、stack 或資料陣列），各自擁有基底與界限；中文稱段。',
    },
  },
  segmentation: {
    en: 'segmentation',
    'zh-TW': 'segmentation',
    zhGloss: '分段',
    definition: {
      en: 'A memory-management scheme that divides the address space into variable-sized segments and translates (segment, offset) addresses.',
      'zh-TW':
        '把位址空間切成大小不一的 segment，並轉譯（segment，位移）位址的記憶體管理方式；中文稱分段。',
    },
  },
  frame: {
    en: 'frame',
    'zh-TW': 'frame',
    zhGloss: '頁框',
    definition: {
      en: 'A fixed-size block of physical memory that holds one page.',
      'zh-TW': '實體記憶體中容納一個 page 的固定大小區塊；中文稱頁框。',
    },
  },
  'huge-page': {
    en: 'huge page',
    'zh-TW': 'huge page',
    zhGloss: '大頁',
    definition: {
      en: 'A page much larger than the base page size (for example 2 MiB or 1 GiB on x86-64) that lets one TLB (translation look-aside buffer) entry cover more memory.',
      'zh-TW':
        '遠大於基本 page size 的 page（例如 x86-64 上的 2 MiB 或 1 GiB），使單一 TLB（translation look-aside buffer，轉譯後備緩衝區）項目能涵蓋更多記憶體。',
    },
  },
  'internal-fragmentation': {
    en: 'internal fragmentation',
    'zh-TW': '內部碎片',
    definition: {
      en: 'Memory wasted inside an allocated block because the block is larger than what was requested, such as the unused tail of a page.',
      'zh-TW': '已配置區塊比實際需求大，而在區塊內部浪費的記憶體，例如 page 尾端用不到的部分。',
    },
  },
  'external-fragmentation': {
    en: 'external fragmentation',
    'zh-TW': '外部碎片',
    definition: {
      en: 'Free memory split into many small gaps between allocations, so a large request fails even though enough total space is free.',
      'zh-TW': '空閒記憶體被切成許多分散的小空隙，使得即使總量足夠，大的配置請求仍然失敗。',
    },
  },
  'device-controller': {
    en: 'device controller',
    'zh-TW': '裝置控制器',
    definition: {
      en: 'The hardware that operates a device and exposes registers through which the CPU controls it.',
      'zh-TW': '操作裝置並提供暫存器讓 CPU 控制該裝置的硬體。',
    },
  },
  'device-register': {
    en: 'device register',
    'zh-TW': '裝置暫存器',
    definition: {
      en: 'A control, status or data register on a device controller that software reads or writes to operate the device.',
      'zh-TW': '裝置控制器上的控制、狀態或資料暫存器，軟體透過讀寫它們來操作裝置。',
    },
  },
  'device-driver': {
    en: 'device driver',
    'zh-TW': '裝置驅動程式',
    definition: {
      en: 'Kernel code that knows one kind of device and presents it to the rest of the OS through a uniform interface.',
      'zh-TW': '了解某一類裝置、並以統一介面向作業系統其餘部分呈現該裝置的核心程式碼。',
    },
  },
  'port-mapped-io': {
    en: 'port-mapped I/O',
    'zh-TW': '埠映射 I/O',
    definition: {
      en: 'Device registers live in a separate I/O address space and are accessed with special instructions such as in and out.',
      'zh-TW': '裝置暫存器位於獨立的 I/O 位址空間，並以 in、out 等專用指令存取。',
    },
  },
  'memory-mapped-io': {
    en: 'memory-mapped I/O',
    'zh-TW': '記憶體映射 I/O',
    definition: {
      en: 'Device registers are mapped into the ordinary physical address space and accessed with normal load and store instructions.',
      'zh-TW': '裝置暫存器映射到一般的實體位址空間，以一般的載入與儲存指令存取。',
    },
  },
  polling: {
    en: 'polling',
    'zh-TW': '輪詢',
    definition: {
      en: "The CPU repeatedly reads a device's status register to find out whether it is ready.",
      'zh-TW': 'CPU 反覆讀取裝置的狀態暫存器，以得知裝置是否就緒。',
    },
  },
  dma: {
    en: 'direct memory access',
    'zh-TW': '直接記憶體存取',
    definition: {
      en: 'A transfer method in which a DMA controller moves data between a device and memory by itself and interrupts the CPU only when the whole transfer is done.',
      'zh-TW': '由控制器自行在裝置與記憶體之間搬移資料，並在整個傳輸完成時才中斷 CPU 的機制。',
    },
  },
  isr: {
    en: 'interrupt service routine',
    'zh-TW': 'ISR',
    zhGloss: 'interrupt service routine，中斷處理常式',
    definition: {
      en: 'The handler that the CPU runs when a particular interrupt arrives.',
      'zh-TW': '特定中斷發生時 CPU 所執行的處理常式，中文稱中斷處理常式。',
    },
  },
  'programmed-io': {
    en: 'programmed I/O',
    'zh-TW': '程式化 I/O',
    definition: {
      en: 'The CPU itself moves every byte or word between the device and memory, typically while polling.',
      'zh-TW': '由 CPU 親自在裝置與記憶體之間搬移每個位元組或字組，通常搭配輪詢。',
    },
  },
  'cycle-stealing': {
    en: 'cycle stealing',
    'zh-TW': '週期竊取',
    definition: {
      en: "A DMA (direct memory access) controller takes bus cycles from the CPU, which briefly delays the CPU's memory accesses.",
      'zh-TW':
        'DMA（direct memory access，直接記憶體存取）控制器向 CPU 借用匯流排週期，使 CPU 的記憶體存取短暫延遲。',
    },
  },
  'blocking-io': {
    en: 'blocking I/O',
    'zh-TW': '阻塞式 I/O',
    definition: {
      en: 'An I/O call that suspends the calling thread until the operation completes.',
      'zh-TW': '會讓呼叫的執行緒暫停，直到操作完成才返回的 I/O 呼叫。',
    },
  },
  'nonblocking-io': {
    en: 'non-blocking I/O',
    'zh-TW': '非阻塞式 I/O',
    definition: {
      en: 'An I/O call that returns immediately with whatever could be done right now, possibly nothing.',
      'zh-TW': '立即返回、只完成當下做得到的部分（可能什麼都沒做）的 I/O 呼叫。',
    },
  },
  'asynchronous-io': {
    en: 'asynchronous I/O',
    'zh-TW': '非同步 I/O',
    definition: {
      en: 'An I/O call that starts the operation and returns at once; the caller is notified later when it has completed.',
      'zh-TW': '啟動操作後立即返回，完成後再通知呼叫者的 I/O 呼叫。',
    },
  },
  'vectored-io': {
    en: 'vectored I/O',
    'zh-TW': '向量式 I/O',
    definition: {
      en: 'One system call that reads into or writes from several separate buffers, such as readv and writev.',
      'zh-TW': '一次系統呼叫就對多個分離的緩衝區進行讀取或寫入，例如 readv 與 writev。',
    },
  },
  'block-device': {
    en: 'block device',
    'zh-TW': '區塊裝置',
    definition: {
      en: 'A device accessed in fixed-size blocks that can be addressed randomly, such as a disk.',
      'zh-TW': '以固定大小區塊存取、可隨機定址的裝置，例如磁碟。',
    },
  },
  'character-device': {
    en: 'character device',
    'zh-TW': '字元裝置',
    definition: {
      en: 'A device that delivers or accepts a stream of bytes in order, such as a keyboard or serial port.',
      'zh-TW': '依序傳入或接收位元組串流的裝置，例如鍵盤或序列埠。',
    },
  },
  buffering: {
    en: 'buffering',
    'zh-TW': '緩衝',
    definition: {
      en: 'Holding data in memory while it moves between two parties of different speeds or sizes.',
      'zh-TW': '資料在速度或單位大小不同的兩端之間傳遞時，暫存在記憶體中。',
    },
  },
  'double-buffering': {
    en: 'double buffering',
    'zh-TW': '雙重緩衝',
    definition: {
      en: 'Using two buffers so one is filled while the other is consumed, decoupling producer and consumer.',
      'zh-TW': '使用兩個緩衝區，一個填入的同時另一個被消耗，使生產者與消費者互不等待。',
    },
  },
  caching: {
    en: 'caching',
    'zh-TW': '快取',
    definition: {
      en: 'Keeping a copy of frequently used data in faster storage so later accesses are cheaper.',
      'zh-TW': '把常用資料的副本放在較快的儲存體中，使之後的存取成本較低。',
    },
  },
  'page-cache': {
    en: 'page cache',
    'zh-TW': 'page cache',
    zhGloss: '分頁快取',
    definition: {
      en: 'Main-memory pages that hold file data, so repeated reads and writes avoid going to the disk.',
      'zh-TW': '主記憶體中存放檔案資料的 page，讓重複的讀寫不必每次都存取磁碟；中文稱分頁快取。',
    },
  },
  'wait-queue': {
    en: 'wait queue',
    'zh-TW': '等待佇列',
    definition: {
      en: 'A list of threads sleeping until a particular event happens; the event wakes them.',
      'zh-TW': '睡眠等待某個事件的執行緒串列，事件發生時會將它們喚醒。',
    },
  },
  spooling: {
    en: 'spooling',
    'zh-TW': 'spooling',
    zhGloss: '多工緩衝',
    definition: {
      en: 'Buffering output for a device that cannot interleave requests, such as a printer, on disk so jobs are served one at a time.',
      'zh-TW': '把無法交錯處理請求之裝置（例如印表機）的輸出先緩衝在磁碟上，讓工作逐一被處理。',
    },
  },
  'zero-copy': {
    en: 'zero-copy',
    'zh-TW': '零複製',
    definition: {
      en: 'Moving data without the CPU copying it between buffers. Loosely, any path that avoids user-space copies, such as sendfile() from a file to the network or splice() between a file and a pipe; strictly, only when no CPU copy remains, as with sendfile() to a network card that gathers page-cache pages by scatter-gather DMA (direct memory access).',
      'zh-TW':
        '傳遞資料時不由 CPU 在緩衝區之間複製。廣義指不經過使用者空間複製的路徑，例如用 sendfile() 把檔案送到網路，或用 splice() 在檔案與 pipe 之間搬移；嚴格來說要連核心內的 CPU 複製也省掉，例如網路卡以分散—聚集 DMA（direct memory access，直接記憶體存取）直接讀取 page cache 的 sendfile()。',
    },
  },
  'interrupt-coalescing': {
    en: 'interrupt coalescing',
    'zh-TW': '中斷合併',
    definition: {
      en: 'Combining several events into one interrupt to cut per-interrupt overhead, at the price of some added latency.',
      'zh-TW': '把多個事件合併成一次中斷以降低每次中斷的成本，代價是增加一些延遲。',
    },
  },
  concurrency: {
    en: 'concurrency',
    'zh-TW': '並行',
    definition: {
      en: 'Several tasks making progress during overlapping periods, whether or not they run at the same instant.',
      'zh-TW': '多個工作在重疊的期間內都有進展，不論它們是否在同一瞬間執行。',
    },
  },
  parallelism: {
    en: 'parallelism',
    'zh-TW': '平行',
    definition: {
      en: 'Several tasks literally executing at the same instant on different processors or cores.',
      'zh-TW': '多個工作在不同處理器或 CPU 核心上於同一瞬間真正同時執行。',
    },
  },
  'copy-on-write': {
    en: 'copy-on-write',
    'zh-TW': '寫入時複製',
    definition: {
      en: 'Sharing pages between processes until one writes; then the writer receives its own private copy. File systems such as ZFS and Btrfs apply the same idea to disk blocks: an update is written to a new block instead of overwriting the old one.',
      'zh-TW':
        '行程之間共享 page，直到其中一方寫入時，寫入者才取得自己的私有副本。ZFS、Btrfs 等檔案系統把同樣的想法用在磁碟區塊：更新寫到新區塊，而不是覆寫舊區塊。',
    },
  },
  namespace: {
    en: 'namespace',
    'zh-TW': 'namespace',
    zhGloss: '命名空間',
    definition: {
      en: 'In Linux, a kernel feature that gives a group of processes their own view of a global resource such as process IDs, mounts or the network.',
      'zh-TW':
        'Linux 核心的功能，使一組行程對全域資源（例如行程編號、掛載點或網路）擁有各自獨立的視野。',
    },
  },
  'convoy-effect': {
    en: 'convoy effect',
    'zh-TW': '護航效應',
    definition: {
      en: 'Short processes pile up behind one long CPU-bound process, as in FCFS (first-come, first-served) scheduling, and the CPU and devices are used unevenly.',
      'zh-TW':
        '短行程堆積在一個長的 CPU-bound 行程後面（如先到先服務排程），造成 CPU 與裝置使用不均。',
    },
  },
  'exponential-averaging': {
    en: 'exponential averaging',
    'zh-TW': '指數平均法',
    definition: {
      en: 'Predicting the next CPU burst as a weighted average of the last measured burst and the previous prediction.',
      'zh-TW':
        '把上一次實測的 CPU burst 時間與先前的預測值做加權平均，來預測下一次的 CPU burst 時間。',
    },
  },
  'proportional-share': {
    en: 'proportional-share scheduling',
    'zh-TW': '比例分享排程',
    definition: {
      en: 'A policy that gives each process a share of the CPU in proportion to an assigned weight or ticket count.',
      'zh-TW': '依據指定的權重或彩券數，按比例分配 CPU 給各行程的排程策略。',
    },
  },
  'lottery-scheduling': {
    en: 'lottery scheduling',
    'zh-TW': '樂透排程',
    definition: {
      en: 'Each process holds tickets; the scheduler draws one at random, so CPU share is proportional to tickets in expectation.',
      'zh-TW': '每個行程持有彩券，排程器隨機抽出一張，因此 CPU 份額在期望值上與彩券數成正比。',
    },
  },
  'stride-scheduling': {
    en: 'stride scheduling',
    'zh-TW': '步幅排程',
    definition: {
      en: 'A deterministic proportional-share scheduler: each process advances by a stride inversely proportional to its tickets, and the smallest pass runs next.',
      'zh-TW':
        '確定性的比例分享排程器：每個行程每次前進的步幅與彩券數成反比，下一個執行的是累計值最小者。',
    },
  },
  pcs: {
    en: 'process-contention scope',
    'zh-TW': '行程競爭範圍',
    definition: {
      en: 'Thread competition for the CPU among threads of the same process, as scheduled by the thread library.',
      'zh-TW': '同一行程內的執行緒之間競爭 CPU，由執行緒函式庫負責排程。',
    },
  },
  scs: {
    en: 'system-contention scope',
    'zh-TW': '系統競爭範圍',
    definition: {
      en: 'Thread competition for the CPU against all threads in the system, as scheduled by the kernel.',
      'zh-TW': '執行緒與系統中所有執行緒競爭 CPU，由核心負責排程。',
    },
  },
  'processor-affinity': {
    en: 'processor affinity',
    'zh-TW': '處理器親和性',
    definition: {
      en: 'A preference or requirement that a process keep running on the same CPU so its cached data stays useful.',
      'zh-TW': '讓行程盡量（或必須）持續在同一顆 CPU 上執行，使其快取資料仍然有用的偏好或限制。',
    },
  },
  'load-balancing': {
    en: 'load balancing',
    'zh-TW': '負載平衡',
    definition: {
      en: 'Spreading runnable threads evenly across CPUs, by pushing work from busy ones or pulling it to idle ones.',
      'zh-TW':
        '把可執行的執行緒平均分散到各 CPU，方式是從忙碌的 CPU 推出工作，或由閒置的 CPU 拉取工作。',
    },
  },
  numa: {
    en: 'NUMA',
    'zh-TW': '非均勻記憶體存取',
    definition: {
      en: 'Non-uniform memory access: a multiprocessor memory design in which a CPU reaches its local memory faster than memory attached to other CPUs.',
      'zh-TW': '多處理器的記憶體設計，CPU 存取本地記憶體比存取其他 CPU 的記憶體更快。',
    },
  },
  smt: {
    en: 'simultaneous multithreading',
    'zh-TW': '同時多執行緒',
    definition: {
      en: 'A core running several hardware threads at once that share its execution units, hiding stalls such as cache misses.',
      'zh-TW': '單一 CPU 核心同時執行多個硬體執行緒並共用其執行單元，以隱藏快取未命中等停頓。',
    },
  },
  'rate-monotonic': {
    en: 'rate-monotonic scheduling',
    'zh-TW': '速率單調排程',
    definition: {
      en: "A static-priority real-time policy: the shorter a task's period, the higher its priority.",
      'zh-TW': '靜態優先權的即時排程策略：任務的週期越短，優先權越高。',
    },
  },
  edf: {
    en: 'earliest-deadline-first scheduling',
    'zh-TW': '最早截止時間優先排程',
    definition: {
      en: 'A dynamic-priority real-time policy that always runs the ready task with the nearest absolute deadline.',
      'zh-TW': '動態優先權的即時排程策略，永遠執行絕對截止時間最近的就緒任務。',
    },
  },
  cfs: {
    en: 'Completely Fair Scheduler',
    'zh-TW': '完全公平排程器',
    definition: {
      en: 'The Linux scheduler from 2.6.23 to 6.5, which runs the task with the smallest virtual runtime.',
      'zh-TW': 'Linux 2.6.23 至 6.5 使用的排程器，執行虛擬執行時間最小的任務。',
    },
  },
  eevdf: {
    en: 'Earliest Eligible Virtual Deadline First',
    'zh-TW': '最早合格虛擬截止時間優先',
    definition: {
      en: 'The Linux scheduler since 6.6: among tasks eligible for their fair share, it runs the one with the earliest virtual deadline.',
      'zh-TW':
        'Linux 6.6 起使用的排程器：在合格（已用的 CPU 時間未超過公平份額）的任務中，執行虛擬截止時間最早者。',
    },
  },
  vruntime: {
    en: 'virtual runtime',
    'zh-TW': '虛擬執行時間',
    definition: {
      en: 'The CPU time a task has used, scaled by its weight, which the fair scheduler uses to decide who is owed the CPU.',
      'zh-TW': '任務已使用的 CPU 時間再依權重縮放後的值，公平排程器據此判斷誰最該取得 CPU。',
    },
  },
  'littles-law': {
    en: "Little's law",
    'zh-TW': '利特爾法則',
    definition: {
      en: 'In a stable system, the average number of items equals the arrival rate times the average time each spends in the system (n = \u03bb \u00d7 W).',
      'zh-TW':
        '在穩定的系統中，平均項目數等於到達率乘以每個項目在系統內的平均停留時間（n = λ × W）。',
    },
  },
  'least-privilege': {
    en: 'principle of least privilege',
    'zh-TW': '最小權限原則',
    definition: {
      en: 'Give each program or user only the access it needs to do its job, and no more.',
      'zh-TW': '只授予每個程式或使用者完成工作所需的存取權限，不多給。',
    },
  },
  'protection-domain': {
    en: 'protection domain',
    'zh-TW': 'protection domain',
    zhGloss: '保護域',
    definition: {
      en: 'The set of objects a process may access and the operations allowed on each.',
      'zh-TW': '行程可以存取的物件集合，以及對每個物件允許的操作。',
    },
  },
  mechanism: {
    en: 'mechanism',
    'zh-TW': '機制',
    definition: {
      en: 'How something is done: the tool that carries out a decision, such as the timer interrupt and the context switch.',
      'zh-TW': '事情怎麼做：實際執行某個決定的工具，例如計時器中斷與 context switch。',
    },
  },
  policy: {
    en: 'policy',
    'zh-TW': '政策',
    definition: {
      en: 'What should be decided: the choice of how a mechanism is used, such as which process runs next or how long its time slice is.',
      'zh-TW': '應該決定什麼：選擇如何使用某個機制，例如下一個執行哪個行程、時間配額多長。',
    },
  },
  'protection-ring': {
    en: 'protection ring',
    'zh-TW': 'protection ring',
    zhGloss: '保護環',
    definition: {
      en: 'A hardware privilege level; inner rings can do more, and code in an outer ring must go through a gate to use inner-ring services.',
      'zh-TW':
        '硬體的特權等級；內層 ring 權限較大，外層 ring 的程式碼必須經過 gate 才能使用內層的服務。',
    },
  },
  'call-gate': {
    en: 'call gate',
    'zh-TW': 'call gate',
    zhGloss: '呼叫閘',
    definition: {
      en: 'A controlled entry point through which code at a lower privilege level can call code at a higher one.',
      'zh-TW': '讓低特權等級的程式碼呼叫高特權等級程式碼的受控進入點。',
    },
  },
  confidentiality: {
    en: 'confidentiality',
    'zh-TW': '機密性',
    definition: {
      en: 'Only authorized parties can read the information.',
      'zh-TW': '只有獲得授權的對象才能讀取資訊。',
    },
  },
  integrity: {
    en: 'integrity',
    'zh-TW': '完整性',
    definition: {
      en: 'Information is changed only by authorized parties and in authorized ways.',
      'zh-TW': '資訊只會由獲得授權的對象、以被允許的方式修改。',
    },
  },
  availability: {
    en: 'availability',
    'zh-TW': '可用性',
    definition: {
      en: 'Authorized users can use the system and its data when they need to.',
      'zh-TW': '獲得授權的使用者在需要時能使用系統及其資料。',
    },
  },
  'attack-surface': {
    en: 'attack surface',
    'zh-TW': '攻擊面',
    definition: {
      en: 'The sum of all the points where an attacker could try to give input to or extract data from a system.',
      'zh-TW': '攻擊者可能嘗試向系統輸入資料或從中取得資料的所有入口總和。',
    },
  },
  'buffer-overflow': {
    en: 'buffer overflow',
    'zh-TW': '緩衝區溢位',
    definition: {
      en: 'Writing past the end of a buffer so adjacent memory, such as a return address, is overwritten.',
      'zh-TW': '寫入超過緩衝區的結尾，使相鄰的記憶體（例如返回位址）被覆寫。',
    },
  },
  hypervisor: {
    en: 'hypervisor',
    'zh-TW': 'hypervisor',
    zhGloss: '虛擬機器監視器',
    definition: {
      en: 'Software or firmware that creates virtual machines and shares the physical hardware among them; also called a virtual machine monitor (VMM).',
      'zh-TW':
        '建立虛擬機器並讓它們共用實體硬體的軟體或韌體，中文稱虛擬機器監視器（virtual machine monitor，VMM）。',
    },
  },
  'virtual-machine': {
    en: 'virtual machine',
    'zh-TW': '虛擬機器',
    definition: {
      en: 'A software-defined computer, with its own virtual CPU, memory and devices, that runs a complete guest operating system.',
      'zh-TW': '由軟體定義的電腦，擁有自己的虛擬 CPU、記憶體與裝置，可執行完整的客體作業系統。',
    },
  },
  guest: {
    en: 'guest',
    'zh-TW': '客體',
    definition: {
      en: 'The operating system, and its applications, running inside a virtual machine.',
      'zh-TW': '在虛擬機器內執行的作業系統及其應用程式。',
    },
  },
  host: {
    en: 'host',
    'zh-TW': '主機',
    definition: {
      en: 'The physical machine, and the software layer on it, that runs virtual machines or containers.',
      'zh-TW': '執行虛擬機器或容器的實體機器及其上的軟體層。',
    },
  },
  container: {
    en: 'container',
    'zh-TW': '容器',
    definition: {
      en: 'A group of processes isolated by the host kernel, using namespaces and resource limits, that share that kernel rather than running their own.',
      'zh-TW':
        '由主機核心以 namespace 與資源限制隔離的一組行程，它們共用主機核心而不是各自執行一個核心。',
    },
  },
  syndrome: {
    en: 'syndrome',
    'zh-TW': 'syndrome',
    zhGloss: '症狀值',
    definition: {
      en: 'The pattern of failed parity checks an error-correcting code computes on receipt; zero means no detected error, and for a Hamming code it names the flipped bit when exactly one bit flipped (with two flipped bits it points at a wrong bit, unless SEC-DED (single-error correction, double-error detection) adds a parity bit that detects the double error).',
      'zh-TW':
        '接收端重新計算同位檢查後，由失敗的檢查組成的值；為零代表沒有偵測到錯誤，在漢明碼中，若只翻轉一個位元，它正好指出那個位元（翻轉兩個位元時會指向錯的位元，除非多加一個同位位元的 SEC-DED（single-error correction, double-error detection）偵測出雙位元錯誤）。',
    },
  },
  checksum: {
    en: 'checksum',
    'zh-TW': '檢查碼',
    definition: {
      en: 'A short value computed from a block of data and stored or sent with it, so a later mismatch reveals corruption.',
      'zh-TW': '由一段資料計算出的短值，與資料一起儲存或傳送；之後重算不一致就代表資料損毀。',
    },
  },
  'dynamic-linker': {
    en: 'dynamic linker',
    'zh-TW': '動態連結器',
    definition: {
      en: 'The user-space loader (ld.so on Linux) that maps a program’s shared libraries at startup and resolves its calls into them.',
      'zh-TW':
        '使用者空間的載入器（Linux 上為 ld.so），在程式啟動時映射它需要的共享函式庫，並解析對它們的呼叫。',
    },
  },
  bucket: {
    en: 'bucket',
    'zh-TW': '桶',
    definition: {
      en: 'One slot of a hash table, holding the chain of entries whose keys hash to it; spreading keys over buckets is called bucketing.',
      'zh-TW': '雜湊表中的一格，存放雜湊到這一格的項目所串成的鏈；把鍵分散到各個桶稱為分桶。',
    },
  },
  'free-space-grouping': {
    en: 'grouping',
    'zh-TW': '分組',
    definition: {
      en: 'A free-space method in which one free block stores the addresses of several other free blocks, the last of which continues the list.',
      'zh-TW':
        '一種空閒空間管理方法：一個空閒區塊存放其他多個空閒區塊的位址，其中最後一個再接續這份串列。',
    },
  },
  'free-space-counting': {
    en: 'counting',
    'zh-TW': '計數',
    definition: {
      en: 'A free-space method that records each run of contiguous free blocks as its first block and length.',
      'zh-TW': '一種空閒空間管理方法：把每段連續的空閒區塊記成「起始區塊與長度」。',
    },
  },
  'cpu-core': {
    en: 'CPU core',
    'zh-TW': 'CPU 核心',
    definition: {
      en: 'One independent processing unit of a CPU chip, with its own registers and execution pipeline.',
      'zh-TW':
        'CPU 晶片中能獨立執行指令的處理單元，擁有自己的暫存器與執行管線；不要與作業系統的核心（kernel）混淆。',
    },
  },
  'user-mode': {
    en: 'user mode',
    'zh-TW': '使用者模式',
    definition: {
      en: 'The unprivileged CPU mode in which application code runs and privileged instructions are refused.',
      'zh-TW': '應用程式執行時所處的非特權 CPU 模式，特權指令在此模式下會被拒絕。',
    },
  },
  'kernel-mode': {
    en: 'kernel mode',
    'zh-TW': '核心模式',
    definition: {
      en: 'The privileged CPU mode in which the kernel runs and may execute any instruction.',
      'zh-TW': '核心執行時所處的特權 CPU 模式，可以執行任何指令。',
    },
  },
  'dual-mode': {
    en: 'dual-mode operation',
    'zh-TW': '雙模式',
    definition: {
      en: 'Running the CPU in either user mode or kernel mode, so that only the kernel can perform privileged operations.',
      'zh-TW': '讓 CPU 處於使用者模式或核心模式之一，使只有核心能執行特權操作的設計。',
    },
  },
  'privileged-instruction': {
    en: 'privileged instruction',
    'zh-TW': '特權指令',
    definition: {
      en: 'An instruction that the CPU executes only in kernel mode, such as disabling interrupts or loading the page-table base register.',
      'zh-TW': '只在核心模式下才會執行的指令，例如關閉中斷或載入 page table 基底暫存器。',
    },
  },
  'mode-bit': {
    en: 'mode bit',
    'zh-TW': '模式位元',
    definition: {
      en: 'A CPU status bit that records whether the processor is currently in user mode or kernel mode.',
      'zh-TW': '記錄處理器目前位於使用者模式還是核心模式的 CPU 狀態位元。',
    },
  },
  'interrupt-vector-table': {
    en: 'interrupt vector table',
    'zh-TW': '中斷向量表',
    definition: {
      en: 'A table indexed by interrupt number that holds the address of the handler for each interrupt or exception.',
      'zh-TW': '以中斷編號為索引、存放每種中斷或例外之處理常式位址的表。',
    },
  },
  bootloader: {
    en: 'bootloader',
    'zh-TW': '開機載入程式',
    definition: {
      en: 'The small program that firmware starts at power-on to load the kernel into memory and jump to it.',
      'zh-TW': '開機時由韌體啟動、負責把核心載入記憶體並跳去執行的小程式。',
    },
  },
  firmware: {
    en: 'firmware',
    'zh-TW': '韌體',
    definition: {
      en: 'Software stored in non-volatile memory on the board or a device, such as UEFI (Unified Extensible Firmware Interface) or a disk controller program.',
      'zh-TW':
        '存放在主機板或裝置的非揮發性記憶體中的軟體，例如 UEFI（Unified Extensible Firmware Interface）或磁碟控制器的程式。',
    },
  },
  bus: {
    en: 'bus',
    'zh-TW': '匯流排',
    definition: {
      en: 'A shared set of wires and a protocol that connects the CPU, memory and device controllers.',
      'zh-TW': '連接 CPU、記憶體與裝置控制器的一組共享線路及其通訊協定。',
    },
  },
  'cache-line': {
    en: 'cache line',
    'zh-TW': 'cache line',
    zhGloss: '快取行',
    definition: {
      en: 'The fixed-size block (often 64 bytes) in which data moves between memory and a CPU cache.',
      'zh-TW': '資料在記憶體與 CPU 快取之間搬移的固定大小單位，常見為 64 位元組。',
    },
  },
  'cache-coherence': {
    en: 'cache coherence',
    'zh-TW': '快取一致性',
    definition: {
      en: 'The guarantee that all CPU caches agree on the value of each memory location, kept by a hardware protocol.',
      'zh-TW': '由硬體協定維持、讓各 CPU 的快取對同一記憶體位置的值看法一致的保證。',
    },
  },
  multiprogramming: {
    en: 'multiprogramming',
    'zh-TW': 'multiprogramming',
    zhGloss: '多元程式',
    definition: {
      en: 'Keeping several jobs in memory at once so the CPU can run another one whenever the current one waits for I/O.',
      'zh-TW':
        '同時把多個工作放在記憶體中，目前的工作等待 I/O 時，CPU 就改執行另一個；中文稱多元程式。',
    },
  },
  'time-sharing': {
    en: 'time sharing',
    'zh-TW': '分時',
    definition: {
      en: 'Switching the CPU among users or processes so often that each interactive user gets a quick response.',
      'zh-TW': '讓 CPU 在多個使用者或行程之間頻繁切換，使每位互動使用者都能很快得到回應。',
    },
  },
  microkernel: {
    en: 'microkernel',
    'zh-TW': '微核心',
    definition: {
      en: 'A kernel that keeps only basic mechanisms such as address spaces, interprocess communication (IPC) and scheduling, and runs drivers and file systems as user-space servers.',
      'zh-TW':
        '只保留位址空間、行程間通訊、排程等基本機制，而把驅動程式與檔案系統當成使用者空間伺服器執行的核心。',
    },
  },
  'monolithic-kernel': {
    en: 'monolithic kernel',
    'zh-TW': '單體式核心',
    definition: {
      en: 'A kernel in which all OS services run together in one address space in kernel mode.',
      'zh-TW': '所有作業系統服務都在同一個位址空間、以核心模式一起執行的核心。',
    },
  },
  'loadable-kernel-module': {
    en: 'loadable kernel module',
    'zh-TW': '可載入核心模組',
    definition: {
      en: 'Kernel code, such as a driver, that can be linked into the running kernel and removed without rebooting.',
      'zh-TW': '可以在不重新開機的情況下連結進執行中的核心、也能再移除的核心程式碼，例如驅動程式。',
    },
  },
  'memory-layout': {
    en: 'memory layout',
    'zh-TW': '記憶體布局',
    definition: {
      en: "How a process's address space is arranged into text, data, heap and stack regions.",
      'zh-TW': '行程的位址空間如何排成程式碼、資料、heap 與 stack 等區域。',
    },
  },
  shell: {
    en: 'shell',
    'zh-TW': 'shell',
    zhGloss: '殼層',
    definition: {
      en: 'The command interpreter that reads user commands and starts programs to carry them out.',
      'zh-TW': '讀取使用者命令並啟動程式來執行它們的命令直譯器；中文稱殼層。',
    },
  },
  'zombie-process': {
    en: 'zombie process',
    'zh-TW': '殭屍行程',
    definition: {
      en: 'A process that has terminated but whose exit status has not yet been collected by its parent with wait.',
      'zh-TW': '已經終止、但父行程還沒用 wait 收取其結束狀態的行程。',
    },
  },
  'orphan-process': {
    en: 'orphan process',
    'zh-TW': '孤兒行程',
    definition: {
      en: 'A process whose parent has terminated; it is adopted by init or a subreaper.',
      'zh-TW': '父行程已經終止的行程，會由 init 或 subreaper 收養。',
    },
  },
  daemon: {
    en: 'daemon',
    'zh-TW': '常駐程式',
    definition: {
      en: 'A background process with no controlling terminal that provides a service, such as a print spooler.',
      'zh-TW': '沒有控制終端、在背景提供服務的行程，例如列印 spooler（列印多工緩衝常駐程式）。',
    },
  },
  'long-term-scheduler': {
    en: 'long-term scheduler',
    'zh-TW': '長程排程器',
    definition: {
      en: 'The scheduler that decides which jobs are admitted into memory, and so controls the degree of multiprogramming.',
      'zh-TW': '決定哪些工作可以被接納進記憶體的排程器，因此控制 degree of multiprogramming。',
    },
  },
  'short-term-scheduler': {
    en: 'short-term scheduler',
    'zh-TW': '短程排程器',
    definition: {
      en: 'The CPU scheduler, which picks the next ready process to run and runs very often.',
      'zh-TW': '從就緒行程中挑出下一個執行者的 CPU 排程器，執行得非常頻繁。',
    },
  },
  'medium-term-scheduler': {
    en: 'medium-term scheduler',
    'zh-TW': '中程排程器',
    definition: {
      en: 'The scheduler that swaps processes out of memory and back in to adjust the memory load.',
      'zh-TW': '把行程換出記憶體、之後再換入，以調整記憶體負載的排程器。',
    },
  },
  signal: {
    en: 'signal',
    'zh-TW': '訊號',
    definition: {
      en: 'A UNIX notification sent to a process to report an event, such as SIGINT or SIGCHLD.',
      'zh-TW': 'UNIX 中送給行程、用來告知某個事件發生的通知，例如 SIGINT 或 SIGCHLD。',
    },
  },
  'signal-handler': {
    en: 'signal handler',
    'zh-TW': '訊號處理常式',
    definition: {
      en: 'A function the process registers to run when a particular signal is delivered.',
      'zh-TW': '行程註冊、在特定訊號送達時執行的函式。',
    },
  },
  'shared-memory': {
    en: 'shared memory',
    'zh-TW': '共享記憶體',
    definition: {
      en: 'An interprocess communication (IPC) method in which processes map the same physical memory and communicate by reading and writing it.',
      'zh-TW': '讓行程映射同一塊實體記憶體、直接讀寫它來溝通的行程間通訊方式。',
    },
  },
  'message-passing': {
    en: 'message passing',
    'zh-TW': '訊息傳遞',
    definition: {
      en: 'An interprocess communication (IPC) method in which processes exchange data through send and receive operations provided by the kernel.',
      'zh-TW': '透過核心提供的 send 與 receive 操作交換資料的行程間通訊方式。',
    },
  },
  mailbox: {
    en: 'mailbox',
    'zh-TW': '信箱',
    definition: {
      en: 'An object, usually kept by the kernel, that holds messages for indirect communication; senders and receivers name the mailbox, not each other.',
      'zh-TW':
        '間接通訊時存放訊息的物件（通常由核心保存）；傳送端與接收端指名信箱，而不是指名對方。',
    },
  },
  pipe: {
    en: 'pipe',
    'zh-TW': 'pipe',
    zhGloss: '管道',
    definition: {
      en: 'A one-way byte stream between processes, with a kernel buffer between the write end and the read end.',
      'zh-TW': '行程之間的單向位元組串流，寫入端與讀取端之間有一個核心緩衝區。',
    },
  },
  socket: {
    en: 'socket',
    'zh-TW': 'socket',
    zhGloss: '通訊端',
    definition: {
      en: 'An endpoint for communication, named by an address such as an IP address and port, used between processes on the same or different machines.',
      'zh-TW':
        '通訊的端點，以 IP 位址加埠等位址命名，可用於同一台或不同機器上的行程之間；中文稱通訊端。',
    },
  },
  rpc: {
    en: 'remote procedure call',
    'zh-TW': '遠端程序呼叫',
    definition: {
      en: 'A call that looks like a local procedure call but runs on another machine, with stubs marshaling the arguments into messages.',
      'zh-TW':
        '看起來像本地程序呼叫、實際在另一台機器上執行的呼叫，由 stub 把參數 marshal 成訊息。',
    },
  },
  stub: {
    en: 'stub',
    'zh-TW': 'stub',
    zhGloss: '樁',
    definition: {
      en: 'The client- or server-side code in RPC (remote procedure call) that marshals arguments and results and sends them as messages.',
      'zh-TW':
        'RPC（remote procedure call，遠端程序呼叫）中位於用戶端或伺服器端、負責 marshal 參數與結果並以訊息傳送的程式碼；中文稱樁。',
    },
  },
  marshalling: {
    en: 'marshaling',
    'zh-TW': 'marshaling',
    zhGloss: '編組',
    definition: {
      en: 'Converting data into a machine-independent byte sequence so it can be sent to another process or machine.',
      'zh-TW': '把資料轉成與機器無關的位元組序列，以便傳給另一個行程或另一台機器。',
    },
  },
  'file-descriptor': {
    en: 'file descriptor',
    'zh-TW': '檔案描述子',
    definition: {
      en: "A small integer that indexes a process's table of open files, sockets and pipes.",
      'zh-TW': '行程開啟檔案表中的索引，是一個小整數，可代表開啟的檔案、socket 或 pipe。',
    },
  },
  'thread-pool': {
    en: 'thread pool',
    'zh-TW': '執行緒池',
    definition: {
      en: 'A set of threads created in advance that take tasks from a queue, avoiding the cost of creating a thread per task.',
      'zh-TW': '預先建立、從佇列取出工作來執行的一組執行緒，省去每個工作都建立執行緒的成本。',
    },
  },
  'user-thread': {
    en: 'user thread',
    'zh-TW': '使用者執行緒',
    definition: {
      en: 'A thread managed by a user-space library; the kernel may not know about it.',
      'zh-TW': '由使用者空間的函式庫管理的執行緒，核心不一定知道它的存在。',
    },
  },
  'kernel-thread': {
    en: 'kernel thread',
    'zh-TW': '核心執行緒',
    definition: {
      en: '(1) In threading models: a thread the kernel knows about and schedules, which carries a user thread (one-to-one, many-to-many). (2) On Linux also: a kernel-only task (kthread) with no user address space, such as kswapd, created by kthreadd (process 2).',
      'zh-TW':
        '（1）在多執行緒模型中：核心認得並排程、用來承載使用者執行緒的執行緒（一對一、多對多）。（2）在 Linux 中也指只在核心中執行、沒有使用者位址空間的任務（kthread），例如 kswapd，由 kthreadd（2 號行程）建立。',
    },
  },
  lwp: {
    en: 'lightweight process',
    'zh-TW': '輕量級行程',
    definition: {
      en: 'A kernel-schedulable entity onto which a thread library maps user threads in the many-to-many or two-level model.',
      'zh-TW': '可由核心排程的實體，在多對多或雙層模型中，執行緒函式庫把使用者執行緒映射到它上面。',
    },
  },
  'amdahls-law': {
    en: "Amdahl's law",
    'zh-TW': '阿姆達爾定律',
    definition: {
      en: 'The rule that the speedup on N cores is limited by the serial fraction S of a program: speedup ≤ 1 / (S + (1 − S) / N).',
      'zh-TW': '程式在 N 個 CPU 核心上的加速受序列部分比例 S 限制：加速 ≤ 1 / (S + (1 − S) / N)。',
    },
  },
  'round-robin': {
    en: 'round-robin scheduling',
    'zh-TW': '循環排程',
    definition: {
      en: 'Preemptive scheduling that gives each ready process one time quantum in turn, cycling through the ready queue.',
      'zh-TW': '輪流給每個就緒行程一個時間配額、依序循環就緒佇列的可搶占排程，簡稱 RR。',
    },
  },
  'run-queue': {
    en: 'run queue',
    'zh-TW': '執行佇列',
    definition: {
      en: 'The per-CPU structure in which the Linux scheduler keeps the runnable tasks of that CPU.',
      'zh-TW': 'Linux 排程器為每顆 CPU 保存其可執行任務的資料結構。',
    },
  },
  deadline: {
    en: 'deadline',
    'zh-TW': '截止時間',
    definition: {
      en: 'The time by which a real-time job must finish; finishing later is a deadline miss.',
      'zh-TW': '即時工作必須完成的時間點；晚於它完成就是錯過截止時間。',
    },
  },
  'condition-variable': {
    en: 'condition variable',
    'zh-TW': '條件變數',
    definition: {
      en: 'A synchronization object on which a thread waits, releasing a lock, until another thread signals that a condition may hold.',
      'zh-TW':
        '執行緒在上面等待（同時釋放鎖），直到另一個執行緒發出訊號表示條件可能成立的同步物件。',
    },
  },
  monitor: {
    en: 'monitor',
    'zh-TW': 'monitor',
    zhGloss: '監視器',
    definition: {
      en: 'A language construct that bundles shared data with procedures that run under mutual exclusion, plus condition variables.',
      'zh-TW': '把共享資料、以互斥方式執行的程序與條件變數包在一起的語言結構。',
    },
  },
  livelock: {
    en: 'livelock',
    'zh-TW': '活結',
    definition: {
      en: 'A state in which threads keep running and reacting to each other but none makes progress.',
      'zh-TW': '執行緒不斷執行、彼此回應，卻都無法前進的狀態。',
    },
  },
  'back-off': {
    en: 'back-off',
    'zh-TW': '退避',
    definition: {
      en: 'Waiting a while, often a growing random time, before retrying after contention.',
      'zh-TW': '發生競爭後先等待一段時間（常是逐漸增加的隨機時間）再重試。',
    },
  },
  'ticket-lock': {
    en: 'ticket lock',
    'zh-TW': '票號鎖',
    definition: {
      en: 'A spinlock that hands out increasing ticket numbers and serves waiters in ticket order, so it is fair; also called a ticket spinlock.',
      'zh-TW': '發放遞增票號、依票號順序服務等待者的自旋鎖，因此是公平的；又稱排號自旋鎖。',
    },
  },
  barrier: {
    en: 'barrier',
    'zh-TW': '屏障',
    definition: {
      en: 'A synchronization point that no thread passes until all threads in the group have reached it.',
      'zh-TW': '同一組的所有執行緒都抵達之前，沒有執行緒能通過的同步點。',
    },
  },
  'memory-barrier': {
    en: 'memory barrier',
    'zh-TW': '記憶體屏障',
    definition: {
      en: 'A barrier (fence) that stops memory operations from being reordered across it: a fence instruction such as `mfence` orders the CPU, and kernel or C11 fences (`smp_mb()`, `atomic_thread_fence`) restrain the compiler too.',
      'zh-TW':
        '禁止記憶體操作越過它重新排序的屏障（fence）：`mfence` 等 fence 指令約束 CPU，核心或 C11 的 fence（`smp_mb()`、`atomic_thread_fence`）也同時約束編譯器。',
    },
  },
  'store-buffer': {
    en: 'store buffer',
    'zh-TW': 'store buffer',
    zhGloss: '儲存緩衝區',
    definition: {
      en: 'A per-core queue that holds stores until they reach the cache, so a core may see its own store before other cores do.',
      'zh-TW':
        '每個 CPU 核心暫存 store、直到寫進快取的佇列，因此核心可能比其他核心更早看到自己的 store；中文稱儲存緩衝區。',
    },
  },
  'sequential-consistency': {
    en: 'sequential consistency',
    'zh-TW': '循序一致性',
    definition: {
      en: 'A memory model in which all operations appear in one total order that respects each thread’s program order.',
      'zh-TW': '所有操作看起來排成單一全序、且符合每個執行緒程式順序的記憶體模型。',
    },
  },
  'lock-free': {
    en: 'lock-free',
    'zh-TW': '無鎖',
    definition: {
      en: 'A property of a concurrent algorithm that some thread always completes its operation in a finite number of steps, without locks.',
      'zh-TW': '並行演算法的性質：不使用鎖，且總有某個執行緒能在有限步驟內完成其操作。',
    },
  },
  'priority-inversion': {
    en: 'priority inversion',
    'zh-TW': '優先權反轉',
    definition: {
      en: 'A high-priority task waiting for a lock held by a low-priority task that medium-priority tasks keep preempting.',
      'zh-TW':
        '高優先權任務等待低優先權任務持有的鎖，而低優先權任務又一直被中優先權任務搶占的情形。',
    },
  },
  'priority-inheritance': {
    en: 'priority inheritance',
    'zh-TW': '優先權繼承',
    definition: {
      en: 'Temporarily raising a lock holder to the priority of the highest-priority task waiting for that lock.',
      'zh-TW': '暫時把持有鎖的任務提高到等待該鎖之最高優先權任務的優先權。',
    },
  },
  'hold-and-wait': {
    en: 'hold and wait',
    'zh-TW': '持有並等待',
    definition: {
      en: 'The deadlock condition in which a process holds at least one resource while waiting for another.',
      'zh-TW': '死結條件之一：行程持有至少一個資源，同時又在等待另一個資源。',
    },
  },
  'circular-wait': {
    en: 'circular wait',
    'zh-TW': '循環等待',
    definition: {
      en: 'The deadlock condition in which a cycle of processes each waits for a resource held by the next.',
      'zh-TW': '死結條件之一：一組行程形成環，每個都在等待下一個持有的資源。',
    },
  },
  'no-preemption': {
    en: 'no preemption',
    'zh-TW': '不可搶占',
    definition: {
      en: 'The deadlock condition in which a resource can be released only voluntarily by the process holding it, never taken away.',
      'zh-TW': '死結條件之一：資源只能由持有它的行程自願釋放，不能被拿走。',
    },
  },
  'resource-allocation-graph': {
    en: 'resource-allocation graph',
    'zh-TW': '資源配置圖',
    definition: {
      en: 'A directed graph of processes and resource types whose request and assignment edges show who holds and who waits.',
      'zh-TW': '由行程與資源類型組成的有向圖，以請求邊與配置邊表示誰持有、誰在等待。',
    },
  },
  'request-edge': {
    en: 'request edge',
    'zh-TW': '請求邊',
    definition: {
      en: 'An edge P → R in a resource-allocation graph: process P is waiting for an instance of resource type R.',
      'zh-TW': '資源配置圖中的邊 P → R：行程 P 正在等待資源類型 R 的一個實例。',
    },
  },
  'assignment-edge': {
    en: 'assignment edge',
    'zh-TW': '配置邊',
    definition: {
      en: 'An edge R → P in a resource-allocation graph: an instance of resource type R is held by process P.',
      'zh-TW': '資源配置圖中的邊 R → P：資源類型 R 的一個實例由行程 P 持有。',
    },
  },
  'claim-edge': {
    en: 'claim edge',
    'zh-TW': '宣告邊',
    definition: {
      en: 'A dashed edge in a resource-allocation graph showing that a process may request a resource in the future.',
      'zh-TW': '資源配置圖中的虛線邊，表示行程將來可能請求某個資源。',
    },
  },
  'wait-for-graph': {
    en: 'wait-for graph',
    'zh-TW': '等待圖',
    definition: {
      en: 'A graph with an edge from each process to the process it waits for; with single-instance resources a cycle means deadlock.',
      'zh-TW': '從每個行程畫一條邊指向它所等待之行程的圖；資源都只有一個實例時，出現環就代表死結。',
    },
  },
  'bankers-algorithm': {
    en: "banker's algorithm",
    'zh-TW': '銀行家演算法',
    definition: {
      en: 'A deadlock-avoidance algorithm that grants a request only if a trial allocation leaves the system in a safe state.',
      'zh-TW': '只在試行配置後系統仍處於安全狀態時才核准請求的死結避免演算法。',
    },
  },
  'logical-address': {
    en: 'logical address',
    'zh-TW': '邏輯位址',
    definition: {
      en: 'An address generated by the CPU, which the MMU (memory-management unit) translates before it reaches memory.',
      'zh-TW':
        'CPU 產生的位址，送到記憶體之前要先經 MMU（memory-management unit，記憶體管理單元）轉譯。',
    },
  },
  'physical-address': {
    en: 'physical address',
    'zh-TW': '實體位址',
    definition: {
      en: 'An address seen by the memory unit, after translation.',
      'zh-TW': '轉譯之後、記憶體單元看到的位址。',
    },
  },
  'virtual-address': {
    en: 'virtual address',
    'zh-TW': '虛擬位址',
    definition: {
      en: 'An address in a process’s virtual address space, translated to a physical address through the page table.',
      'zh-TW': '行程虛擬位址空間中的位址，經由 page table 轉譯成實體位址。',
    },
  },
  'address-space': {
    en: 'address space',
    'zh-TW': '位址空間',
    definition: {
      en: 'The range of addresses a process may use, together with what each address maps to.',
      'zh-TW': '行程可以使用的位址範圍，以及每個位址映射到什麼。',
    },
  },
  mmu: {
    en: 'memory-management unit',
    'zh-TW': '記憶體管理單元',
    definition: {
      en: 'The hardware that translates virtual addresses to physical addresses and checks access permissions.',
      'zh-TW': '把虛擬位址轉譯成實體位址並檢查存取權限的硬體，簡稱 MMU。',
    },
  },
  compaction: {
    en: 'compaction',
    'zh-TW': '緊縮',
    definition: {
      en: 'Moving allocated blocks together so that the free holes merge into one large block.',
      'zh-TW': '搬移已配置的區塊，讓分散的空洞合併成一大塊空閒空間。',
    },
  },
  page: {
    en: 'page',
    'zh-TW': 'page',
    zhGloss: '分頁',
    definition: {
      en: 'A fixed-size block of a virtual address space, the unit in which paging maps memory.',
      'zh-TW': '虛擬位址空間中固定大小的區塊，是 paging 映射記憶體的單位；中文稱分頁。',
    },
  },
  paging: {
    en: 'paging',
    'zh-TW': 'paging',
    zhGloss: '記憶體分頁',
    definition: {
      en: 'A memory-management scheme that divides virtual memory into pages and physical memory into frames and maps each page to any frame.',
      'zh-TW':
        '把虛擬記憶體切成 page、實體記憶體切成 frame，並讓每個 page 可映射到任一 frame 的記憶體管理方式；中文稱記憶體分頁。',
    },
  },
  'page-table-entry': {
    en: 'page-table entry',
    'zh-TW': 'page-table entry',
    zhGloss: '頁表項目',
    definition: {
      en: 'One entry of a page table, holding a frame number and bits such as valid, protection, dirty and accessed; often written PTE.',
      'zh-TW':
        'page table 中的一個項目，存放 frame number 與有效、保護、修改、參照等位元，常寫作 PTE；中文稱頁表項目。',
    },
  },
  'segment-table': {
    en: 'segment table',
    'zh-TW': 'segment table',
    zhGloss: '段表',
    definition: {
      en: 'The table that holds the base and limit of each segment of a process.',
      'zh-TW': '存放行程每個 segment 之基底與界限的表；中文稱段表。',
    },
  },
  'valid-invalid-bit': {
    en: 'valid–invalid bit',
    'zh-TW': '有效位元',
    definition: {
      en: 'A page-table bit that is set when a page is a legal part of the address space and currently in memory; a clear bit means either an illegal address or a legal page that is not loaded, and the OS tells the two apart from its own records.',
      'zh-TW':
        'page table 中的位元：page 屬於合法位址空間且目前在記憶體中時為有效；無效可能是非法位址，也可能是合法但尚未載入的 page，由作業系統查自己的記錄區分。',
    },
  },
  'dirty-bit': {
    en: 'dirty bit',
    'zh-TW': '修改位元',
    definition: {
      en: 'A page-table bit that hardware sets when the page is written, so a clean page need not be written back before eviction.',
      'zh-TW': '硬體在 page 被寫入時設定的 page table 位元，使未修改的 page 在逐出前不必寫回。',
    },
  },
  'reference-bit': {
    en: 'reference bit',
    'zh-TW': '參照位元',
    definition: {
      en: 'A page-table bit that hardware sets when the page is accessed; replacement algorithms read and clear it. Also called the accessed bit.',
      'zh-TW':
        '硬體在 page 被存取時設定的 page table 位元，置換演算法會讀取並清除它；又稱 accessed bit。',
    },
  },
  'dirty-page': {
    en: 'dirty page',
    'zh-TW': 'dirty page',
    zhGloss: '髒分頁',
    definition: {
      en: 'A page whose contents in memory differ from its copy on disk, so it must be written back before its frame is reused.',
      'zh-TW':
        '記憶體中的內容已和磁碟上的副本不同、在 frame 重新使用前必須寫回的 page；中文稱髒分頁。',
    },
  },
  swapping: {
    en: 'swapping',
    'zh-TW': '交換',
    definition: {
      en: 'Moving a whole process, or some of its pages, between memory and a backing store to free memory.',
      'zh-TW': '為了騰出記憶體，把整個行程或它的部分 page 在記憶體與後備儲存區之間搬移。',
    },
  },
  'swap-space': {
    en: 'swap space',
    'zh-TW': '交換空間',
    definition: {
      en: 'The disk area, a partition or a file, that holds pages swapped out of memory (or a compressed RAM device such as zram).',
      'zh-TW':
        '存放被換出記憶體之 page 的磁碟區域，可以是分割區或檔案（也可以是 zram 這類在 RAM 中壓縮的裝置）。',
    },
  },
  'backing-store': {
    en: 'backing store',
    'zh-TW': '後備儲存區',
    definition: {
      en: 'The secondary storage that holds the parts of processes that are not in memory.',
      'zh-TW': '存放行程不在記憶體中那些部分的輔助儲存裝置。',
    },
  },
  'page-replacement': {
    en: 'page replacement',
    'zh-TW': 'page replacement',
    zhGloss: '分頁置換',
    definition: {
      en: 'Choosing a page to evict when a page fault finds no free frame, and reusing its frame.',
      'zh-TW':
        'page fault 找不到空閒 frame 時，挑一個 page 逐出並重新使用它的 frame；中文稱分頁置換。',
    },
  },
  victim: {
    en: 'victim',
    'zh-TW': '犧牲者',
    definition: {
      en: 'The page or frame that a replacement algorithm chooses to evict.',
      'zh-TW': '置換演算法選來逐出的 page 或 frame。',
    },
  },
  'reference-string': {
    en: 'reference string',
    'zh-TW': '參照字串',
    definition: {
      en: 'The sequence of page numbers a program accesses, used to evaluate replacement algorithms.',
      'zh-TW': '程式依序存取的 page number 序列，用來評估置換演算法。',
    },
  },
  'working-set': {
    en: 'working set',
    'zh-TW': '工作集',
    definition: {
      en: 'The set of pages a process referenced in its most recent window of Δ references.',
      'zh-TW': '行程在最近 Δ 次參照的視窗內用到的 page 集合。',
    },
  },
  prepaging: {
    en: 'prepaging',
    'zh-TW': 'prepaging',
    zhGloss: '預先分頁',
    definition: {
      en: 'Bringing in pages that are likely to be needed before they are referenced, to avoid a burst of page faults.',
      'zh-TW':
        '在 page 被參照之前就先載入可能用到的 page，以避免一連串的 page fault；中文稱預先分頁。',
    },
  },
  'memory-mapped-file': {
    en: 'memory-mapped file',
    'zh-TW': '記憶體映射檔案',
    definition: {
      en: 'A file mapped into a process’s address space, so ordinary loads and stores read and write it through the page cache.',
      'zh-TW': '映射進行程位址空間的檔案，以一般的記憶體讀寫透過 page cache 存取它。',
    },
  },
  'buddy-system': {
    en: 'buddy system',
    'zh-TW': '夥伴系統',
    definition: {
      en: 'An allocator that splits memory into power-of-two blocks and merges a freed block with its buddy of the same size.',
      'zh-TW': '把記憶體切成 2 的冪次大小區塊、釋放時與同大小的夥伴合併的配置器。',
    },
  },
  'slab-allocator': {
    en: 'slab allocator',
    'zh-TW': 'slab 配置器',
    definition: {
      en: 'A kernel allocator that keeps caches of pre-initialised objects of one type in slabs of contiguous pages.',
      'zh-TW': '以連續 page 組成的 slab 保存同一型別、已初始化物件之快取的核心配置器。',
    },
  },
  'nested-paging': {
    en: 'nested paging',
    'zh-TW': 'nested paging',
    zhGloss: '巢狀分頁',
    definition: {
      en: 'Hardware translation in two stages, guest virtual to guest physical to host physical, so the hypervisor needs no shadow page tables.',
      'zh-TW':
        '由硬體分兩階段轉譯（客體虛擬位址→客體實體位址→主機實體位址），使 hypervisor 不必維護影子 page table；中文稱巢狀分頁。',
    },
  },
  platter: {
    en: 'platter',
    'zh-TW': '碟片',
    definition: {
      en: 'One of the spinning disks of a hard disk drive, coated with magnetic material on both surfaces.',
      'zh-TW': '硬碟中旋轉的圓盤之一，兩面都塗有磁性材料。',
    },
  },
  track: {
    en: 'track',
    'zh-TW': '磁軌',
    definition: {
      en: 'One concentric ring of data on a platter surface.',
      'zh-TW': '碟片表面上的一圈同心資料環。',
    },
  },
  sector: {
    en: 'sector',
    'zh-TW': '磁區',
    definition: {
      en: 'The smallest addressable unit on a disk track, traditionally 512 bytes and now often 4 KiB.',
      'zh-TW': '磁軌上最小的可定址單位，傳統為 512 位元組，現在常為 4 KiB。',
    },
  },
  cylinder: {
    en: 'cylinder',
    'zh-TW': '磁柱',
    definition: {
      en: 'The set of tracks at the same arm position on all platters.',
      'zh-TW': '所有碟片上、位於同一磁臂位置的磁軌集合。',
    },
  },
  'disk-head': {
    en: 'read-write head',
    'zh-TW': '磁頭',
    definition: {
      en: 'The element on the disk arm that reads and writes data on one platter surface.',
      'zh-TW': '位於磁臂上、讀寫某一面碟片資料的元件。',
    },
  },
  'seek-time': {
    en: 'seek time',
    'zh-TW': 'seek time',
    zhGloss: '尋軌時間',
    definition: {
      en: 'The time for the disk arm to move the heads to the target cylinder.',
      'zh-TW': '磁臂把磁頭移到目標磁柱所需的時間；中文稱尋軌時間。',
    },
  },
  'rotational-latency': {
    en: 'rotational latency',
    'zh-TW': '旋轉延遲',
    definition: {
      en: 'The time for the target sector to rotate under the head once the arm has arrived.',
      'zh-TW': '磁臂到位後，等待目標磁區轉到磁頭下方的時間。',
    },
  },
  'logical-block': {
    en: 'logical block',
    'zh-TW': '邏輯區塊',
    definition: {
      en: 'The unit a drive exposes to the host, addressed by a logical block address (LBA) that the drive maps to its media.',
      'zh-TW': '磁碟機呈現給主機的單位，以邏輯區塊位址（LBA）定址，由磁碟機映射到實際媒體。',
    },
  },
  partition: {
    en: 'partition',
    'zh-TW': '分割區',
    definition: {
      en: 'A contiguous range of a disk treated as a separate device, for example to hold a file system or swap space.',
      'zh-TW': '磁碟上一段被當成獨立裝置的連續範圍，例如用來存放檔案系統或交換空間。',
    },
  },
  volume: {
    en: 'volume',
    'zh-TW': '磁碟區',
    definition: {
      en: 'A storage area that holds one file system, which may span part of a disk or several disks.',
      'zh-TW': '存放一個檔案系統的儲存區域，可以是磁碟的一部分，也可以跨越多顆磁碟。',
    },
  },
  raid: {
    en: 'RAID',
    'zh-TW': 'RAID',
    zhGloss: '獨立磁碟備援陣列',
    definition: {
      en: 'Redundant array of independent disks: combining several disks into one logical device for capacity, speed or redundancy, using striping, mirroring or parity.',
      'zh-TW':
        '把多顆磁碟組成一個邏輯裝置，以條帶化、鏡像或同位提高容量、速度或備援能力；中文稱獨立磁碟備援陣列。',
    },
  },
  striping: {
    en: 'striping',
    'zh-TW': '條帶化',
    definition: {
      en: 'Spreading consecutive blocks of data across several disks so they can be accessed in parallel.',
      'zh-TW': '把連續的資料區塊分散到多顆磁碟上，使它們能平行存取。',
    },
  },
  mirroring: {
    en: 'mirroring',
    'zh-TW': '鏡像',
    definition: {
      en: 'Keeping an identical copy of each block on a second disk.',
      'zh-TW': '在第二顆磁碟上保存每個區塊的完全相同副本。',
    },
  },
  parity: {
    en: 'parity',
    'zh-TW': '同位',
    definition: {
      en: 'Redundant bits or blocks computed from the data, most simply as their XOR (exclusive or): one parity bit detects an odd number of flipped bits, and an XOR parity block in a RAID (redundant array of independent disks) level 4 or 5 lets any one lost block be rebuilt; RAID 6 adds a second, differently computed block (Q).',
      'zh-TW':
        '由資料計算出的備援位元或區塊，最簡單的是 XOR（exclusive or，互斥或）：一個同位位元可偵測奇數個位元翻轉；RAID（redundant array of independent disks，獨立磁碟備援陣列）4 或 5 的 XOR 同位區塊可重建遺失的任一區塊；RAID 6 另加一個以不同方式計算的區塊（Q）。',
    },
  },
  ftl: {
    en: 'flash translation layer',
    'zh-TW': '快閃記憶體轉譯層',
    definition: {
      en: 'SSD (solid-state drive) firmware that maps logical blocks to flash pages, performs garbage collection and spreads wear.',
      'zh-TW':
        'SSD（solid-state drive，固態硬碟）中把邏輯區塊映射到快閃頁、並負責垃圾回收與損耗平均的韌體，簡稱 FTL。',
    },
  },
  'wear-leveling': {
    en: 'wear leveling',
    'zh-TW': '損耗平均',
    definition: {
      en: 'Spreading erases evenly over flash blocks so that no block wears out early.',
      'zh-TW': '把抹除次數平均分散到各快閃區塊，避免某些區塊提早耗損。',
    },
  },
  'write-amplification': {
    en: 'write amplification',
    'zh-TW': '寫入放大',
    definition: {
      en: 'The ratio of bytes the flash actually writes to bytes the host asked to write, raised by garbage collection.',
      'zh-TW': '快閃記憶體實際寫入的位元組數與主機要求寫入之位元組數的比值，會因垃圾回收而升高。',
    },
  },
  'scatter-gather': {
    en: 'scatter-gather',
    'zh-TW': '分散—聚集',
    definition: {
      en: 'A DMA (direct memory access) transfer described by a list of separate memory buffers, so one operation fills or drains them all.',
      'zh-TW':
        '以多個分離記憶體緩衝區的串列描述一次 DMA（direct memory access，直接記憶體存取）傳輸，使一次操作就能填滿或取出全部緩衝區。',
    },
  },
  'hard-link': {
    en: 'hard link',
    'zh-TW': '硬連結',
    definition: {
      en: 'A directory entry that names an existing inode; every hard link is an equal name for the same file.',
      'zh-TW': '指向既有 inode 的目錄項目；同一檔案的每個硬連結都是地位相同的名稱。',
    },
  },
  'link-count': {
    en: 'link count',
    'zh-TW': '連結數',
    definition: {
      en: 'The number of hard links to an inode; the file is freed when it reaches zero and no process has it open.',
      'zh-TW': '指向某個 inode 的硬連結數量；降為零且沒有行程開啟時，檔案才被釋放。',
    },
  },
  'open-file-table': {
    en: 'open-file table',
    'zh-TW': '開啟檔案表',
    definition: {
      en: 'A kernel table of open files that records each file’s offset and access mode; file descriptors point into it.',
      'zh-TW': '核心記錄每個開啟檔案之位移與存取模式的表，檔案描述子指向其中的項目。',
    },
  },
  'mount-point': {
    en: 'mount point',
    'zh-TW': '掛載點',
    definition: {
      en: 'The directory at which a file system is attached to the directory tree.',
      'zh-TW': '把檔案系統接到目錄樹上的那個目錄。',
    },
  },
  vfs: {
    en: 'virtual file system',
    'zh-TW': '虛擬檔案系統',
    definition: {
      en: 'The kernel layer that gives all file systems one interface, so system calls work the same on any of them.',
      'zh-TW':
        '讓所有檔案系統共用同一介面的核心層，使系統呼叫在任何檔案系統上都以相同方式運作，簡稱 VFS。',
    },
  },
  superblock: {
    en: 'superblock',
    'zh-TW': 'superblock',
    definition: {
      en: 'The block that describes a whole file system, such as its size, block size and where its other structures are.',
      'zh-TW': '描述整個檔案系統的區塊，例如大小、區塊大小與其他結構的位置。',
    },
  },
  inode: {
    en: 'inode',
    'zh-TW': 'inode',
    definition: {
      en: 'The on-disk structure that holds a file’s metadata and the locations of its data blocks, but not its name.',
      'zh-TW': '存放檔案 metadata 與資料區塊位置、但不含檔名的磁碟結構。',
    },
  },
  extent: {
    en: 'extent',
    'zh-TW': 'extent',
    definition: {
      en: 'A run of contiguous blocks recorded as a starting block and a length.',
      'zh-TW': '以起始區塊與長度記錄的一段連續區塊。',
    },
  },
  metadata: {
    en: 'metadata',
    'zh-TW': 'metadata',
    zhGloss: '中繼資料',
    definition: {
      en: 'Data about data, such as a file’s size, owner, permissions and block locations, as opposed to its contents.',
      'zh-TW':
        '描述資料的資料，例如檔案的大小、擁有者、權限與區塊位置，而不是檔案內容本身；中文稱中繼資料。',
    },
  },
  'bit-vector': {
    en: 'bit vector',
    'zh-TW': '位元向量',
    definition: {
      en: 'A free-space map with one bit per block that tells whether the block is free.',
      'zh-TW': '每個區塊用一個位元表示是否空閒的空閒空間對照表。',
    },
  },
  journaling: {
    en: 'journaling',
    'zh-TW': '日誌',
    definition: {
      en: 'Recording intended file-system updates in a log before applying them, so a crash can be repaired by replaying the log.',
      'zh-TW': '在套用檔案系統更新之前先把它記到日誌中，當機後重放日誌即可修復。',
    },
  },
  'write-ahead-log': {
    en: 'write-ahead logging',
    'zh-TW': '預寫式日誌',
    definition: {
      en: 'The rule that a change is written to the log, and the log made durable, before the change is applied in place.',
      'zh-TW': '修改在原位套用之前，必須先寫入日誌並確保日誌已持久化的規則。',
    },
  },
  'log-structured-fs': {
    en: 'log-structured file system',
    'zh-TW': 'log-structured 檔案系統',
    zhGloss: '日誌結構檔案系統',
    definition: {
      en: 'A file system that writes all data and metadata sequentially to a log and cleans old segments of the log to reclaim space.',
      'zh-TW':
        '把所有資料與 metadata 循序寫入日誌、並清理日誌中舊的 segment 以回收空間的檔案系統；中文稱日誌結構檔案系統。',
    },
  },
  'write-through': {
    en: 'write-through',
    'zh-TW': 'write-through',
    zhGloss: '寫通',
    definition: {
      en: 'A cache policy that sends every write to the backing store at once, so the store is always up to date.',
      'zh-TW': '每次寫入都立刻送到下層儲存的快取策略，使下層永遠是最新的；中文稱寫通。',
    },
  },
  'write-back': {
    en: 'write-back',
    'zh-TW': 'write-back',
    zhGloss: '寫回',
    definition: {
      en: 'A cache policy that keeps writes in the cache and writes modified data to the backing store later.',
      'zh-TW': '寫入先留在快取中、之後才把修改過的資料寫到下層儲存的快取策略；中文稱寫回。',
    },
  },
  'read-ahead': {
    en: 'read-ahead',
    'zh-TW': '預讀',
    definition: {
      en: 'Reading the following blocks of a file before they are requested, when access looks sequential.',
      'zh-TW': '存取看起來是循序時，在請求之前就先讀入檔案後續的區塊。',
    },
  },
  'session-semantics': {
    en: 'session semantics',
    'zh-TW': 'session semantics',
    zhGloss: '工作階段語意',
    definition: {
      en: 'A consistency model in which a client’s writes become visible only to sessions that open the file after the writer has closed it; clients that already have it open keep seeing the old version.',
      'zh-TW':
        '一種一致性模型：寫入者關閉檔案之後才開啟該檔案的 session，才看得到它的寫入；已經開著檔案的用戶端仍看到舊版本。',
    },
  },
  'advisory-lock': {
    en: 'advisory lock',
    'zh-TW': '建議式鎖',
    definition: {
      en: 'A file lock that only processes which check for it respect; the kernel does not stop others from accessing the file.',
      'zh-TW': '只有會檢查它的行程才會遵守的檔案鎖；核心不會阻止其他行程存取檔案。',
    },
  },
  'mandatory-lock': {
    en: 'mandatory lock',
    'zh-TW': '強制式鎖',
    definition: {
      en: 'A file lock that the kernel enforces on every access by other processes.',
      'zh-TW': '核心在其他行程每次存取時都會強制執行的檔案鎖。',
    },
  },
  acl: {
    en: 'access-control list',
    'zh-TW': 'ACL',
    zhGloss: 'access-control list，存取控制串列',
    definition: {
      en: 'A list attached to an object that names each user or group and the operations it may perform on the object.',
      'zh-TW': '附在物件上、列出每個使用者或群組可對該物件執行哪些操作的串列；中文稱存取控制串列。',
    },
  },
  capability: {
    en: 'capability',
    'zh-TW': 'capability',
    zhGloss: '能力',
    definition: {
      en: 'An unforgeable token that names an object and the rights its holder has on it.',
      'zh-TW': '指出某個物件以及持有者對它擁有哪些權利、且無法偽造的權杖。',
    },
  },
  'capability-list': {
    en: 'capability list',
    'zh-TW': 'capability list',
    zhGloss: '能力串列',
    definition: {
      en: 'The list of capabilities a domain holds, that is, one row of the access matrix.',
      'zh-TW': 'protection domain 持有的 capability 所組成的串列，也就是存取矩陣中的一列。',
    },
  },
  revocation: {
    en: 'revocation',
    'zh-TW': '撤銷',
    definition: {
      en: 'Taking back access rights that were granted earlier.',
      'zh-TW': '收回先前授予的存取權利。',
    },
  },
  dac: {
    en: 'discretionary access control',
    'zh-TW': '自由選定存取控制',
    definition: {
      en: 'Access control in which the owner of an object decides who may access it.',
      'zh-TW': '由物件擁有者決定誰可以存取它的存取控制，簡稱 DAC。',
    },
  },
  mac: {
    en: 'mandatory access control',
    'zh-TW': '強制存取控制',
    definition: {
      en: 'Access control in which a system-wide policy decides access and owners cannot override it.',
      'zh-TW': '由全系統政策決定存取、擁有者也無法推翻的存取控制，簡稱 MAC。',
    },
  },
  rbac: {
    en: 'role-based access control',
    'zh-TW': '以角色為基礎的存取控制',
    definition: {
      en: 'Access control that grants rights to roles and lets users act in the roles assigned to them.',
      'zh-TW': '把權利授予角色、使用者以被指派的角色行事的存取控制，簡稱 RBAC。',
    },
  },
  sandbox: {
    en: 'sandbox',
    'zh-TW': '沙箱',
    definition: {
      en: 'A restricted environment that limits what a program can access, so a compromise does little damage.',
      'zh-TW': '限制程式能存取哪些資源的受限環境，使程式即使被攻破也造成有限的損害。',
    },
  },
  malware: {
    en: 'malware',
    'zh-TW': '惡意軟體',
    definition: {
      en: 'Software written to harm a system or its users, such as viruses, worms, trojans and ransomware.',
      'zh-TW': '為了危害系統或其使用者而寫的軟體，例如病毒、蠕蟲、木馬與勒索軟體。',
    },
  },
  'trap-and-emulate': {
    en: 'trap-and-emulate',
    'zh-TW': 'trap-and-emulate',
    zhGloss: '陷入並模擬',
    definition: {
      en: 'Running a guest kernel in user mode so that each privileged instruction traps to the hypervisor, which emulates it.',
      'zh-TW': '讓客體核心在使用者模式執行，使每個特權指令都陷入 hypervisor，由它模擬執行的做法。',
    },
  },
  'binary-translation': {
    en: 'binary translation',
    'zh-TW': '二進位翻譯',
    definition: {
      en: 'Rewriting guest kernel code at run time so that instructions which cannot be trapped are replaced by safe sequences.',
      'zh-TW': '在執行時期改寫客體核心的程式碼，把無法陷入的指令換成安全的指令序列。',
    },
  },
  paravirtualization: {
    en: 'paravirtualization',
    'zh-TW': '半虛擬化',
    definition: {
      en: 'Modifying the guest OS to call the hypervisor directly instead of relying on trapped privileged instructions.',
      'zh-TW': '修改客體作業系統，讓它直接呼叫 hypervisor，而不是依賴被陷入的特權指令。',
    },
  },
  'live-migration': {
    en: 'live migration',
    'zh-TW': '即時遷移',
    definition: {
      en: 'Moving a running virtual machine to another host with only a short pause.',
      'zh-TW': '把執行中的虛擬機器移到另一台主機，期間只暫停很短的時間。',
    },
  },
  'distributed-file-system': {
    en: 'distributed file system',
    'zh-TW': '分散式檔案系統',
    definition: {
      en: 'A file system whose files are stored on servers and accessed by clients over a network.',
      'zh-TW': '檔案存放在伺服器上、由用戶端透過網路存取的檔案系統。',
    },
  },
  'logical-clock': {
    en: 'logical clock',
    'zh-TW': '邏輯時鐘',
    definition: {
      en: 'A counter that orders events consistently with causality rather than by physical time: if a happens before b, a gets the smaller value (Lamport clock); only vector clocks also tell concurrent events apart.',
      'zh-TW':
        '不依實際時間、而以與因果關係一致的方式為事件編號的計數器：a 發生在 b 之前時，a 的值較小（Lamport 時鐘）；要分辨並行事件需用向量時鐘。',
    },
  },
  'token-ring': {
    en: 'token ring',
    'zh-TW': '權杖環',
    definition: {
      en: 'A mutual-exclusion scheme in which a token passes around a logical ring and only its holder may enter the critical section.',
      'zh-TW': '權杖沿著邏輯環傳遞、只有持有者能進入臨界區的互斥方法。',
    },
  },
  failover: {
    en: 'failover',
    'zh-TW': 'failover',
    zhGloss: '故障轉移',
    definition: {
      en: 'Moving a service to a standby node automatically when the active node fails.',
      'zh-TW': '作用中的節點故障時，自動把服務移到備援節點。',
    },
  },
  'single-point-of-failure': {
    en: 'single point of failure',
    'zh-TW': '單點故障',
    definition: {
      en: 'A component whose failure alone stops the whole system.',
      'zh-TW': '只要它故障，整個系統就會停擺的元件。',
    },
  },
  'virtual-page': {
    en: 'virtual page',
    'zh-TW': 'virtual page',
    zhGloss: '虛擬分頁',
    definition: {
      en: 'A fixed-size block of a virtual address space; the page table maps each virtual page to a frame (or marks it absent). The same as a page: “virtual” stresses that it is not a frame.',
      'zh-TW':
        '虛擬位址空間中固定大小的區塊；page table 把每個 virtual page 映射到某個 frame（或標示為不存在）。它就是 page，加上 virtual 是為了和 frame 區分。',
    },
  },
  'page-directory': {
    en: 'page directory',
    'zh-TW': 'page directory',
    zhGloss: '頁目錄',
    definition: {
      en: 'A table of a multi-level page table whose entries point to page tables: the top level in 32-bit x86 two-level paging, the level above the page tables in x86-64.',
      'zh-TW':
        '多層 page table 中，項目指向 page table 的那一層表：在 32 位元 x86 的二層 paging 是最上層，在 x86-64 則是 page table 的上一層。',
    },
  },
  'page-buffering': {
    en: 'page buffering',
    'zh-TW': 'page buffering',
    zhGloss: '分頁緩衝',
    definition: {
      en: 'Keeping a pool of free frames, and often recently evicted pages, ready so a page fault can be served without waiting for a victim to be written out.',
      'zh-TW':
        '事先備好一池空閒 frame（常連同剛逐出的 page）的做法，讓 page fault 不必等犧牲者寫出就能處理。',
    },
  },
  'page-file': {
    en: 'page file',
    'zh-TW': 'page file',
    zhGloss: '分頁檔',
    definition: {
      en: 'The Windows file (pagefile.sys) that serves as swap space for pages evicted from memory.',
      'zh-TW': 'Windows 用來存放被逐出記憶體的 page 的檔案（pagefile.sys），相當於交換空間。',
    },
  },
  'frame-allocation': {
    en: 'frame allocation',
    'zh-TW': 'frame allocation',
    zhGloss: '頁框配置',
    definition: {
      en: 'Deciding how many frames each process gets and which frames may be used when a page fault needs a victim.',
      'zh-TW':
        '決定每個行程可得到多少 frame，以及 page fault 需要犧牲者時可以逐出哪些 frame 的政策。',
    },
  },
  'soft-page-fault': {
    en: 'soft page fault',
    'zh-TW': 'soft page fault',
    zhGloss: '軟性分頁錯誤',
    definition: {
      en: 'A page fault resolved without disk I/O: the page is still in memory (for example on a free or standby list), or a new page is simply zero-filled or copied (copy-on-write); also called a minor fault.',
      'zh-TW':
        '不需要磁碟 I/O 就能解決的 page fault：page 仍在記憶體中（例如在空閒或待命串列上），或新的 page 只需填零或複製（寫入時複製）；又稱 minor fault。',
    },
  },
  'hard-page-fault': {
    en: 'hard page fault',
    'zh-TW': 'hard page fault',
    zhGloss: '硬性分頁錯誤',
    definition: {
      en: 'A page fault that must read the page from disk: milliseconds on a hard disk, tens of microseconds on an SSD (solid-state drive); also called a major fault.',
      'zh-TW':
        '必須從磁碟讀入 page 的 page fault：硬碟要花上毫秒等級的時間，SSD（solid-state drive，固態硬碟）約數十微秒；又稱 major fault。',
    },
  },
  'free-frame-list': {
    en: 'free-frame list',
    'zh-TW': 'free-frame list',
    zhGloss: '空閒頁框串列',
    definition: {
      en: 'The list (or pool) of frames that hold no useful page and can be given to the next page fault immediately.',
      'zh-TW': '記錄沒有存放有用 page 的 frame 的串列（或池），下一次 page fault 可以立刻取用。',
    },
  },
  'degree-of-multiprogramming': {
    en: 'degree of multiprogramming',
    'zh-TW': 'degree of multiprogramming',
    zhGloss: '多元程式程度',
    definition: {
      en: 'The number of processes kept in memory at the same time; raising it helps utilization until memory is overcommitted and thrashing begins.',
      'zh-TW':
        '同時留在記憶體中的行程數量；提高它可以改善使用率，直到記憶體超額使用而開始 thrashing。',
    },
  },
  tick: {
    en: 'tick',
    'zh-TW': 'tick',
    zhGloss: '時鐘中斷的間隔',
    definition: {
      en: 'One period of the periodic timer interrupt, the unit in which the scheduler counts time; the lessons also use it as one simulation step.',
      'zh-TW': '週期性計時器中斷的一個週期，排程器以它為單位計時；課程中也用來表示模擬的一步。',
    },
  },
  'readahead-thrashing': {
    en: 'readahead thrashing',
    'zh-TW': 'readahead thrashing',
    zhGloss: '預讀輾轉現象',
    definition: {
      en: 'Read-ahead that is too aggressive evicts prefetched blocks before they are used, so they must be read again.',
      'zh-TW': '預讀太積極時，預取的區塊還沒用到就被逐出，之後得再讀一次。',
    },
  },
  hypercall: {
    en: 'hypercall',
    'zh-TW': 'hypercall',
    zhGloss: '超級呼叫',
    definition: {
      en: 'An explicit call from a paravirtualized guest to the hypervisor, like a system call but one level down.',
      'zh-TW': '半虛擬化客體對 hypervisor 的明確呼叫，就像系統呼叫，只是往下一層。',
    },
  },
  ballooning: {
    en: 'ballooning',
    'zh-TW': 'ballooning',
    zhGloss: '記憶體氣球',
    definition: {
      en: 'A driver inside the guest allocates memory so the hypervisor can take the frames behind it back for other guests.',
      'zh-TW': '客體內的驅動程式先配置記憶體，讓 hypervisor 把背後的 frame 收回去給其他客體使用。',
    },
  },
  'pre-copy': {
    en: 'pre-copy',
    'zh-TW': 'pre-copy',
    zhGloss: '預先複製',
    definition: {
      en: 'Live migration that copies memory while the guest keeps running, resending pages the guest dirties, and pauses it only for the last small round.',
      'zh-TW':
        '客體繼續執行時就先複製記憶體、重送被改寫的 page，只在最後一小輪才暫停客體的即時遷移方式。',
    },
  },
  'post-copy': {
    en: 'post-copy',
    'zh-TW': 'post-copy',
    zhGloss: '事後複製',
    definition: {
      en: 'Live migration that moves the CPU state first, resumes the guest on the destination, and fetches each missing page over the network on demand.',
      'zh-TW':
        '先搬 CPU 狀態、讓客體在目的端繼續執行，再依需要透過網路抓取每個缺少的 page 的即時遷移方式。',
    },
  },
  canary: {
    en: 'canary',
    'zh-TW': 'canary',
    zhGloss: '金絲雀值',
    definition: {
      en: 'A secret value placed between a stack buffer and the return address; the function checks it before returning and aborts if it was overwritten.',
      'zh-TW': '放在 stack 緩衝區與返回位址之間的祕密值；函式返回前先檢查它，若被覆寫就中止程式。',
    },
  },
  rop: {
    en: 'return-oriented programming',
    'zh-TW': 'ROP',
    zhGloss: 'return-oriented programming，返回導向程式設計',
    definition: {
      en: 'An exploit technique that chains short snippets of existing code, each ending in a return, so no injected code is needed.',
      'zh-TW': '把現有程式碼中以返回指令結尾的短片段串接起來的攻擊技巧，不需要注入任何程式碼。',
    },
  },
  gadget: {
    en: 'gadget',
    'zh-TW': 'gadget',
    zhGloss: '程式片段',
    definition: {
      en: 'A short sequence of existing instructions ending in a return that a return-oriented attack chains together.',
      'zh-TW': '現有程式碼中以返回指令結尾的一小段指令序列，返回導向攻擊把許多這樣的片段串接起來。',
    },
  },
  aslr: {
    en: 'address space layout randomization',
    'zh-TW': 'ASLR',
    zhGloss: 'address space layout randomization，位址空間配置隨機化',
    definition: {
      en: 'Placing the stack, heap, libraries and optionally the executable at random addresses on each run, so an attacker cannot rely on known addresses.',
      'zh-TW':
        '每次執行時把 stack、heap、函式庫（有時還有執行檔）放在隨機位址，讓攻擊者無法倚賴已知位址。',
    },
  },
  cgroup: {
    en: 'cgroup',
    'zh-TW': 'cgroup',
    zhGloss: 'control group，控制群組',
    definition: {
      en: 'Control group: a Linux kernel feature that limits, accounts for and isolates the resource use (CPU, memory, I/O) of a group of processes.',
      'zh-TW': 'Linux 核心的功能，對一群行程的資源使用（CPU、記憶體、I/O）施加限制、計量與隔離。',
    },
  },
  'mount-namespace': {
    en: 'mount namespace',
    'zh-TW': 'mount namespace',
    zhGloss: '掛載命名空間',
    definition: {
      en: 'A namespace that gives a process its own copy of the mount table; mounts made inside it stay inside unless they sit under a shared mount (systemd makes mounts shared, so tools such as unshare(1) and container runtimes first make them private or slave).',
      'zh-TW':
        '讓行程擁有自己一份掛載表的 namespace；在裡面做的掛載不會出現在外面，除非它位於 shared 掛載之下（systemd 會把掛載設為 shared，所以 unshare(1) 與容器執行環境會先把它們改成 private 或 slave）。',
    },
  },
  'green-thread': {
    en: 'green thread',
    'zh-TW': '綠色執行緒',
    definition: {
      en: 'A thread scheduled by a user-level library or runtime instead of the kernel; classic green threads all ran on one kernel thread (many-to-one), while some later runtimes spread them over several.',
      'zh-TW':
        '由使用者層級的函式庫或執行環境、而非核心排程的執行緒；傳統的綠色執行緒全都跑在一條核心執行緒上（多對一），後來有些執行環境則把它們分散到多條核心執行緒上。',
    },
  },
  'fork-join': {
    en: 'fork-join',
    'zh-TW': 'fork-join',
    zhGloss: '分叉–會合',
    definition: {
      en: 'A parallel pattern in which a task forks subtasks, runs them concurrently and then joins by waiting for all of them to finish.',
      'zh-TW': '平行程式的一種模式：工作 fork 出子工作並行執行，再等全部完成後會合。',
    },
  },
  'at-least-once': {
    en: 'at-least-once',
    'zh-TW': '至少一次',
    definition: {
      en: 'An RPC (remote procedure call) semantics in which the client retries until it gets a reply, so the call executes one or more times.',
      'zh-TW':
        '一種 RPC（remote procedure call，遠端程序呼叫）語意：用戶端不斷重送直到收到回覆，所以呼叫會執行一次或多次。',
    },
  },
  'at-most-once': {
    en: 'at-most-once',
    'zh-TW': '至多一次',
    definition: {
      en: 'An RPC (remote procedure call) semantics in which the server detects duplicate requests, so the call executes zero or one times.',
      'zh-TW':
        '一種 RPC（remote procedure call，遠端程序呼叫）語意：伺服器會偵測重複的請求，所以呼叫最多執行一次。',
    },
  },
  'big-endian': {
    en: 'big-endian',
    'zh-TW': '大端序',
    definition: {
      en: 'A byte order that stores the most significant byte at the lowest address; network byte order is big-endian.',
      'zh-TW': '把最高位元組放在最低位址的位元組順序；網路位元組順序就是大端序。',
    },
  },
  'little-endian': {
    en: 'little-endian',
    'zh-TW': '小端序',
    definition: {
      en: 'A byte order that stores the least significant byte at the lowest address, as x86 and most ARM systems do.',
      'zh-TW': '把最低位元組放在最低位址的位元組順序，x86 與多數 ARM 系統採用。',
    },
  },
  'async-signal-safe': {
    en: 'async-signal-safe',
    'zh-TW': '非同步訊號安全',
    definition: {
      en: 'Describes a function that may be called safely from a signal handler because it cannot corrupt state the interrupted code was using.',
      'zh-TW':
        '形容可以在訊號處理常式中安全呼叫的函式，因為它不會破壞被中斷的程式碼正在使用的狀態。',
    },
  },
  'lost-wakeup': {
    en: 'lost wakeup',
    'zh-TW': '喚醒遺失',
    definition: {
      en: 'A bug in which a wakeup arrives just before the waiter goes to sleep, so the waiter sleeps forever.',
      'zh-TW': '喚醒訊號在等待者睡著之前就到達，使等待者永遠睡下去的錯誤。',
    },
  },
  'calling-convention': {
    en: 'calling convention',
    'zh-TW': '呼叫約定',
    definition: {
      en: 'The agreement on where arguments, return values and saved registers live when one piece of code calls another.',
      'zh-TW': '規定一段程式碼呼叫另一段時，參數、回傳值與需保存的暫存器放在哪裡的約定。',
    },
  },
  'peer-to-peer': {
    en: 'peer-to-peer',
    'zh-TW': '對等式',
    definition: {
      en: 'An architecture in which every node is both client and server, with no central machine in the pure form.',
      'zh-TW': '每個節點既是用戶端也是伺服器的架構；純粹形式下沒有中央主機。',
    },
  },
  'stack-frame': {
    en: 'stack frame',
    'zh-TW': 'stack frame',
    zhGloss: '堆疊框',
    definition: {
      en: 'The block of stack memory a function call uses for its arguments, return address, saved registers and local variables.',
      'zh-TW': '函式呼叫在 stack 上使用的一塊記憶體，存放參數、返回位址、保存的暫存器與區域變數。',
    },
  },
  'swap-partition': {
    en: 'swap partition',
    'zh-TW': '交換分割區',
    definition: {
      en: 'A raw disk partition without a file system that is used only as swap space.',
      'zh-TW': '沒有檔案系統、只拿來當交換空間的原始磁碟分割區。',
    },
  },
  'swap-file': {
    en: 'swap file',
    'zh-TW': '交換檔',
    definition: {
      en: 'An ordinary file inside a file system that is used as swap space.',
      'zh-TW': '檔案系統內、拿來當交換空間的一般檔案。',
    },
  },
  'spool-file': {
    en: 'spool file',
    'zh-TW': 'spool file',
    zhGloss: '多工緩衝檔',
    definition: {
      en: "A disk file that holds one job's output until the spooler can send it to a device that cannot be shared, such as a printer.",
      'zh-TW': '存放某個作業輸出的磁碟檔案，等 spooler 再把它送到無法共用的裝置，例如印表機。',
    },
  },
  'active-list': {
    en: 'active list',
    'zh-TW': '活躍串列',
    definition: {
      en: 'In classic Linux page reclaim (the multi-generational scheme, when enabled, uses generations instead), the list of pages that were referenced recently and are protected from eviction.',
      'zh-TW':
        '傳統 Linux 回收 page 時（啟用多世代回收機制時改用世代），記錄最近被參照過、受到保護而暫不逐出的 page 的串列。',
    },
  },
  'inactive-list': {
    en: 'inactive list',
    'zh-TW': '非活躍串列',
    definition: {
      en: 'In classic Linux page reclaim (the multi-generational scheme, when enabled, uses generations instead), the list of pages that are candidates for eviction unless they are referenced again.',
      'zh-TW':
        '傳統 Linux 回收 page 時（啟用多世代回收機制時改用世代），記錄逐出候選 page 的串列；除非再被參照，否則會被逐出。',
    },
  },
  'split-brain': {
    en: 'split brain',
    'zh-TW': '腦裂',
    definition: {
      en: 'A failure in which two nodes both believe they are the active one and process the same data at once.',
      'zh-TW': '兩個節點都以為自己是作用中的節點，同時處理同一份資料的故障情況。',
    },
  },
  failback: {
    en: 'failback',
    'zh-TW': '容錯回復',
    definition: {
      en: 'Returning the service to the original node after it has been repaired, the opposite of failover.',
      'zh-TW': '原來的節點修復後，把服務移回它身上，與 failover 相對。',
    },
  },
  // ---- Fix11 Gap B: cross-chapter terms
  idt: {
    en: 'interrupt descriptor table',
    'zh-TW': '中斷描述子表',
    definition: {
      en: 'The x86 table, located by the IDTR register, that gives the handler address and privilege rules for each of the 256 interrupt and exception vectors.',
      'zh-TW':
        'x86 上由 IDTR 暫存器指出的表格，為 256 個中斷與例外向量各自記錄處理常式位址與特權規則。',
    },
  },
  apic: {
    en: 'Advanced Programmable Interrupt Controller',
    'zh-TW': 'APIC',
    zhGloss: 'Advanced Programmable Interrupt Controller，進階可程式中斷控制器',
    definition: {
      en: 'The x86 interrupt controller: a local APIC in each logical CPU (each hardware thread), with its own timer, receives interrupts, and an I/O APIC routes device interrupts to the CPUs.',
      'zh-TW':
        'x86 的中斷控制器：每個邏輯 CPU（每個硬體執行緒）都有一個帶計時器的 local APIC 負責接收中斷，I/O APIC 則把裝置中斷分送到各 CPU。',
    },
  },
  msi: {
    en: 'message-signaled interrupt',
    'zh-TW': '訊息式中斷',
    definition: {
      en: 'An interrupt that a device raises by writing a small message to a special memory address instead of driving an interrupt line; MSI-X lets one device use many vectors, for example one per queue.',
      'zh-TW':
        '裝置不拉中斷線，而是把一小段訊息寫到特定記憶體位址來引發的中斷；MSI-X 讓一個裝置使用許多個向量，例如每個佇列一個。',
    },
  },
  irq: {
    en: 'interrupt request',
    'zh-TW': 'IRQ',
    zhGloss: 'interrupt request，中斷請求',
    definition: {
      en: 'A device’s signal asking the CPU for an interrupt, and the number that identifies that interrupt line.',
      'zh-TW': '裝置向 CPU 要求中斷的訊號，也指辨識那條中斷線的編號。',
    },
  },
  softirq: {
    en: 'softirq',
    'zh-TW': 'softirq',
    zhGloss: '軟中斷',
    definition: {
      en: 'A Linux bottom half: deferred interrupt work, such as network receive processing, that runs with interrupts enabled once hardware interrupt handling is done, or in a ksoftirqd thread.',
      'zh-TW':
        'Linux 的一種下半部：被延後的中斷工作（例如網路接收處理），在硬體中斷處理結束後開著中斷執行，或交給 ksoftirqd 執行緒執行。',
    },
  },
  smp: {
    en: 'symmetric multiprocessing',
    'zh-TW': '對稱多處理',
    definition: {
      en: 'A multiprocessor design in which all CPUs share one memory and one copy of the kernel, and any CPU may run any process or kernel code.',
      'zh-TW':
        '所有 CPU 共用同一份記憶體與同一份核心、任何 CPU 都能執行任何行程或核心程式碼的多處理器設計。',
    },
  },
  mesi: {
    en: 'MESI',
    'zh-TW': 'MESI',
    zhGloss: 'Modified, Exclusive, Shared, Invalid，修改、獨占、共享、無效',
    definition: {
      en: 'A cache-coherence protocol that keeps each cache line Modified, Exclusive, Shared or Invalid, so a core must own a line exclusively before writing it.',
      'zh-TW':
        '一種快取一致性協定，讓每個 cache line 處於修改、獨占、共享或無效四種狀態之一，CPU 核心必須先獨占某個 cache line 才能寫入它。',
    },
  },
  asid: {
    en: 'address-space identifier',
    'zh-TW': '位址空間識別碼',
    definition: {
      en: 'A tag on each translation look-aside buffer (TLB) entry naming the address space it belongs to, so entries of different processes survive a context switch without a flush (x86 calls it a process-context identifier, PCID).',
      'zh-TW':
        'TLB（translation look-aside buffer，轉譯後備緩衝區）項目上標明所屬位址空間的標籤，讓不同行程的項目在 context switch 後不必清空而能共存；x86 稱為 PCID（process-context identifier）。',
    },
  },
  'beladys-anomaly': {
    en: 'Belady’s anomaly',
    'zh-TW': 'Belady 異常',
    definition: {
      en: 'The surprise that, for some replacement algorithms such as FIFO (first in, first out), giving a process more frames can cause more page faults.',
      'zh-TW':
        '對 FIFO（first in, first out，先進先出）等某些置換演算法而言，給行程更多 frame 反而可能造成更多次 page fault 的現象。',
    },
  },
  'tlb-reach': {
    en: 'TLB reach',
    'zh-TW': 'TLB 涵蓋範圍',
    definition: {
      en: 'The amount of memory whose translations the TLB can hold at once: the number of entries times the page size.',
      'zh-TW': 'TLB 一次能容納其轉譯的記憶體量，等於項目數乘以 page size。',
    },
  },
  elf: {
    en: 'Executable and Linkable Format',
    'zh-TW': 'ELF',
    zhGloss: 'Executable and Linkable Format，可執行與可連結格式',
    definition: {
      en: 'The file format that Linux and most Unix systems use for executables, object files, shared libraries and core dumps.',
      'zh-TW': 'Linux 與多數 Unix 系統用於執行檔、目的檔、共享函式庫與核心傾印的檔案格式。',
    },
  },
  plt: {
    en: 'procedure linkage table',
    'zh-TW': '程序連結表',
    definition: {
      en: 'A table of small stubs in a dynamically linked program: a call to a library function goes to its stub, which jumps to the address the dynamic linker stored in the global offset table (GOT).',
      'zh-TW':
        '動態連結程式中的一組小型跳板程式碼：呼叫函式庫函式時先進入對應的跳板，再跳到動態連結器存放在全域位移表（GOT）中的位址。',
    },
  },
  got: {
    en: 'global offset table',
    'zh-TW': '全域位移表',
    definition: {
      en: 'A table of addresses that the dynamic linker fills in (lazily, or all at startup, after which RELRO (relocation read-only) can make it read-only), so position-independent code can reach global variables and library functions.',
      'zh-TW':
        '由動態連結器填入位址的表格（可延遲填入，或在啟動時一次填完，之後由 RELRO（relocation read-only）設為唯讀），讓與位置無關的程式碼能找到全域變數與函式庫函式。',
    },
  },
  'compare-and-swap': {
    en: 'compare-and-swap',
    'zh-TW': 'compare-and-swap',
    zhGloss: '比較並交換',
    definition: {
      en: 'An atomic instruction that replaces a memory word with a new value only if it still holds an expected value, and reports whether it did.',
      'zh-TW': '一種原子指令：只有當記憶體字仍等於預期值時才把它換成新值，並回報是否成功。',
    },
  },
  'test-and-set': {
    en: 'test-and-set',
    'zh-TW': 'test-and-set',
    zhGloss: '測試並設定',
    definition: {
      en: 'An atomic instruction that sets a flag to 1 and returns its old value, so the caller that sees 0 has acquired the lock.',
      'zh-TW': '一種原子指令：把旗標設為 1 並回傳舊值，看到 0 的呼叫者就取得了鎖。',
    },
  },
  'aba-problem': {
    en: 'ABA problem',
    'zh-TW': 'ABA 問題',
    definition: {
      en: 'A lock-free bug in which a value changes from A to B and back to A, so a compare-and-swap succeeds although the data structure changed in between.',
      'zh-TW':
        '無鎖程式的一種錯誤：某個值從 A 變成 B 又變回 A，使 compare-and-swap 成功，儘管資料結構在這期間已經改變。',
    },
  },
  'spurious-wakeup': {
    en: 'spurious wakeup',
    'zh-TW': '假喚醒',
    definition: {
      en: 'A return from a condition-variable wait without a matching signal, which POSIX and Java allow, so a waiter must recheck its condition in a loop.',
      'zh-TW':
        '沒有對應的 signal 卻從條件變數的等待中返回，POSIX 與 Java 都允許這種情況，所以等待者必須在迴圈中重新檢查條件。',
    },
  },
  dentry: {
    en: 'dentry',
    'zh-TW': 'dentry',
    zhGloss: 'directory entry，目錄項目',
    definition: {
      en: 'The Linux in-memory object for one path component, linking a name to its inode and cached so repeated path lookups avoid the disk.',
      'zh-TW':
        'Linux 在記憶體中代表一個路徑元件的物件，把名稱連到它的 inode，並被快取起來，讓重複的路徑查找不必讀磁碟。',
    },
  },
  trim: {
    en: 'TRIM',
    'zh-TW': 'TRIM',
    zhGloss: '修剪指令',
    definition: {
      en: 'A command by which the file system tells a solid-state drive (SSD) which blocks no longer hold data, so the drive’s garbage collection need not copy them.',
      'zh-TW':
        '檔案系統用來告訴 SSD（solid-state drive，固態硬碟）哪些區塊已不再存放資料的指令，讓磁碟機的垃圾回收不必搬移它們。',
    },
  },
  fsck: {
    en: 'fsck',
    'zh-TW': 'fsck',
    zhGloss: 'file-system check，檔案系統檢查',
    definition: {
      en: 'A utility that scans a file system’s metadata after a crash, finds inconsistencies such as leaked blocks or wrong link counts, and repairs them.',
      'zh-TW': '在當機後掃描檔案系統 metadata、找出洩漏區塊或錯誤連結數等不一致並加以修復的工具。',
    },
  },
  snapshot: {
    en: 'snapshot',
    'zh-TW': '快照',
    definition: {
      en: 'A read-only or cloneable image of a file system, volume or virtual machine at one moment, usually made cheaply with copy-on-write.',
      'zh-TW':
        '檔案系統、磁碟區或虛擬機器在某一刻的唯讀或可複製映像，通常以寫入時複製低成本地建立。',
    },
  },
  'access-matrix': {
    en: 'access matrix',
    'zh-TW': '存取矩陣',
    definition: {
      en: 'A protection model whose rows are domains and columns are objects, with each cell listing the rights that domain has on that object.',
      'zh-TW': '一種保護模型：列是 domain，欄是物件，每一格列出該 domain 對該物件擁有的權利。',
    },
  },
  'nx-bit': {
    en: 'no-execute bit',
    'zh-TW': '禁止執行位元',
    definition: {
      en: 'A page-table bit that forbids running code from a page, so code injected into the stack or heap cannot execute; Windows calls the feature data execution prevention (DEP).',
      'zh-TW':
        '禁止從某個 page 執行程式碼的 page table 位元，使注入 stack 或 heap 的程式碼無法執行；Windows 稱這項功能為 DEP（data execution prevention）。',
    },
  },
  setuid: {
    en: 'setuid',
    'zh-TW': 'setuid',
    zhGloss: 'set user ID，設定使用者 ID',
    definition: {
      en: 'A file permission bit that makes a program run with its owner’s user ID instead of the caller’s, as passwd does to update the password file.',
      'zh-TW':
        '讓程式以檔案擁有者而非呼叫者的使用者 ID 執行的權限位元，例如 passwd 靠它修改密碼檔。',
    },
  },
  seccomp: {
    en: 'seccomp',
    'zh-TW': 'seccomp',
    zhGloss: 'secure computing mode，安全運算模式',
    definition: {
      en: 'A Linux facility with which a process limits the system calls it may make, usually through a classic BPF (Berkeley Packet Filter) program, to shrink the kernel’s attack surface.',
      'zh-TW':
        'Linux 讓行程限制自己可用之系統呼叫的機制，通常透過 classic BPF（Berkeley Packet Filter）過濾程式，以縮小核心的攻擊面。',
    },
  },
  'vm-exit': {
    en: 'VM exit',
    'zh-TW': 'VM exit',
    zhGloss: '虛擬機器退出',
    definition: {
      en: 'A switch from a guest to the hypervisor when the guest does something the hardware is set to intercept, such as executing CPUID or touching unmapped guest-physical memory; a VM entry resumes the guest.',
      'zh-TW':
        '客體做了硬體被設定要攔截的事（例如執行 CPUID 或存取尚未映射的客體實體記憶體）時，從客體切換到 hypervisor 的動作；VM entry 則讓客體繼續執行。',
    },
  },
};

/** zh-TW label for lists and tooltips: `page fault（分頁錯誤）`, or the plain zh-TW term. */
export function glossaryZhLabel(e: GlossaryEntry): string {
  return e.zhGloss ? `${e['zh-TW']}（${e.zhGloss}）` : e['zh-TW'];
}

/**
 * zh-TW sort key: English-kept terms sort by their Chinese gloss (the part after a leading
 * English expansion such as `interrupt service routine，`), so they fall among the others.
 */
export function glossaryZhSortKey(e: GlossaryEntry): string {
  return e.zhGloss ? e.zhGloss.slice(e.zhGloss.lastIndexOf('，') + 1) : e['zh-TW'];
}
