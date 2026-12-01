import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these does each thread have its own copy of?',
      'zh-TW': '下列哪一項是每個執行緒各自擁有一份的？',
    },
    options: [
      { en: 'Global variables', 'zh-TW': '全域變數' },
      { en: 'The heap', 'zh-TW': 'Heap' },
      { en: 'The stack', 'zh-TW': 'Stack' },
      { en: 'The open-file table', 'zh-TW': '開啟檔案表' },
    ],
    answer: 2,
    explanation: {
      en: 'Each thread needs its own stack (and registers/PC) because it runs its own sequence of calls. Globals, heap and open files belong to the process and are shared.',
      'zh-TW':
        '每個執行緒執行自己的一連串函式呼叫，所以需要自己的 stack（以及暫存器、PC）。全域變數、heap（堆積）、開啟的檔案屬於行程，由執行緒共用。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is switching between two threads of the same process usually cheaper than switching between two processes?',
      'zh-TW': '為什麼在同一行程的兩個執行緒之間切換，通常比在兩個行程之間切換便宜？',
    },
    options: [
      { en: 'Threads do not have registers', 'zh-TW': '執行緒沒有暫存器' },
      {
        en: 'The address space stays the same, so page tables do not change',
        'zh-TW': '位址空間不變，所以 page table 不用換',
      },
      {
        en: 'Threads of one process always share one core, so no cache is lost',
        'zh-TW': '同一行程的執行緒總在同一個 CPU 核心上，所以快取不會流失',
      },
      { en: 'The kernel is not involved', 'zh-TW': '核心不參與' },
    ],
    answer: 1,
    explanation: {
      en: 'Only the register set and stack pointer change. A process switch also changes the page-table base and, without address-space tags, flushes the TLB (translation look-aside buffer); even with ASIDs (address-space identifiers) or x86’s PCIDs (process-context identifiers), the new process’s TLB entries and cache lines are often cold (see “The PCB and the Context Switch”). (With kernel threads the kernel is still involved in the switch.)',
      'zh-TW':
        '只需要更換暫存器組與 stack pointer（堆疊指標）。行程切換還要換 page table（頁表）基底；沒有位址空間標記時會清空 TLB（translation look-aside buffer，轉譯後備緩衝區），即使有 ASID（address-space identifier，位址空間識別碼）或 x86 的 PCID（process-context identifier），新行程的 TLB 項目與快取內容也常是冷的（見「PCB 與 context switch」）。（使用核心執行緒時，切換仍需要核心參與。）',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Thread A passes a pointer to one of its local variables to thread B, then A’s function returns. What happens when B uses the pointer?',
      'zh-TW':
        '執行緒 A 把自己某個區域變數的指標傳給執行緒 B，接著 A 的函式返回。B 使用這個指標時會怎樣？',
    },
    options: [
      {
        en: 'Segmentation fault: stacks are protected from other threads',
        'zh-TW': 'Segmentation fault：stack 受到保護，其他執行緒不能存取',
      },
      {
        en: 'It reads a stale or reused stack slot — undefined behavior',
        'zh-TW': '讀到過期或已被重用的 stack 位置——未定義行為',
      },
      {
        en: 'The value is copied into B’s stack automatically',
        'zh-TW': '值會自動複製到 B 的 stack',
      },
      { en: 'Compile error', 'zh-TW': '編譯錯誤' },
    ],
    answer: 1,
    explanation: {
      en: 'All stacks are in one address space, so the access “works”, but the variable no longer exists. Pass heap memory or data whose lifetime outlasts the thread instead (as main() does with ids[]).',
      'zh-TW':
        '所有 stack 都在同一個位址空間（address space），所以存取「可以執行」，但那個變數已經不存在了。應該傳遞生命週期比執行緒更長的資料，例如 heap 記憶體，或像 main() 中的 ids[]。',
    },
  },
];

export default quiz;
