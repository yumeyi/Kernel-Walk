import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the difference between Process-Contention Scope (PCS) and System-Contention Scope (SCS)?',
      'zh-TW': '行程競爭範圍（PCS）與系統競爭範圍（SCS）的差別是什麼？',
    },
    options: [
      {
        en: 'PCS picks among one process’s threads in the user library; SCS picks among all kernel threads',
        'zh-TW': 'PCS 由執行緒函式庫在同一行程的執行緒間挑選；SCS 由核心在全系統的核心執行緒間挑選',
      },
      {
        en: 'PCS only runs on multiprocessors, while SCS requires a single-core CPU',
        'zh-TW': 'PCS 只適用於多處理器，而 SCS 僅能用於單核心 CPU',
      },
      {
        en: 'PCS prevents threads inside the same process from sharing heap memory',
        'zh-TW': 'PCS 會阻止同一行程內的執行緒共用 heap 記憶體',
      },
      {
        en: 'SCS runs in user space and PCS in the kernel, so SCS avoids a system call per switch',
        'zh-TW': 'SCS 在使用者空間執行、PCS 在核心執行，所以 SCS 每次切換都不需要系統呼叫',
      },
    ],
    answer: 0,
    explanation: {
      en: 'In M:1 or M:M libraries, user-level scheduling (PCS) happens within the process boundary, while kernel-level scheduling (SCS) decides which kernel thread / LWP (lightweight process) gets each CPU.',
      'zh-TW':
        '在 M:1 或 M:M 模型中，使用者空間內的挑選屬於 PCS；核心決定全系統哪個 LWP（lightweight process，輕量級行程）或核心執行緒占用 CPU 則屬於 SCS。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'On Linux (NPTL, the Native POSIX Thread Library) or macOS, what does `pthread_attr_setscope(&attr, PTHREAD_SCOPE_PROCESS)` typically return?',
      'zh-TW':
        '在 Linux（NPTL，Native POSIX Thread Library）或 macOS 上呼叫 `pthread_attr_setscope(&attr, PTHREAD_SCOPE_PROCESS)` 通常會回傳什麼？',
    },
    options: [
      {
        en: '`ENOTSUP`, because those systems implement only the 1:1 model (SCS)',
        'zh-TW': '`ENOTSUP`，因為這些系統只實作一對一執行緒模型（僅支援 SCS）',
      },
      {
        en: '`0`, switching the process permanently to an M:1 user-space scheduler',
        'zh-TW': '`0`，把該行程永久切換成 M:1 使用者層排程器',
      },
      {
        en: '`EINVAL`, because `pthread_attr_t` cannot set scheduling attributes',
        'zh-TW': '`EINVAL`，因為 `pthread_attr_t` 無法設定排程屬性',
      },
      {
        en: '`EAGAIN`, until a second CPU core becomes idle',
        'zh-TW': '`EAGAIN`，直到有第二顆 CPU 核心閒置為止',
      },
    ],
    answer: 0,
    explanation: {
      en: 'POSIX lets an implementation support either scope or both. Linux (NPTL) and macOS implement only the 1:1 model, so they support only `PTHREAD_SCOPE_SYSTEM` and reject `PTHREAD_SCOPE_PROCESS` with `ENOTSUP`.',
      'zh-TW':
        'POSIX 允許實作只支援其中一種範圍，或兩種都支援。Linux（NPTL）與 macOS 只實作 1:1 模型，因此只支援 `PTHREAD_SCOPE_SYSTEM`，對 `PTHREAD_SCOPE_PROCESS` 回傳 `ENOTSUP`。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Process A has 3 runnable threads and Process B has 1 runnable thread. On a 1:1 SCS system where the kernel gives equal CPU time to every kernel thread, what percentage of CPU does Process A get?',
      'zh-TW':
        '行程 A 有 3 條就緒執行緒、行程 B 有 1 條就緒執行緒。在核心對每條核心執行緒平等分配 CPU 的 1:1 SCS 系統中，行程 A 會分到多少百分比的 CPU？',
    },
    answer: 75,
    tolerance: 0.1,
    unit: '%',
    explanation: {
      en: 'Under 1:1 SCS, the kernel schedules 4 equal kernel threads total (3 in A, 1 in B), so Process A gets 3 / 4 = 75% (versus 50% under M:1 where each process has 1 LWP).',
      'zh-TW':
        '在 1:1 SCS 下，核心看到總共 4 條對等的核心執行緒（A 有 3 條、B 有 1 條），因此行程 A 獲得 3 / 4 = 75%（相較之下，M:1 下各只有 1 個 LWP，雙方各拿 50%）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which thread model uses ONLY SCS for thread scheduling?',
      'zh-TW': '下列哪一種執行緒對應模型完全只使用 SCS？',
    },
    options: [
      { en: 'One-to-One (1:1)', 'zh-TW': '一對一模型（1:1）' },
      { en: 'Many-to-One (M:1)', 'zh-TW': '多對一模型（M:1）' },
      { en: 'Many-to-Many (M:M)', 'zh-TW': '多對多模型（M:M）' },
      { en: 'Two-level with unbound threads', 'zh-TW': '含未綁定執行緒的雙層模型' },
    ],
    answer: 0,
    explanation: {
      en: 'In 1:1, every user thread maps directly to a kernel thread, so the kernel’s global SCS scheduler handles all thread scheduling directly.',
      'zh-TW':
        '在一對一模型中，每條使用者執行緒（user thread）直接對應一條核心執行緒，因此所有執行緒皆由核心的 SCS 全域排程器（scheduler）直接排程。',
    },
  },
];

export default quiz;
