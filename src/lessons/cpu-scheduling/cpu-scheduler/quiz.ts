import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'number',
    tryIt: { preset: 'sjf' },
    prompt: {
      en: 'Processes (arrival, burst): P1 (0, 9), P2 (1, 4), P3 (3, 1), P4 (5, 3). What is the average waiting time under non-preemptive SJF (shortest job first)? (two decimals)',
      'zh-TW':
        '行程（到達, burst（爆發）時間）：P1 (0, 9)、P2 (1, 4)、P3 (3, 1)、P4 (5, 3)。在不可搶占（nonpreemptive）的 SJF（shortest job first，最短工作優先）下，平均等待時間（waiting time）是多少？（取兩位小數）',
    },
    answer: 5.75,
    tolerance: 0.01,
    explanation: {
      en: 'P1 runs to completion (0–9); then the shortest waiting job goes first: P3 (9–10), P4 (10–13), P2 (13–17). Waiting = turnaround − burst: 0, 12, 6, 5 → 23 / 4 = 5.75. Load the "SJF" example to step through it.',
      'zh-TW':
        'P1 先執行完（0–9），之後每次挑等待中最短的工作：P3 (9–10)、P4 (10–13)、P2 (13–17)。等待 = 周轉 − burst 時間：0、12、6、5 → 23 / 4 = 5.75。可載入「SJF」範例逐步觀察。',
    },
  },
  {
    kind: 'number',
    tryIt: { preset: 'rr' },
    prompt: {
      en: 'P1 = 24, P2 = 3, P3 = 3, all arriving at time 0. Round robin with quantum 4: what is the average waiting time? (two decimals)',
      'zh-TW':
        'P1 = 24、P2 = 3、P3 = 3，皆在時間 0 到達。RR（round robin，循環排程）時間配額（time quantum） 4：平均等待時間是多少？（取兩位小數）',
    },
    answer: 5.67,
    tolerance: 0.01,
    explanation: {
      en: 'Schedule: P1 0–4, P2 4–7, P3 7–10, P1 10–30. Waiting: P1 = 6, P2 = 4, P3 = 7 → 17 / 3 ≈ 5.67.',
      'zh-TW':
        '排程：P1 0–4、P2 4–7、P3 7–10、P1 10–30。等待：P1 = 6、P2 = 4、P3 = 7 → 17 / 3 ≈ 5.67。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'All processes are ready at time 0 and their burst lengths are known. Which scheduling rule makes the average waiting time as small as possible?',
      'zh-TW':
        '所有行程在時間 0 都已就緒，且 CPU burst（CPU 爆發）長度已知。哪一種排程規則能讓平均等待時間盡可能小？',
    },
    options: [
      { en: 'FCFS', 'zh-TW': 'FCFS' },
      { en: 'SJF', 'zh-TW': 'SJF' },
      { en: 'Round robin', 'zh-TW': 'RR' },
      { en: 'Priority', 'zh-TW': '優先權' },
    ],
    answer: 1,
    explanation: {
      en: 'Moving a short job ahead of a long one lowers the short job’s wait more than it raises the long one’s, so shortest-first is optimal. The catch: the next burst length is not known in advance and must be predicted.',
      'zh-TW':
        '把短工作移到長工作前面，短工作減少的等待比長工作增加的多，所以最短優先是最佳的。問題在於下一次 CPU burst 的長度事先無法得知，只能預測。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'What happens to round robin as the time quantum becomes very large?',
      'zh-TW': '當 RR 的時間配額變得非常大時，會發生什麼事？',
    },
    options: [
      { en: 'It behaves like SJF', 'zh-TW': '行為像 SJF' },
      { en: 'It behaves like FCFS', 'zh-TW': '行為像 FCFS' },
      { en: 'Context-switch overhead grows', 'zh-TW': 'Context switch 的 overhead 增加' },
      { en: 'Starvation becomes possible', 'zh-TW': '可能發生飢餓' },
    ],
    answer: 1,
    explanation: {
      en: 'If no process ever uses up its quantum, nobody is preempted and processes simply run in arrival order — FCFS (first-come, first-served). A very small quantum has the opposite problem: most of the time goes to context switches.',
      'zh-TW':
        '如果沒有行程會用完配額，就不會有搶占，行程依到達順序執行，也就是 FCFS（first-come, first-served，先到先服務）。配額太小則相反：大部分時間都花在 context switch（內容切換）上。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'starvation' },
    prompt: {
      en: 'A low-priority process never runs because higher-priority work keeps arriving. Which technique fixes this?',
      'zh-TW': '低優先權的行程因為不斷有高優先權工作到達而一直無法執行。哪一種技巧可以解決？',
    },
    options: [
      { en: 'Aging', 'zh-TW': '老化' },
      { en: 'A larger time quantum', 'zh-TW': '更大的時間配額' },
      { en: 'Non-preemptive scheduling', 'zh-TW': '改成不可搶占' },
      { en: 'Processor affinity', 'zh-TW': '處理器親和性' },
    ],
    answer: 0,
    explanation: {
      en: 'Aging gradually raises the priority of processes that wait a long time, so every process eventually reaches the top. In the "Starvation" example P2 waits 21 time units with aging 0 and 9 with aging 2.',
      'zh-TW':
        '老化（aging）會逐步提高等待已久的行程的優先權，讓每個行程最終都能輪到。在「飢餓現象」範例中，老化為 0 時 P2 等待 21 個時間單位，設為 2 時只等 9。',
    },
  },
];

export default quiz;
