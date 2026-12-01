import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'cfs-nice', mode: 'cfs' },
    prompt: {
      en: 'How does Linux’s `vruntime` evolve for a high-priority task (`nice = -5`, weight `3121`) compared to a `nice = 0` task (weight `1024`) over the same 1 ms of CPU execution?',
      'zh-TW':
        '同樣執行 1 ms，較高優先權任務（`nice = -5`，權重 `3121`）與預設任務（`nice = 0`，權重 `1024`）的 `vruntime` 增加幅度有何差別？',
    },
    options: [
      {
        en: 'Its `vruntime` grows ~3× more slowly, so it is picked more often and gets ~3× more CPU',
        'zh-TW': '它的 `vruntime` 增長慢約 3 倍，因此較常被挑中，得到約 3 倍的 CPU 時間',
      },
      {
        en: 'The `nice = -5` task’s `vruntime` grows ~3× faster so it gets preempted earlier',
        'zh-TW': '`nice = -5` 的任務 `vruntime` 成長快約 3 倍而更早被搶占',
      },
      {
        en: 'Both advance by exactly `1.0` per ms regardless of `nice` value',
        'zh-TW': '不論 `nice` 為何，兩者每毫秒都固定增加 `1.0`',
      },
      {
        en: 'Higher priority tasks bypass `vruntime` and always starve `nice = 0` tasks',
        'zh-TW': '高優先權任務不計算 `vruntime`，會永遠讓 `nice = 0` 任務飢餓',
      },
    ],
    answer: 0,
    explanation: {
      en: '`Δvruntime = Δt × (1024 / weight)`. With weight `3121`, 1 ms of real CPU adds only `1024 / 3121 ≈ 0.328` ms of virtual runtime.',
      'zh-TW':
        '`Δvruntime = Δt × (1024 / weight)`。當權重為 `3121` 時，實際執行 1 ms 只累積 `1024 / 3121 ≈ 0.328` ms 的虛擬時間。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Before Linux 6.6, when a sleeping task woke up, CFS (Completely Fair Scheduler) raised its `vruntime` to about `min_vruntime` instead of keeping its old, much smaller value. Why?',
      'zh-TW':
        '在 Linux 6.6 之前，睡眠中的任務醒來時，CFS（Completely Fair Scheduler，完全公平排程器）會把它的 `vruntime` 拉到接近 `min_vruntime`，而不保留遠落後的舊值。為什麼？',
    },
    options: [
      {
        en: 'So a task that slept for minutes cannot then monopolize the CPU for minutes',
        'zh-TW': '避免睡了幾分鐘的任務醒來後獨占 CPU 好幾分鐘',
      },
      {
        en: 'So the woken task runs last, behind every task that stayed runnable',
        'zh-TW': '讓醒來的任務排到最後，等所有一直可執行的任務跑完才輪到它',
      },
      {
        en: 'To permanently lower the sleeping task’s `nice` priority',
        'zh-TW': '為了永久降低睡眠任務的 `nice` 優先權',
      },
      {
        en: 'To force the waking task to migrate to a different NUMA node',
        'zh-TW': '為了強制該任務遷移到另一個 NUMA 節點',
      },
    ],
    answer: 0,
    explanation: {
      en: 'CFS set the waking task’s `vruntime` to `max(se.vruntime, min_vruntime − sched_latency/2)`: a small latency credit for interactivity without letting sleepers starve CPU-bound tasks. EEVDF (Earliest Eligible Virtual Deadline First, 6.6+) instead places a waking task using the lag it had when it went to sleep.',
      'zh-TW':
        'CFS 把喚醒者的 `vruntime` 設為 `max(se.vruntime, min_vruntime − sched_latency/2)`：給一點延遲補償以照顧互動性，又不讓長期睡眠者使 CPU-bound（CPU 密集）的任務飢餓。EEVDF（Earliest Eligible Virtual Deadline First，6.6 起）則改以任務入睡時的 lag 來決定它醒來後的位置。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'eevdf-latency', mode: 'eevdf' },
    prompt: {
      en: 'What extra mechanism did **EEVDF** (Linux 6.6+) introduce on top of CFS’s `vruntime` fairness?',
      'zh-TW': 'Linux 6.6 起的 **EEVDF** 在 CFS 的 `vruntime` 公平基礎上新增了什麼核心機制？',
    },
    options: [
      {
        en: 'Eligibility (`lag ≥ 0`) plus an earliest virtual deadline, so short-slice tasks get low latency without extra CPU share',
        'zh-TW': '合格性判定（`lag ≥ 0`）加上最早虛擬截止時間，讓短配額任務延遲低又不多占 CPU',
      },
      {
        en: 'Fixed O(1) active/expired bitmask arrays with 140 static queues',
        'zh-TW': '回到 140 個靜態佇列的 O(1) active/expired 位元遮罩陣列',
      },
      {
        en: 'Strict non-preemptive FCFS execution for all `SCHED_NORMAL` tasks',
        'zh-TW': '對所有一般任務改採不可搶占的 FCFS',
      },
      {
        en: 'A separate interactive queue that always runs recently woken tasks before CPU-bound ones, whatever their weight',
        'zh-TW': '另設一條互動佇列，最近剛醒來的任務一律先於 CPU-bound 任務執行，不論權重',
      },
    ],
    answer: 0,
    explanation: {
      en: 'EEVDF separates **bandwidth** (weight & eligibility `lag ≥ 0`) from **latency** (requested `slice` shaping virtual deadline `vd`), replacing CFS’s ad-hoc wakeup preemption heuristics.',
      'zh-TW':
        'EEVDF 將**算力比例**（權重與 `lag ≥ 0` 的合格性）與**延遲敏感度**（以請求 `slice` 決定虛擬截止時間 `vd`）解耦，取代過去 CFS 零散的喚醒搶占啟發式規則。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In Linux’s normal `SCHED_NORMAL` priority range `100–139`, which numeric priority corresponds to `nice = 0`?',
      'zh-TW':
        '在 Linux 一般任務（`SCHED_NORMAL`）的優先權範圍 `100–139` 中，`nice = 0` 對應哪一個優先權編號？',
    },
    answer: 120,
    tolerance: 0,
    explanation: {
      en: 'Linux maps `nice` values `−20..+19` onto internal priorities `100..139` via `120 + nice`, so `nice = 0` is priority `120` (priorities `0–99` are reserved for real-time tasks).',
      'zh-TW':
        'Linux 透過 `120 + nice` 將 `nice −20..+19` 映射到內部優先權 `100..139`，因此 `nice = 0` 對應 `120`（`0–99` 保留給即時排程任務）。',
    },
  },
];

export default quiz;
