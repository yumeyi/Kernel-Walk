import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A process wants to clean up before dying when it receives SIGTERM. What should it do?',
      'zh-TW': '行程希望在收到 SIGTERM 時，先清理再結束。它該怎麼做？',
    },
    options: [
      {
        en: 'Install a SIGTERM handler (sigaction) that sets a flag and shuts down cleanly',
        'zh-TW': '用 sigaction 安裝 SIGTERM 處理常式，設旗標後再妥善結束',
      },
      {
        en: 'Install a SIGKILL handler, since that is the signal sent at shutdown',
        'zh-TW': '安裝 SIGKILL 處理常式，因為關機時送出的就是這個訊號',
      },
      { en: 'Block SIGTERM forever', 'zh-TW': '永遠阻擋 SIGTERM' },
      { en: 'Nothing: it is impossible', 'zh-TW': '什麼都不能做：不可能' },
    ],
    answer: 0,
    explanation: {
      en: 'SIGTERM can be caught, SIGKILL cannot. That is why `kill` sends SIGTERM first and `kill -9` is the last resort.',
      'zh-TW':
        'SIGTERM 可以被捕捉，SIGKILL 則不行。這就是為什麼 `kill` 預設先送 SIGTERM，而 `kill -9` 是最後手段。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'SIGUSR1 is blocked and is sent three times before it is unblocked. How often does its handler run?',
      'zh-TW': 'SIGUSR1 被阻擋，並在解除阻擋之前被送了三次。它的處理常式會執行幾次？',
    },
    options: [
      { en: 'Once — standard signals are not queued', 'zh-TW': '一次：標準訊號不會排隊' },
      {
        en: 'Three times, because each kill() adds one pending entry',
        'zh-TW': '三次，因為每次 kill() 都會增加一筆待處理項目',
      },
      { en: 'Zero times', 'zh-TW': '零次' },
      { en: 'Twice', 'zh-TW': '兩次' },
    ],
    answer: 0,
    explanation: {
      en: 'The pending set is one bit per signal number. Real-time signals (SIGRTMIN…SIGRTMAX) are queued.',
      'zh-TW': '待處理集合對每個訊號編號只有一個位元。即時訊號（SIGRTMIN…SIGRTMAX）則會排隊。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why should a signal handler do very little (e.g. set a flag)?',
      'zh-TW': '為什麼訊號處理常式應該做得很少（例如只設一個旗標）？',
    },
    options: [
      {
        en: 'It can interrupt the program inside malloc or printf, so most library calls are unsafe there',
        'zh-TW':
          '它可能在 malloc 或 printf 執行到一半時打斷程式，所以處理常式中大多數函式庫呼叫都不安全',
      },
      {
        en: 'Handlers run with all signals blocked, so a long handler delays every other signal forever',
        'zh-TW': '處理常式執行期間所有訊號都會被阻擋，處理常式一旦寫得太長，其他訊號就會被一直延後',
      },
      { en: 'Handlers run in kernel mode', 'zh-TW': '處理常式在核心模式下執行' },
      { en: 'Handlers cannot access variables', 'zh-TW': '處理常式不能存取變數' },
    ],
    answer: 0,
    explanation: {
      en: 'Only “async-signal-safe” functions (like write) may be called. The usual pattern: set a `volatile sig_atomic_t` flag and handle it in the main loop.',
      'zh-TW':
        '只能呼叫「非同步訊號安全」（async-signal-safe）的函式（例如 write）。常見的做法是：設一個 `volatile sig_atomic_t` 旗標，再到主迴圈中處理。',
    },
  },
];

export default quiz;
