import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A scheduler is called only when the running process blocks or terminates. What is such a scheduler called?',
      'zh-TW':
        '排程器（scheduler）只有在執行中的行程阻塞（block）或終止時才被呼叫，這種排程器稱為什麼？',
    },
    options: [
      { en: 'Non-preemptive (cooperative)', 'zh-TW': '不可搶占（協同式）' },
      { en: 'Preemptive (time-sliced)', 'zh-TW': '可搶占（分時）' },
      { en: 'Real-time (deadline-driven)', 'zh-TW': '即時（依截止時間）' },
      { en: 'Multilevel', 'zh-TW': '多層' },
    ],
    answer: 0,
    explanation: {
      en: 'Transitions 1 (running → waiting) and 4 (termination) are the only ones where the process itself gives up the CPU. A preemptive scheduler also decides on transitions 2 and 3.',
      'zh-TW':
        '轉換 1（執行 → 等待）與 4（終止）是行程自己放棄 CPU 的唯二情況。可搶占（preemptive）的排程器還會在轉換 2 與 3 做決定。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which kind of process usually has many short CPU bursts?',
      'zh-TW': '哪一種行程通常有很多段很短的 CPU burst（CPU 爆發）？',
    },
    options: [
      { en: 'I/O-bound', 'zh-TW': 'I/O-bound' },
      { en: 'CPU-bound', 'zh-TW': 'CPU-bound' },
    ],
    answer: 0,
    explanation: {
      en: 'An I/O-bound process computes briefly, then blocks on I/O again. A CPU-bound process has few, long bursts.',
      'zh-TW':
        'I/O-bound（I/O 密集）行程算一下就又因 I/O 而阻塞；CPU-bound（CPU 密集）行程則是少數幾段很長的 burst（爆發）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A process arrives at t = 1, waits in the ready queue until t = 4, runs 4–7, waits again 7–9, runs 9–11 and finishes (no I/O). What is its waiting time?',
      'zh-TW':
        '某行程在 t = 1 到達，在就緒佇列（ready queue）等到 t = 4，執行 4–7，再等 7–9，執行 9–11 後結束（沒有 I/O）。它的等待時間（waiting time）是多少？',
    },
    answer: 5,
    unit: 'ms',
    explanation: {
      en: 'Turnaround = 11 − 1 = 10; burst = 3 + 2 = 5; waiting = turnaround − burst = 5 (3 + 2 in the ready queue).',
      'zh-TW':
        '周轉 = 11 − 1 = 10；burst = 3 + 2 = 5；等待 = 周轉 − burst = 5（就緒佇列中 3 + 2）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'For the same process, what is the response time?',
      'zh-TW': '同一個行程的回應時間（response time）是多少？',
    },
    answer: 3,
    unit: 'ms',
    explanation: {
      en: 'It first ran at t = 4 and arrived at t = 1, so response = 4 − 1 = 3.',
      'zh-TW': '它在 t = 4 第一次執行、t = 1 到達，所以回應時間 = 4 − 1 = 3。',
    },
  },
];

export default quiz;
