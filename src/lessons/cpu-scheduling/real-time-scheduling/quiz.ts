import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'What is the total CPU utilization `U` (in percent, 0–100) for periodic tasks `T1 = (period 3, exec 1)`, `T2 = (period 4, exec 1)`, `T3 = (period 12, exec 4)`? (one decimal)',
      'zh-TW':
        '週期性任務 T1（週期 3、執行 1）、T2（週期 4、執行 1）、T3（週期 12、執行 4）的總 CPU 使用率（CPU utilization）`U` 是多少百分比（0–100，取一位小數）？',
    },
    answer: 91.7,
    tolerance: 0.1,
    unit: '%',
    explanation: {
      en: 'U = 1/3 + 1/4 + 4/12 = 4/12 + 3/12 + 4/12 = 11/12 ≈ 0.917 = 91.7%.',
      'zh-TW': 'U = 1/3 + 1/4 + 4/12 = 4/12 + 3/12 + 4/12 = 11/12 ≈ 0.917，即 91.7%。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'rm-exceeds-bound', mode: 'rm' },
    prompt: {
      en: 'For the 3-task set above (`U ≈ 0.917`, Liu–Layland bound ≈ `0.780`), what does `U > 0.780` tell us about rate-monotonic (RM) scheduling?',
      'zh-TW':
        '對上述 3 個任務（`U ≈ 0.917`、Liu–Layland 上限 ≈ `0.780`），`U > 0.780` 在速率單調排程（RM）下代表什麼意義？',
    },
    options: [
      {
        en: 'The sufficient test is inconclusive; the set may still meet every deadline',
        'zh-TW': '充分條件檢驗無法下結論；這組任務仍可能趕上所有截止時間',
      },
      {
        en: 'It proves that RM will inevitably miss a deadline',
        'zh-TW': '必然證明 RM 一定會錯過截止時間',
      },
      {
        en: 'Even EDF cannot schedule any task set above `0.780`',
        'zh-TW': '就連 EDF 也無法排程任何超過 `0.780` 的任務集',
      },
      {
        en: 'RM will miss a deadline unless the tasks are reordered by execution time',
        'zh-TW': '除非依執行時間重新排列任務，否則 RM 一定會錯過截止時間',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The Liu–Layland bound `n(2^(1/n) − 1)` is sufficient, not necessary. Between the bound and `1.0` you must simulate or use exact response-time analysis. For this set RM meets every deadline: T3’s worst-case response time is 11 ≤ 12.',
      'zh-TW':
        'Liu–Layland 上限 `n(2^(1/n) − 1)` 只是**充分條件**而非必要條件。`U` 介於上限與 `1.0` 之間時，必須模擬或做精確的回應時間（response time）分析。這組任務在 RM 下都趕得上：T3 最差的回應時間是 11 ≤ 12。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'edf-saves', mode: 'edf' },
    prompt: {
      en: 'Why can Earliest-Deadline-First (EDF) schedule task sets up to `U = 1.0`, whereas Rate-Monotonic cannot always reach 1.0?',
      'zh-TW':
        '為什麼最早截止時間優先（earliest deadline first, EDF）可達 `U = 1.0` 的理論極限，而 RM 卻不行？',
    },
    options: [
      {
        en: 'EDF picks by each job’s actual next deadline instead of a fixed priority per task',
        'zh-TW': 'EDF 依每個工作實際的下一個截止時間挑選，而非每個任務固定的優先權',
      },
      {
        en: 'EDF runs without preemption so it avoids context switches completely',
        'zh-TW': 'EDF 採不可搶占執行，完全不發生 context switch',
      },
      {
        en: 'EDF always gives the longest period the highest priority',
        'zh-TW': 'EDF 永遠把最長週期排在最高優先權',
      },
      {
        en: 'EDF lets a job that misses its deadline keep running, so it is never counted as a miss',
        'zh-TW': 'EDF 讓錯過截止時間的工作繼續執行，所以不會被算成錯過',
      },
    ],
    answer: 0,
    explanation: {
      en: 'With fixed priorities a short-period task always preempts, even when a longer-period job’s deadline is nearer, and for some sets with `U < 1` that makes the longer job miss. EDF always runs the job whose deadline comes first, which is optimal on one CPU: every set with `U ≤ 1.0` is schedulable.',
      'zh-TW':
        '固定優先權下，週期短的任務永遠會搶占，即使週期較長的工作截止時間更近；某些 `U < 1` 的任務組因此會錯過截止時間。EDF 永遠執行截止時間最近的工作，在單一 CPU 上是最佳的：只要 `U ≤ 1.0` 就一定能排程。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'In POSIX real-time scheduling, how do `SCHED_FIFO` and `SCHED_RR` differ at the same real-time priority?',
      'zh-TW': '在 POSIX 即時排程中，相同優先權的 `SCHED_FIFO` 與 `SCHED_RR` 執行緒有何差別？',
    },
    options: [
      {
        en: 'Both run until they block or a higher priority arrives; `SCHED_RR` also rotates equal priorities by quantum',
        'zh-TW': '兩者都執行到阻塞或更高優先權到來；`SCHED_RR` 另外以時間配額輪流執行同優先權者',
      },
      {
        en: '`SCHED_FIFO` has lower priority than ordinary time-sharing threads',
        'zh-TW': '`SCHED_FIFO` 的優先權低於一般分時執行緒',
      },
      {
        en: '`SCHED_RR` automatically computes Rate-Monotonic deadlines from task periods',
        'zh-TW': '`SCHED_RR` 會自動依週期計算速率單調截止時間',
      },
      {
        en: '`SCHED_RR` lowers a thread’s priority each time it uses up its quantum, like a feedback queue',
        'zh-TW': '`SCHED_RR` 每用完一個時間配額就降低執行緒的優先權，類似多層回饋佇列',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Both strictly preempt lower priorities immediately; `SCHED_RR` adds round-robin rotation among threads sharing the same priority level.',
      'zh-TW':
        '兩者皆會在更高優先權就緒時立刻搶占，差別僅在於同等級的多條執行緒是否依時間配額（time quantum）輪流執行。',
    },
  },
];

export default quiz;
