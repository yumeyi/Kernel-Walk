import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    tryIt: { preset: 'lifecycle' },
    prompt: {
      en: 'A process finishes waiting for its disk read. What state does it enter?',
      'zh-TW': '一個行程等完了它的磁碟讀取。它會進入什麼狀態？',
    },
    options: [
      {
        en: 'Ready — it must be dispatched again to run',
        'zh-TW': 'Ready（就緒）：它必須再被派送才能執行',
      },
      { en: 'Running — it immediately gets the CPU', 'zh-TW': 'Running（執行）：它立刻取得 CPU' },
      { en: 'Terminated', 'zh-TW': 'Terminated（終止）' },
      { en: 'New', 'zh-TW': 'New（新建）' },
    ],
    answer: 0,
    explanation: {
      en: 'Another process may be running; the I/O-completion interrupt only makes this one runnable again. The scheduler chooses when it actually runs.',
      'zh-TW':
        '可能有另一個行程正在執行；I/O 完成的中斷只是讓這個行程重新變成可執行，何時真正執行由排程器（scheduler）決定。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which transition can a running process cause by itself (without any outside event)?',
      'zh-TW': '執行中的行程可以自己引發（不需要任何外部事件）哪一種轉換？',
    },
    options: [
      {
        en: 'Running → waiting (an I/O request) or running → terminated (exit)',
        'zh-TW': 'Running → waiting（I/O）或 running → terminated（exit）',
      },
      {
        en: 'Waiting → running, when it decides its I/O has taken too long',
        'zh-TW': 'Waiting → running：當它自己覺得 I/O 已經等得太久、想要繼續執行的時候',
      },
      { en: 'Ready → running', 'zh-TW': 'Ready → running' },
      { en: 'Waiting → ready', 'zh-TW': 'Waiting → ready' },
    ],
    answer: 0,
    explanation: {
      en: 'Running → ready is caused by a timer interrupt (the OS), ready → running by the dispatcher and waiting → ready by an I/O interrupt. (A process can also yield voluntarily with a system call such as sched_yield.)',
      'zh-TW':
        'Running → ready 是由計時器（timer）中斷（作業系統）引起，ready → running 由派送器（dispatcher）完成，waiting → ready 由 I/O 中斷引起。（行程也可以用 sched_yield 之類的系統呼叫自願讓出。）',
    },
  },
  {
    kind: 'choice',
    tryIt: { preset: 'suspend' },
    prompt: {
      en: 'Why add “suspended” states to the five-state model?',
      'zh-TW': '為什麼要在五狀態模型之外加上「暫停」狀態？',
    },
    options: [
      {
        en: 'To model processes swapped out to disk when memory is short, so memory can be given to others',
        'zh-TW': '為了表示記憶體不足時被換出到磁碟的行程，使記憶體能讓給別人',
      },
      { en: 'To model processes that crashed', 'zh-TW': '為了表示當掉的行程' },
      {
        en: 'To model processes that have finished but still hold memory until the disk is synced',
        'zh-TW': '用來表示已經終止、但在磁碟同步前仍占用記憶體的行程',
      },
      { en: 'Because the CPU needs them', 'zh-TW': '因為 CPU 需要它們' },
    ],
    answer: 0,
    explanation: {
      en: 'A suspended process still exists, but its memory is on disk (see Swapping). Whether it was ready or blocked decides what happens when it comes back.',
      'zh-TW':
        '被暫停的行程仍然存在，但它的記憶體在磁碟上（見「交換」）。它原本是就緒還是阻塞（blocked），決定了它回來時會怎樣。',
    },
  },
];

export default quiz;
