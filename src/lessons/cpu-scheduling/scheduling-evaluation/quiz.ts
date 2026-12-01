import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Using Little’s law (`n = λ × W`), if `6` processes arrive per second on average and each waits `3` seconds in the queue, what is the average queue length `n`?',
      'zh-TW':
        '利用利特爾法則（`n = λ × W`），若平均每秒有 `6` 個行程到達、每個平均等待 `3` 秒，平均佇列長度 `n` 是多少？',
    },
    answer: 18,
    tolerance: 0.01,
    explanation: {
      en: 'n = λ × W = 6 × 3 = 18 processes in the queue on average.',
      'zh-TW': 'n = λ × W = 6 × 3 = 18，即佇列中平均維持 18 個行程。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In deterministic modeling with bursts `[16, 2, 7, 26, 4]` arriving at `t = 0`, what is the average waiting time under non-preemptive SJF (shortest job first)?',
      'zh-TW':
        '以確定性模型評估同時於 `t = 0` 到達的 burst（爆發）序列 `[16, 2, 7, 26, 4]`，在不可搶占（nonpreemptive）的 SJF（shortest job first，最短工作優先）下平均等待時間（waiting time）是多少？',
    },
    answer: 10,
    tolerance: 0.01,
    explanation: {
      en: 'SJF orders them 2, 4, 7, 16, 26 with waits 0, 2, 6, 13, 29 → sum 50 / 5 = 10. First-come, first-served (FCFS) gives 22, and round robin (RR) with q = 4 gives 18.',
      'zh-TW':
        'SJF 依序執行 2, 4, 7, 16, 26，各自等待時間為 0, 2, 6, 13, 29 → 總和 50 / 5 = 10。先到先服務（FCFS）為 22，循環排程（RR）在 q=4 時為 18。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What is the main weakness of **deterministic modeling** when choosing an OS scheduler?',
      'zh-TW': '使用**確定性模型**來挑選作業系統排程演算法時，最大的限制是什麼？',
    },
    options: [
      {
        en: 'Its result holds only for the exact workload analyzed, whose bursts must be known',
        'zh-TW': '結論只適用於所分析的那組工作，而且必須事先知道 burst 長度',
      },
      {
        en: 'It cannot compute average waiting time for Round Robin',
        'zh-TW': '它無法算出循環排程（RR）的平均等待時間',
      },
      {
        en: 'It requires booting a modified kernel on production hardware',
        'zh-TW': '必須將修改過的核心部署到正式機上才算得出來',
      },
      {
        en: 'It ignores context-switch cost, so it always favors the algorithm that switches most often',
        'zh-TW': '它忽略 context switch 成本，因此總是偏好切換最頻繁的演算法',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Deterministic modeling is fast and exact for one predetermined input set, but real workloads change dynamically over time.',
      'zh-TW':
        '確定性模型針對特定範例算得又快又準，但真實負載隨時變動，無法僅靠單一固定樣本就推論全貌。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does **trace-driven simulation** complement analytical queueing models?',
      'zh-TW': '為什麼**追蹤檔模擬（trace-driven simulation）**能彌補解析排隊論模型的不足？',
    },
    options: [
      {
        en: 'It replays recorded real workloads instead of assuming Poisson arrivals and exponential bursts',
        'zh-TW': '它重播實際記錄的工作負載，不必假設 Poisson 到達與指數分布的 burst',
      },
      {
        en: 'Simulations execute instantly in O(1) time without running step by step',
        'zh-TW': '模擬不需逐步運算，可在 O(1) 時間內直接得出結果',
      },
      {
        en: 'Simulations automatically guarantee user programs have zero bugs',
        'zh-TW': '模擬能自動保證使用者程式完全沒有程式錯誤',
      },
      {
        en: 'It produces exact closed-form averages, which queueing formulas can only approximate',
        'zh-TW': '模擬能算出精確的封閉形式平均值，而排隊理論的公式只能做近似估計',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Trace tapes capture authentic arrival patterns, bursts, and cache/I/O dependencies from real workloads, letting engineers test complex policies before touching the kernel.',
      'zh-TW':
        '真實環境錄下的追蹤檔保留了突發到達與實際相依性，工程師可在真正修改核心前對任意排程規則做可重現實驗。',
    },
  },
];

export default quiz;
