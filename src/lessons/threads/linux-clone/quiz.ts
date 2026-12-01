import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'How does the Linux kernel represent processes and POSIX threads internally?',
      'zh-TW': 'Linux 核心內部如何表示行程與 POSIX 執行緒？',
    },
    options: [
      {
        en: 'Both are tasks (`task_struct`) created by `clone()`/`clone3()`, with different sharing flags',
        'zh-TW': '兩者都是用 `clone()`／`clone3()` 建立的任務（`task_struct`），只是共用旗標不同',
      },
      {
        en: 'Processes use `task_struct`, while Linux does not support kernel-level threads',
        'zh-TW': '行程使用 `task_struct`，而 Linux 不支援核心層級的執行緒',
      },
      {
        en: 'Threads are scheduled purely in user space without any `task_struct` entry',
        'zh-TW': '執行緒完全在使用者空間排程，核心中沒有任何 `task_struct` 項目',
      },
      {
        en: '`pthread_create()` uses `fork()` with an extra flag to disable memory copying',
        'zh-TW': '`pthread_create()` 呼叫 `fork()` 並加上停用記憶體複製的旗標',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Linux treats every runnable execution context as a task (`task_struct`). `fork()` and `pthread_create()` (NPTL, Native POSIX Thread Library) both reach the kernel’s `copy_process()` through `clone()` (glibc 2.34+ `pthread_create()` uses `clone3()` with the same flags), differing in which `CLONE_*` flags are set.',
      'zh-TW':
        'Linux 將每個可執行的單元都視為任務（`task_struct`）。`fork()` 與 `pthread_create()`（NPTL，Native POSIX Thread Library）底層都經由 `clone()` 進入核心的 `copy_process()`（glibc 2.34 起 `pthread_create()` 改用 `clone3()`，旗標相同），差別只在傳入的 `CLONE_*` 旗標。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What happens if you call `clone()` with `CLONE_THREAD` set, while `CLONE_SIGHAND` and `CLONE_VM` are cleared?',
      'zh-TW':
        '若呼叫 `clone()` 時設定 `CLONE_THREAD`，但未設定 `CLONE_SIGHAND` 與 `CLONE_VM`，結果會如何？',
    },
    options: [
      {
        en: 'The kernel rejects the call immediately with `-EINVAL`',
        'zh-TW': '核心會立刻拒絕此呼叫並回傳 `-EINVAL`',
      },
      {
        en: 'It succeeds and creates a thread with an isolated copy-on-write heap',
        'zh-TW': '會成功建立一個擁有寫入時複製隔離 heap 的執行緒',
      },
      {
        en: 'It silently ignores `CLONE_THREAD` and runs like `fork()`',
        'zh-TW': '會靜默忽略 `CLONE_THREAD`，行為等同於 `fork()`',
      },
      { en: 'It creates a zombie child process immediately', 'zh-TW': '會立刻產生一個殭屍子行程' },
    ],
    answer: 0,
    explanation: {
      en: 'In `kernel/fork.c`, `copy_process()` enforces `CLONE_THREAD -> CLONE_SIGHAND -> CLONE_VM`: a thread group must share signal handlers, and shared handlers must share the address space.',
      'zh-TW':
        '在 `kernel/fork.c` 的 `copy_process()` 中，核心強制檢查 `CLONE_THREAD → CLONE_SIGHAND → CLONE_VM`：同一執行緒群組必須共用訊號處理常式，共用處理常式又必須共用位址空間（address space）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Even when `CLONE_VM | CLONE_FS | CLONE_FILES | CLONE_SIGHAND | CLONE_THREAD` are all set, what remains private to the new task?',
      'zh-TW':
        '即使 `CLONE_VM | CLONE_FS | CLONE_FILES | CLONE_SIGHAND | CLONE_THREAD` 全部開啟，新任務仍有哪一項保持私有？',
    },
    options: [
      {
        en: 'CPU registers, stack pointer, TID, and blocked signal mask',
        'zh-TW': 'CPU 暫存器、stack pointer、TID 與訊號遮罩',
      },
      {
        en: 'The heap and global variables, which each thread gets copied on write',
        'zh-TW': 'Heap 與全域變數，每個執行緒在寫入時各自複製一份',
      },
      {
        en: 'The open-file descriptor table (`files_struct`)',
        'zh-TW': '開啟檔案描述子表（`files_struct`）',
      },
      {
        en: 'The thread group ID returned by `getpid()`',
        'zh-TW': '`getpid()` 傳回的執行緒群組編號（TGID）',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Every thread needs its own execution context — registers, stack and TID (thread ID) — and its own per-thread signal mask (`sigprocmask` / `pthread_sigmask`). Everything else in that list is shared.',
      'zh-TW':
        '每個執行緒都必須有獨立的執行狀態：暫存器、stack（堆疊）與 TID（thread ID，執行緒編號），以及各自的訊號遮罩（`pthread_sigmask`）。其餘選項皆由同群組執行緒共用。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Suppose a child is cloned with `CLONE_VM | CLONE_FILES` (but not `CLONE_FS` or `CLONE_THREAD`). If the child calls `chdir("/tmp")` and `close(3)`, what happens in the parent?',
      'zh-TW':
        '假設以 `CLONE_VM | CLONE_FILES`（未設 `CLONE_FS` 與 `CLONE_THREAD`）建立子任務。當子任務呼叫 `chdir("/tmp")` 與 `close(3)` 後，父任務會發生什麼事？',
    },
    options: [
      {
        en: 'Parent’s working directory stays unchanged, but `fd 3` is now closed in the parent',
        'zh-TW': '父任務的工作目錄維持不變，但 `fd 3` 在父任務中也已被關閉',
      },
      {
        en: 'Both parent’s working directory and `fd 3` are affected',
        'zh-TW': '父任務的工作目錄與 `fd 3` 都會受到影響',
      },
      {
        en: 'Neither is affected because `CLONE_THREAD` is not set',
        'zh-TW': '兩者都不受影響，因為沒有設定 `CLONE_THREAD`',
      },
      {
        en: 'Parent’s working directory changes to `/tmp`, while `fd 3` stays open',
        'zh-TW': '父任務的工作目錄變成 `/tmp`，而 `fd 3` 保持開啟',
      },
    ],
    answer: 0,
    explanation: {
      en: '`CLONE_FILES` shares `files_struct`, so closing `fd 3` removes it for both tasks. Because `CLONE_FS` is off, each task has its own `fs_struct` and independent working directory.',
      'zh-TW':
        '`CLONE_FILES` 共用 `files_struct`，因此關閉 `fd 3` 會同時關閉雙方的同號描述子；而未設定 `CLONE_FS` 使雙方保有各自獨立的 `fs_struct` 與工作目錄（working directory）。',
    },
  },
];

export default quiz;
