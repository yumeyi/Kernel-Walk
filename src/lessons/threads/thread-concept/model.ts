import type { Localized } from '@/i18n/locales';

export type RegionId = 'code' | 'data' | 'heap' | 'files' | 'regs' | 'stack' | 'tls';
export type ViewMode = 'single' | 'multi' | 'processes';

export interface Region {
  id: RegionId;
  /** Shared by all threads of a process, or one per thread. */
  scope: 'process' | 'thread';
  name: Localized;
  contains: Localized;
  /** What this means between two separate processes (e.g. after fork()). */
  acrossProcesses: Localized;
  /** The consequence a programmer must keep in mind. */
  pitfall: Localized;
}

export const REGIONS: Record<RegionId, Region> = {
  code: {
    id: 'code',
    scope: 'process',
    name: { en: 'Code (text)', 'zh-TW': '程式碼（text）' },
    contains: {
      en: 'The machine instructions of the program, including every thread function. All threads execute the same code, each at its own program counter.',
      'zh-TW':
        '程式的機器指令，包含所有執行緒函式。所有執行緒執行同一份程式碼，只是各自的程式計數器（PC）不同。',
    },
    acrossProcesses: {
      en: 'Each process has its own mapping, but read-only code pages of the same program or library are usually backed by the same physical frames.',
      'zh-TW':
        '每個行程有自己的映射，但同一個程式或函式庫的唯讀程式碼 page（分頁），通常映射到同一組 frame（頁框）。',
    },
    pitfall: {
      en: 'Code is read-only, so sharing it is safe.',
      'zh-TW': '程式碼是唯讀的，所以共享是安全的。',
    },
  },
  data: {
    id: 'data',
    scope: 'process',
    name: { en: 'Global data', 'zh-TW': '全域資料' },
    contains: {
      en: 'Global and static variables (the data and bss sections), such as `counter` in the example.',
      'zh-TW': '全域與 static 變數（data 與 bss 區段），例如範例中的 `counter`。',
    },
    acrossProcesses: {
      en: 'Separate copies. After fork() the child starts with the same values (copy-on-write), but writes in one process are invisible to the other.',
      'zh-TW':
        '各自一份。fork() 之後子行程一開始的值相同（寫入時複製），但一方寫入後另一方看不到。',
    },
    pitfall: {
      en: 'Every thread can read and write it at the same time: `counter++` from several threads is a race condition and needs a mutex or an atomic operation.',
      'zh-TW':
        '所有執行緒都能同時讀寫：多個執行緒執行 `counter++` 會產生競爭條件，需要互斥鎖（mutex）或原子操作。',
    },
  },
  heap: {
    id: 'heap',
    scope: 'process',
    name: { en: 'Heap', 'zh-TW': 'Heap（堆積）' },
    contains: {
      en: 'Memory from malloc()/new, in the one address space all threads share; any thread holding a pointer can use the block. (Allocators may keep several arenas internally, but they are all in that address space.)',
      'zh-TW':
        '由 malloc()／new 配置的記憶體，位在所有執行緒共用的同一個位址空間中；任何持有指標的執行緒都能使用該區塊。（配置器內部可能分成數個 arena，但都在這個位址空間裡。）',
    },
    acrossProcesses: {
      en: 'Separate heaps. A pointer value means nothing in another process.',
      'zh-TW': '各自獨立的 heap。指標的值在另一個行程中沒有意義。',
    },
    pitfall: {
      en: 'Shared data structures on the heap need synchronization; freeing a block another thread still uses is a use-after-free bug.',
      'zh-TW':
        'heap 上共用的資料結構需要同步；釋放另一個執行緒仍在使用的區塊會造成 use-after-free。',
    },
  },
  files: {
    id: 'files',
    scope: 'process',
    name: { en: 'Open files & OS resources', 'zh-TW': '開啟的檔案與 OS 資源' },
    contains: {
      en: 'The file-descriptor table, current directory, signal handlers and other per-process kernel state. `stdout` used by printf() is one shared descriptor.',
      'zh-TW':
        '檔案描述子表、目前目錄、訊號處理常式等每個行程的核心狀態。printf() 使用的 `stdout` 就是一個共用的描述子。',
    },
    acrossProcesses: {
      en: 'After fork() the child gets a copy of the descriptor table; both entries refer to the same open file, so they share the file offset.',
      'zh-TW':
        'fork() 之後子行程得到描述子表的副本；兩邊的項目指向同一個開啟的檔案，因此共用檔案位移量（offset）。',
    },
    pitfall: {
      en: 'One thread calling close(fd) or chdir() affects all threads.',
      'zh-TW': '某個執行緒呼叫 close(fd) 或 chdir()，會影響所有執行緒。',
    },
  },
  regs: {
    id: 'regs',
    scope: 'thread',
    name: { en: 'Registers & PC', 'zh-TW': '暫存器與 PC' },
    contains: {
      en: 'The program counter, stack pointer and general registers — the thread’s execution state, saved in its thread control block when it is not running.',
      'zh-TW':
        '程式計數器、stack pointer 與一般暫存器，也就是執行緒的執行狀態；不在執行時會存在它的執行緒控制區塊（TCB）中。',
    },
    acrossProcesses: {
      en: 'Each process has its own threads, each with its own registers.',
      'zh-TW': '每個行程有自己的執行緒，各自擁有暫存器。',
    },
    pitfall: {
      en: 'Switching between threads of the same process only swaps registers and stack — no address-space switch — which is why it is cheaper than a process switch.',
      'zh-TW':
        '同一行程內的執行緒切換只需交換暫存器與 stack，不必切換位址空間，所以比行程切換便宜。',
    },
  },
  stack: {
    id: 'stack',
    scope: 'thread',
    name: { en: 'Stack', 'zh-TW': 'Stack（堆疊）' },
    contains: {
      en: 'Local variables, function arguments and return addresses of the calls this thread is making, such as `id` in worker().',
      'zh-TW': '這個執行緒正在進行的函式呼叫的區域變數、參數與返回位址，例如 worker() 中的 `id`。',
    },
    acrossProcesses: {
      en: 'Separate, like everything else in the address space.',
      'zh-TW': '各自獨立，就像位址空間中的其他部分。',
    },
    pitfall: {
      en: 'Private by convention, not by protection: all stacks live in the same address space, so a pointer to a local variable passed to another thread still works — and dangles once the function returns.',
      'zh-TW':
        '「私有」只是慣例，並沒有保護：所有 stack 都在同一個位址空間，把區域變數的指標傳給另一個執行緒仍然可用，但函式返回後就成了懸空指標。',
    },
  },
  tls: {
    id: 'tls',
    scope: 'thread',
    name: { en: 'Thread-local storage', 'zh-TW': '執行緒區域儲存（TLS）' },
    contains: {
      en: 'Variables declared `_Thread_local` (C11) or created with pthread_key_create(): one instance per thread, such as `calls` in the example. `errno` is thread-local too.',
      'zh-TW':
        '以 `_Thread_local`（C11）宣告或用 pthread_key_create() 建立的變數：每個執行緒各一份，例如範例中的 `calls`。`errno` 也是執行緒區域的。',
    },
    acrossProcesses: {
      en: 'Separate.',
      'zh-TW': '各自獨立。',
    },
    pitfall: {
      en: 'Useful when a global must be per-thread (e.g. errno, per-thread caches) without passing it through every call.',
      'zh-TW':
        '適合「需要像全域變數一樣方便、但每個執行緒各自一份」的資料（例如 errno、每個執行緒的快取）。',
    },
  },
};

export const SHARED: RegionId[] = ['code', 'data', 'heap', 'files'];
export const PRIVATE: RegionId[] = ['regs', 'stack', 'tls'];

export function threadCount(mode: ViewMode) {
  return mode === 'multi' ? 3 : 1;
}

export function processCount(mode: ViewMode) {
  return mode === 'processes' ? 2 : 1;
}
