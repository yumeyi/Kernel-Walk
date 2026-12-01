import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Why does `while (lock == 1) ; lock = 1;` not give mutual exclusion?',
      'zh-TW': '為什麼 `while (lock == 1) ; lock = 1;` 無法達成互斥（mutual exclusion）？',
    },
    options: [
      {
        en: 'Test and set are separate steps: both threads can see 0 before either writes 1',
        'zh-TW': '測試與設定是分開的兩步：兩個執行緒可能都先讀到 0，才有人寫入 1',
      },
      { en: 'The loop never terminates', 'zh-TW': '迴圈永遠不會結束' },
      {
        en: 'The compiler may cache lock in a register, but the two steps themselves are atomic',
        'zh-TW': '編譯器可能把 lock 放在暫存器裡，但這兩步本身是不可分割的',
      },
    ],
    answer: 0,
    explanation: {
      en: 'This is the same read-modify-write problem as in the race-condition lesson. test_and_set, swap and compare_and_swap fuse the test and the write into one indivisible step. The preset “Test, then set” shows the schedule.',
      'zh-TW':
        '這和「競爭條件」那一課的讀取—修改—寫入問題相同。test_and_set、swap 與 compare_and_swap 把檢查與寫入合成一個不可分割（atomic）的步驟。「先檢查再設定」範例展示了那個排程。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'lock is 1. What does compare_and_swap(&lock, 0, 1) return, and what is lock afterwards? Enter the return value.',
      'zh-TW':
        'lock 目前是 1。compare_and_swap(&lock, 0, 1) 會回傳什麼，執行後 lock 是多少？請輸入回傳值。',
    },
    answer: 1,
    explanation: {
      en: 'CAS (compare-and-swap) returns the old value (1). Because it differs from the expected 0, nothing is written and lock stays 1: the caller learns that someone else holds the lock and spins.',
      'zh-TW':
        'CAS（compare-and-swap，比較並交換）回傳舊值（1）。因為它不等於預期的 0，所以什麼也不寫，lock 維持 1：呼叫者因此知道別人持有鎖，繼續自旋。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these locks serves waiting threads strictly in arrival order?',
      'zh-TW': '下列哪一種鎖會嚴格依到達順序服務等待中的執行緒？',
    },
    options: [
      { en: 'The ticket lock (fetch-and-add)', 'zh-TW': '票號鎖（fetch-and-add）' },
      {
        en: 'The test-and-set lock, because the hardware queues the spinning threads',
        'zh-TW': 'test-and-set 鎖，因為硬體會把自旋的執行緒排成佇列',
      },
      { en: 'The compare-and-swap lock', 'zh-TW': 'compare-and-swap 鎖' },
    ],
    answer: 0,
    explanation: {
      en: 'Tickets are handed out in order and `serving` advances one at a time. With test-and-set or CAS whoever executes the instruction at the right moment wins, so a thread can lose again and again (see the “no fairness” preset and the Verifier).',
      'zh-TW':
        '票號依序發放，`serving` 一次前進一號。使用 test-and-set 或 CAS 時，誰在對的時機執行指令誰就贏，所以某個執行緒可能一再落敗（見「不保證公平」範例與驗證器）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why should a spin lock only protect very short critical sections?',
      'zh-TW': '為什麼自旋鎖（spinlock）只應該保護非常短的臨界區（critical section）？',
    },
    options: [
      {
        en: 'Waiters burn CPU doing nothing, and on one CPU the holder cannot even run meanwhile',
        'zh-TW': '等待者白白消耗 CPU；在單一 CPU 上，持有者這段時間甚至無法執行',
      },
      {
        en: 'A spin lock held too long overflows its counter and lets a second thread in',
        'zh-TW': '自旋鎖持有太久的話，內部計數器會溢位，讓第二個執行緒也能進入',
      },
      { en: 'Atomic instructions are very slow', 'zh-TW': '原子指令非常慢' },
    ],
    answer: 0,
    explanation: {
      en: 'For longer waits a blocking lock (mutex, semaphore) lets the CPU run something else. Spin locks pay off only when the expected wait is shorter than sleeping and waking up again, which costs two context switches (see the Mutex and Spinlock lesson).',
      'zh-TW':
        '等待較久時，阻塞式的鎖（互斥鎖、號誌）可以讓 CPU 去做別的事。只有預期等待時間（waiting time）短於睡眠再被喚醒的代價——兩次 context switch（內容切換）——時，自旋鎖才划算（見「互斥鎖與自旋鎖」一課）。',
    },
  },
];

export default quiz;
