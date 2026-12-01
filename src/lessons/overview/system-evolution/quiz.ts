import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'mixed', mode: 'multi' },
    prompt: {
      en: 'What is the main benefit of multiprogramming over batch processing?',
      'zh-TW': '和批次處理相比，multiprogramming（多元程式）的主要好處是什麼？',
    },
    options: [
      {
        en: 'The CPU does other work while a job waits for I/O, so utilization rises',
        'zh-TW': '工作等待 I/O 時 CPU 可以做別的事，使用率因此提高',
      },
      { en: 'Every job finishes faster on its own', 'zh-TW': '每個工作自己都完成得更快' },
      { en: 'It needs less memory', 'zh-TW': '需要的記憶體比較少' },
      {
        en: 'Users can type commands interactively and see results while their job runs',
        'zh-TW': '使用者可以互動式輸入命令，並在工作執行時看到結果',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Keeping several jobs in memory lets the OS overlap one job’s I/O with another job’s computation. It needs more memory and a scheduler, not less.',
      'zh-TW':
        '把好幾個工作放在記憶體中，作業系統就能讓一個工作的 I/O 與另一個工作的運算重疊。它需要更多記憶體與排程器（scheduler），而不是更少。',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'interactive', mode: 'timeshare' },
    prompt: {
      en: 'What does time-sharing add on top of multiprogramming?',
      'zh-TW': '分時在 multiprogramming 之上多了什麼？',
    },
    options: [
      {
        en: 'Frequent switching driven by a timer, so every user gets quick responses',
        'zh-TW': '由計時器驅動的頻繁切換，讓每位使用者都得到快速的回應',
      },
      { en: 'Punched cards', 'zh-TW': '打孔卡' },
      { en: 'A second CPU', 'zh-TW': '第二顆 CPU' },
      {
        en: 'Spooling of jobs to disk, so the next job can start as soon as one finishes',
        'zh-TW': '把工作先 spool 到磁碟，一個工作結束後下一個能立刻開始',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A timer interrupt ends each time slice, so a long job cannot keep the CPU from short interactive ones. The cost is context-switch overhead.',
      'zh-TW':
        '計時器（timer）中斷結束每個時間配額（time quantum），所以長工作無法一直占著 CPU 而擋住短的互動工作。代價是 context switch（內容切換）的 overhead（額外負擔）。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A job computes for 2 time units, waits 3 for I/O, then computes 2 more. Run alone (batch), what fraction of its 7 time units is the CPU busy? Answer in percent, rounded.',
      'zh-TW':
        '一個工作先運算 2 個時間單位、等待 I/O 3 個單位，再運算 2 個單位。單獨執行（批次）時，在它的 7 個時間單位中 CPU 有多少比例在忙？請以百分比作答，四捨五入。',
    },
    answer: 57,
    tolerance: 1,
    explanation: {
      en: '4 busy of 7 units = 57%. Multiprogramming fills the 3 idle units with other jobs’ work.',
      'zh-TW':
        '7 個單位中有 4 個忙 = 57%。multiprogramming 會用其他工作的運算填滿那 3 個閒置單位。',
    },
  },
];

export default quiz;
