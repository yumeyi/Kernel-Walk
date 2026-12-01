import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does fork() copy with copy-on-write?',
      'zh-TW': '採用寫入時複製（copy-on-write）的 fork() 會複製什麼？',
    },
    options: [
      {
        en: 'All pages, but copied lazily in the background after fork returns',
        'zh-TW': '所有 page，但在 fork 返回之後於背景慢慢複製',
      },
      {
        en: 'Only the page table (and the bookkeeping); pages are copied later, if ever',
        'zh-TW': '只有 page table（以及簿記資料）；page 以後才複製，也可能永遠不複製',
      },
      {
        en: 'Only the code pages, since data pages are always written soon after fork() anyway',
        'zh-TW': '只複製程式碼 page，因為資料 page 在 fork() 之後反正很快就會被寫入',
      },
    ],
    answer: 1,
    explanation: {
      en: 'The child gets its own page table pointing at the parent’s frames, with the writable pages marked read-only in both. See the fork step of the first example.',
      'zh-TW':
        '子行程（child process）得到自己的 page table（頁表），指向父行程（parent process）的 frame（頁框），而可寫的 page（分頁）在兩邊都被標為唯讀。見第一個範例的 fork 步驟。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'classic' },
    prompt: {
      en: 'Load “fork, then both processes write page 2”. How many pages are copied in total?',
      'zh-TW': '載入「fork 之後，兩個行程都寫入 page 2」。總共複製了幾個 page？',
    },
    answer: 1,
    explanation: {
      en: 'B’s write copies the page (reference count 2 → 1). When A writes afterwards, it is the last owner: the entry just becomes writable again, with no copy.',
      'zh-TW':
        'B 的寫入複製了該 page（參照計數 2 → 1）。之後 A 寫入時它是最後的擁有者：項目只是重新變成可寫，不需要複製。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'segv' },
    prompt: {
      en: 'A write to a read-only page faults. How does the kernel know whether to copy the page or to kill the process?',
      'zh-TW': '寫入唯讀 page 會發生錯誤。核心如何知道該複製 page 還是終止行程？',
    },
    options: [
      { en: 'It always copies the page, whatever the reason', 'zh-TW': '不管原因，一律複製 page' },
      {
        en: 'The hardware reports a separate copy-on-write bit in the fault error code, so the kernel just reads it',
        'zh-TW': '硬體會在錯誤碼中回報一個獨立的寫入時複製位元，核心只要讀取它就知道',
      },
      {
        en: 'It checks its own records: copy-on-write pages are copied, truly read-only ones get SIGSEGV',
        'zh-TW': '看自己的紀錄：寫入時複製的 page 就複製，真正唯讀的則送出 SIGSEGV',
      },
    ],
    answer: 2,
    explanation: {
      en: 'The hardware only reports “write to a read-only page”. The reason is in the OS’s own records (the last example writes to a code page).',
      'zh-TW':
        '硬體只回報「寫入唯讀 page」。原因記在作業系統自己的記錄裡（最後一個範例就是寫入程式碼 page）。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'fork-exit' },
    prompt: {
      en: 'Why does a process that calls fork() and then exec() immediately benefit most from copy-on-write?',
      'zh-TW': '為什麼 fork() 之後馬上呼叫 exec() 的行程，最能受益於寫入時複製？',
    },
    options: [
      {
        en: 'exec() replaces the address space, so almost none of the shared pages is ever written and copied',
        'zh-TW': 'exec() 會取代整個位址空間，所以幾乎沒有 shared page 會被寫入或複製',
      },
      {
        en: 'exec() reuses the child’s copied pages for the new program, so the copying is not wasted',
        'zh-TW': 'exec() 會把子行程已複製的 page 拿來給新程式用，所以複製不算浪費',
      },
      {
        en: 'exec() makes the parent’s pages writable again for the child',
        'zh-TW': 'exec() 讓子行程重新取得父行程 page 的寫入權',
      },
    ],
    answer: 0,
    explanation: {
      en: 'An eager fork would copy the whole address space just to throw it away. Compare the counters in “fork followed by an immediate exit”.',
      'zh-TW':
        '立即複製的 fork 會把整個位址空間（address space）複製一遍，然後馬上丟掉。比較「fork 後立刻結束」範例中的計數器。',
    },
  },
];

export default quiz;
