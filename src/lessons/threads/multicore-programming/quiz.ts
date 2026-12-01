import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    prompt: {
      en: 'A program is 80% parallelizable (20% serial). What is the Amdahl speedup on 4 cores? (one decimal)',
      'zh-TW':
        '某程式有 80% 可以平行化（20% 為序列）。依阿姆達爾定律（Amdahl’s law），在 4 個 CPU 核心上的加速比是多少？（取一位小數）',
    },
    answer: 2.5,
    tolerance: 0.05,
    explanation: {
      en: 'speedup = 1 / (0.2 + 0.8 / 4) = 1 / 0.4 = 2.5.',
      'zh-TW': '加速比 = 1 / (0.2 + 0.8 / 4) = 1 / 0.4 = 2.5。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'For the same program, what is the best speedup any number of cores could give?',
      'zh-TW': '同一個程式，不論用多少 CPU 核心，最好的加速比是多少？',
    },
    options: [
      { en: '5×', 'zh-TW': '5 倍' },
      { en: '1.25×', 'zh-TW': '1.25 倍' },
      { en: 'Unlimited', 'zh-TW': '沒有上限' },
      { en: '80×', 'zh-TW': '80 倍' },
    ],
    answer: 0,
    explanation: {
      en: 'As N → ∞ the parallel part takes no time, leaving only the serial 20%: limit = 1 / 0.2 = 5.',
      'zh-TW': '當 N → ∞，平行（parallel）部分的時間趨近於零，只剩序列的 20%：上限 = 1 / 0.2 = 5。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Concurrency and parallelism differ because…',
      'zh-TW': '並行（concurrency）與平行的差別在於……',
    },
    options: [
      {
        en: 'Concurrency: tasks make progress over time, even on one core. Parallelism: they run at the same instant',
        'zh-TW': '並行：多個工作隨時間交錯推進，單核也行；平行：同一時刻在不同 CPU 核心上執行',
      },
      { en: 'they mean the same thing', 'zh-TW': '兩者意思相同' },
      { en: 'parallelism needs only one core', 'zh-TW': '平行只需要一個 CPU 核心' },
      {
        en: 'Concurrency needs several processors, while parallelism can be faked on one core by time-slicing',
        'zh-TW': '並行需要多個處理器，平行則可以在單一 CPU 核心上用分時方式模擬出來',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A single core can run many threads concurrently by time-slicing; only multiple cores give true parallelism.',
      'zh-TW': '單一 CPU 核心可用分時讓許多執行緒（thread）並行；只有多個 CPU 核心才有真正的平行。',
    },
  },
];

export default quiz;
