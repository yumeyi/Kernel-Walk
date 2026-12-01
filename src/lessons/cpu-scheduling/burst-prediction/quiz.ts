import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'Using `τₙ₊₁ = αtₙ + (1 − α)τₙ` with `α = 0.5`, `τ₀ = 12`, and observed bursts `4, 6, 3, 5, 15, 16, 15`, what is the final forecast `τ₇`?',
      'zh-TW':
        '使用 `τₙ₊₁ = αtₙ + (1 − α)τₙ`，設 `α = 0.5`、`τ₀ = 12`，觀察到的 burst（爆發）序列為 `4, 6, 3, 5, 15, 16, 15`，最後預測值 `τ₇` 是多少？',
    },
    answer: 14,
    tolerance: 0.05,
    explanation: {
      en: 'τ advances step by step: 12 → 8 → 7 → 5 → 5 → 10 → 13 → 14.',
      'zh-TW': 'τ 依序更新：12 → 8 → 7 → 5 → 5 → 10 → 13 → 14。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What happens if an operating system sets `α = 0` in exponential averaging?',
      'zh-TW': '若作業系統在指數平均法（exponential averaging）中將 `α` 設為 `0`，會發生什麼事？',
    },
    options: [
      {
        en: 'Recent burst measurements are ignored and every prediction remains `τ₀`',
        'zh-TW': '完全忽略近期 burst 量測值，所有預測永遠維持 `τ₀`',
      },
      {
        en: 'Only the single most recent burst `tₙ` determines `τₙ₊₁`',
        'zh-TW': '只有最近一次 burst `tₙ` 會決定 `τₙ₊₁`',
      },
      {
        en: 'All past bursts are weighted equally in a simple arithmetic mean',
        'zh-TW': '所有過去 burst 以完全相等的權重做算術平均',
      },
      {
        en: 'Predictions start at `τ₀` but slowly drift toward the long-run average burst',
        'zh-TW': '預測從 `τ₀` 開始，但會慢慢漂向長期的平均 burst 長度',
      },
    ],
    answer: 0,
    explanation: {
      en: 'With `α = 0`, `τₙ₊₁ = 0·tₙ + 1·τₙ = τ₀`, so the scheduler never adapts to observed CPU behavior.',
      'zh-TW':
        '當 `α = 0` 時，`τₙ₊₁ = 0·tₙ + 1·τₙ = τ₀`，排程器（scheduler）完全不會隨實際執行狀況調整。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does SJF (shortest job first) rely on predicted bursts instead of exact future CPU burst lengths?',
      'zh-TW':
        '為什麼 SJF（shortest job first，最短工作優先）必須預測 CPU burst（CPU 爆發）長度，而無法直接得知未來確切的 burst 時間？',
    },
    options: [
      {
        en: 'The kernel cannot see ahead to when a running process will next block on I/O or exit',
        'zh-TW': '核心無法預知執行中的行程下一次何時會因 I/O 阻塞或結束',
      },
      {
        en: 'Exact burst lengths require floating-point hardware unavailable in kernel mode',
        'zh-TW': '精確 burst 長度需要核心模式不支援的浮點運算硬體',
      },
      {
        en: 'Round Robin makes exact bursts invalid on multi-core CPUs',
        'zh-TW': '循環排程（RR）會讓精確 burst 長度在多核心上失效',
      },
      {
        en: 'Measuring each burst exactly would need a timer interrupt after every instruction, which is too costly',
        'zh-TW': '精確量測每次 burst 需要每個指令後都觸發計時器中斷，成本太高',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A process decides dynamically (based on input data and branches) when it next issues I/O or finishes, so the OS predicts the next burst from past bursts.',
      'zh-TW':
        '行程何時會發出下一次 I/O 或結束取決於輸入資料與程式分支，核心只能根據歷史 burst 加以預測。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'When `α = 0.5`, what weight (as a percentage, 0–100) does the second-most-recent burst `tₙ₋₁` carry in `τₙ₊₁`?',
      'zh-TW':
        '當 `α = 0.5` 時，倒數第二次 burst `tₙ₋₁` 在 `τₙ₊₁` 中占的權重是多少百分比（0–100）？',
    },
    answer: 25,
    tolerance: 0.1,
    unit: '%',
    explanation: {
      en: 'Expanding `τₙ₊₁ = αtₙ + (1−α)αtₙ₋₁ + …` gives `tₙ₋₁` weight `α(1−α) = 0.5 × 0.5 = 0.25`, or 25%.',
      'zh-TW':
        '展開 `τₙ₊₁ = αtₙ + (1−α)αtₙ₋₁ + …`，`tₙ₋₁` 的係數為 `α(1−α) = 0.5 × 0.5 = 0.25`，即 25%。',
    },
  },
];

export default quiz;
