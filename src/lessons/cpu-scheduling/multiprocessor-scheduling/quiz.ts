import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main drawback of using a single shared ready queue across many CPU cores?',
      'zh-TW': '多核心（multicore）系統使用單一共用就緒佇列（SQMS）的主要缺點是什麼？',
    },
    options: [
      {
        en: 'Lock contention on the single queue plus loss of cache affinity as tasks bounce between cores',
        'zh-TW': '單一佇列的鎖競爭嚴重，且任務頻繁跨 CPU 核心遷移導致快取親和性喪失',
      },
      {
        en: 'One core is permanently forbidden from dispatching high-priority tasks',
        'zh-TW': '其中一顆 CPU 核心會永久無法派送高優先權任務',
      },
      {
        en: 'It cannot preempt tasks when their time quantum expires',
        'zh-TW': '時間配額到期時無法執行搶占',
      },
      {
        en: 'Each task must stay on the core that first ran it, so idle cores cannot help',
        'zh-TW': '每個任務都必須留在第一次執行它的 CPU 核心，閒置的 CPU 核心無法分擔',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Multiple cores must synchronize around one queue, and popping the next runnable task often moves it to a different CPU whose L1/L2 caches are cold.',
      'zh-TW':
        '所有 CPU 核心都必須搶同一個佇列的鎖，且每次取出就緒任務時往往換到不同的 CPU 核心執行，使先前累積的 L1/L2 快取資料失效。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Under per-core queues, what happens when a process has **hard** processor affinity (`CPU 0` only) and `CPU 1` becomes completely idle?',
      'zh-TW':
        '在每核佇列下，若行程設定了**硬親和性**（僅限 `CPU 0`）且 `CPU 1` 完全閒置，會發生什麼事？',
    },
    options: [
      {
        en: '`CPU 1` stays idle even though work is waiting in `CPU 0`’s queue',
        'zh-TW': '`CPU 1` 保持閒置，即使 `CPU 0` 佇列裡有任務在等',
      },
      {
        en: 'Pull migration immediately steals the waiting task onto `CPU 1`',
        'zh-TW': '拉取式負載平衡會立刻把等待中的任務偷到 `CPU 1`',
      },
      {
        en: 'The kernel automatically relaxes hard affinity into soft affinity after one quantum',
        'zh-TW': '核心會在一個配額後自動將硬親和性降為軟親和性',
      },
      {
        en: 'Both cores execute the same task simultaneously',
        'zh-TW': '兩顆 CPU 核心會同時執行該任務',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Hard affinity (e.g., Linux `sched_setaffinity`) is a strict constraint: load balancers never migrate a task off its allowed CPU mask.',
      'zh-TW':
        '硬親和性（例如 Linux 的 `sched_setaffinity`）是強制約束，負載平衡器不能將任務移到允許的 CPU 核心遮罩之外。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why should an OS scheduler coordinate with a NUMA (non-uniform memory access) system’s memory allocator?',
      'zh-TW':
        '為什麼作業系統排程器需要與 NUMA（non-uniform memory access，非均勻記憶體存取）系統的記憶體配置器相互配合？',
    },
    options: [
      {
        en: 'Running a task on the node that holds its memory avoids slower remote accesses',
        'zh-TW': '讓任務在存放其記憶體的節點上執行，可避免較慢的遠端存取',
      },
      {
        en: 'NUMA nodes do not have local caches, so every instruction hits main memory',
        'zh-TW': 'NUMA 節點沒有本地快取，每道指令都要讀寫主記憶體',
      },
      {
        en: 'Remote memory accesses cause kernel panics if a thread is migrated',
        'zh-TW': '跨節點遷移執行緒時遠端記憶體存取會導致核心當機',
      },
      { en: 'Only Node 0 can execute system calls', 'zh-TW': '只有 Node 0 可以執行系統呼叫' },
    ],
    answer: 0,
    explanation: {
      en: 'Local DRAM (dynamic RAM) attached to a CPU’s own socket has lower latency and higher bandwidth than crossing an inter-socket link to remote DRAM.',
      'zh-TW':
        '存取直接連在同插槽節點上的 DRAM（dynamic RAM，動態隨機存取記憶體）延遲更低、頻寬更高；跨節點存取遠端記憶體會造成顯著額外停頓。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'On a mobile SoC using ARM big.LITTLE (heterogeneous multiprocessing), which placement best balances performance and energy?',
      'zh-TW':
        '在採用 ARM big.LITTLE 的異質多處理器（HMP）手機晶片上，哪種配置最能兼顧效能與省電？',
    },
    options: [
      {
        en: 'Heavy compute on big cores, light background work on LITTLE cores',
        'zh-TW': '重運算放在大核心，輕量背景工作放在小核心',
      },
      {
        en: 'Pin all heavy tasks permanently to LITTLE cores to prevent thermal throttling',
        'zh-TW': '將所有重度運算永久綁在小核上以免發熱',
      },
      {
        en: 'Keep Big cores idle until every LITTLE core’s queue overflows',
        'zh-TW': '等到所有小核佇列塞爆前都不使用大核',
      },
      {
        en: 'Migrate every task between Big and LITTLE on every single tick',
        'zh-TW': '每個 tick 都強制所有任務在大小核之間來回切換',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Heterogeneous schedulers (like Linux’s Energy-Aware Scheduling, EAS) match heavy bursts to high-throughput Big cores to shorten completion time, and small periodic work to low-power LITTLE cores. Big cores use more energy per unit of work, so this trades some energy for speed.',
      'zh-TW':
        '異質排程器（例如 Linux 的能量感知排程 EAS）將重型工作交給高效能大核以縮短完成時間，輕量工作則交由省電小核處理。大核每單位工作較耗能，所以這是用一些能耗換取速度。',
    },
  },
];

export default quiz;
