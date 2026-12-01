import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'ws-phases', mode: 'workingset' },
    prompt: {
      en: 'What is thrashing?',
      'zh-TW': '什麼是 thrashing（輾轉現象）？',
    },
    options: [
      {
        en: 'Processes spend more time paging than executing, because their working sets do not fit in memory',
        'zh-TW': '行程忙著換入換出 page 而無法執行，因為工作集放不進記憶體',
      },
      {
        en: 'The disk arm moves back and forth so often that each seek is slower than the page transfer',
        'zh-TW': '磁臂來回移動太頻繁，每次 seek 都比 page 傳輸還慢',
      },
      { en: 'Two threads wait for each other forever', 'zh-TW': '兩個執行緒永遠互相等待' },
    ],
    answer: 0,
    explanation: {
      en: 'Each fault evicts a page that is needed again almost at once, so processes keep faulting and the CPU sits idle waiting for the paging device.',
      'zh-TW':
        '每次錯誤都會逐出一個馬上又要用的 page（分頁），所以行程不斷出錯，CPU 則閒置著等待 paging 裝置。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'ws-quiet', mode: 'workingset' },
    prompt: {
      en: 'Three processes have working-set sizes 5, 4 and 6 frames. How many frames D do they demand in total?',
      'zh-TW':
        '三個行程的工作集（working set）大小分別是 5、4、6 個 frame（頁框）。總需求 D 是多少個 frame？',
    },
    answer: 15,
    explanation: {
      en: 'D = ΣWSS = 5 + 4 + 6 = 15. With only 12 frames (D > m) the working-set model suspends a process; with 15 or more (D ≤ m) everything fits — the linked example uses 16.',
      'zh-TW':
        'D = ΣWSS = 5 + 4 + 6 = 15。如果只有 12 個 frame（D > m），工作集模型會暫停一個行程；有 15 個以上（D ≤ m）就都放得下（連結的範例用 16 個）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'Reference string 1 2 3 2 1 4 4 4 with window Δ = 4. What is the working-set size after the 6th reference?',
      'zh-TW': '參照字串 1 2 3 2 1 4 4 4，視窗 Δ = 4。第 6 次參照之後的工作集大小是多少？',
    },
    answer: 4,
    explanation: {
      en: 'The window holds the last 4 references: 3 2 1 4 → four distinct pages. After the 8th reference it holds 1 4 4 4 → only 2 pages.',
      'zh-TW':
        '視窗是最近 4 次參照：3 2 1 4 → 四個不同的 page。第 8 次參照之後是 1 4 4 4 → 只有 2 個 page。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'The CPU looks idle, so the scheduler admits another process, which takes frames from the others. What is likely to happen when the system is already thrashing?',
      'zh-TW':
        'CPU 看起來閒置，所以排程器（scheduler）多放入一個行程，它會搶走其他行程的 frame。當系統已經發生 thrashing 時，可能發生什麼事？',
    },
    options: [
      {
        en: 'Utilization falls even further: more page faults, even more idle CPU',
        'zh-TW': '使用率進一步下降：更多 page fault、CPU 更閒',
      },
      {
        en: 'Utilization rises, because the new process gives the CPU work while the others wait for disk',
        'zh-TW': '使用率上升，因為其他行程等磁碟時，新行程讓 CPU 有事可做',
      },
      { en: 'Nothing changes', 'zh-TW': '沒有變化' },
    ],
    answer: 0,
    explanation: {
      en: 'The idle time is page-fault I/O, not lack of work. The right response is the opposite: reduce the degree of multiprogramming (suspend a process) or give processes the frames their working sets need.',
      'zh-TW':
        '閒置的時間其實是 page fault（分頁錯誤）的 I/O，而不是沒有工作。正確的反應恰好相反：降低 degree of multiprogramming（多元程式程度）（暫停一個行程），或給行程足夠放下工作集的 frame。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'pff', mode: 'pff' },
    prompt: {
      en: 'Under page-fault-frequency control a process’s fault rate rises above the upper bound. What does the OS do?',
      'zh-TW': '在 page fault 頻率（PFF）控制下，行程的錯誤率超過上界。作業系統會怎麼做？',
    },
    options: [
      {
        en: 'Gives the process another frame (and suspends a process if none is free)',
        'zh-TW': '再給行程一個 frame（若沒有空的 frame，就暫停某個行程）',
      },
      {
        en: 'Takes a frame away, because a high fault rate means the process is wasting the frames it has',
        'zh-TW': '拿走一個 frame，因為錯誤率高表示行程沒有善用手上的 frame',
      },
      { en: 'Switches the replacement algorithm to FIFO', 'zh-TW': '把置換演算法改成 FIFO' },
    ],
    answer: 0,
    explanation: {
      en: 'A high fault rate means the allocation is too small for the current locality; a very low rate means it may be too large, so a frame can be taken back.',
      'zh-TW':
        '錯誤率高代表配置的 frame 對目前的區域性（locality）來說太少；錯誤率很低則可能太多，可以收回一個 frame。',
    },
  },
];

export default quiz;
