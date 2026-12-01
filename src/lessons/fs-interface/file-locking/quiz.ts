import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Process A holds an exclusive advisory lock on a file. Process B never calls flock() and just writes. What happens?',
      'zh-TW': '行程 A 對檔案持有獨占的建議式鎖。行程 B 從不呼叫 flock()，直接寫入。會發生什麼事？',
    },
    options: [
      { en: 'B blocks until A unlocks', 'zh-TW': 'B 阻塞，直到 A 解鎖' },
      { en: 'B’s write fails with an error', 'zh-TW': 'B 的寫入以錯誤失敗' },
      {
        en: 'B’s write succeeds — the kernel does not check advisory locks',
        'zh-TW': 'B 的寫入成功：核心不檢查建議式鎖',
      },
      {
        en: 'A’s lock is released automatically so that B’s write can go ahead',
        'zh-TW': 'A 的鎖會自動被釋放，好讓 B 的寫入能夠進行',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Advisory locks only work when every process cooperates by asking for the lock first. That is why UNIX tools such as mail spoolers agree on a locking protocol.',
      'zh-TW':
        '建議式鎖只有在每個行程都先要求鎖時才有用。這也是為什麼郵件 spooler（把郵件排隊等候遞送的程式）等 UNIX 工具要事先約定好鎖定協定。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which pair of requests can be granted at the same time on the same file?',
      'zh-TW': '下列哪一組要求可以同時對同一個檔案被授予？',
    },
    options: [
      { en: 'shared + shared', 'zh-TW': '共享 + 共享' },
      { en: 'shared + exclusive', 'zh-TW': '共享 + 獨占' },
      { en: 'exclusive + exclusive', 'zh-TW': '獨占 + 獨占' },
      { en: 'None — only one lock at a time', 'zh-TW': '都不行，一次只能有一個鎖' },
    ],
    answer: 0,
    explanation: {
      en: 'Shared (reader) locks are compatible with each other, like the readers in the readers–writers problem. An exclusive (writer) lock is compatible with nothing.',
      'zh-TW':
        '共享（讀者）鎖彼此相容，就像讀者—寫者問題中的讀者；獨占（寫者）鎖與任何鎖都不相容。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Two processes each hold a shared lock and both try to convert to exclusive without releasing first (as a blocking upgrade). What can go wrong?',
      'zh-TW':
        '兩個行程各持有一把共享鎖，並且都想「不先釋放」就升級成獨占鎖（阻塞式升級）。可能出什麼問題？',
    },
    options: [
      {
        en: 'Nothing: the kernel upgrades the first request and makes the second wait',
        'zh-TW': '沒事：核心會先升級第一個請求，讓第二個等待',
      },
      {
        en: 'Deadlock: each waits for the other’s shared lock to go away',
        'zh-TW': '死結：各自等待對方的共享鎖消失',
      },
      { en: 'The file is deleted', 'zh-TW': '檔案被刪除' },
      { en: 'Both get exclusive locks', 'zh-TW': '兩者都拿到獨占鎖' },
    ],
    answer: 1,
    explanation: {
      en: 'This is a classic lock-upgrade deadlock. To avoid it, take the exclusive lock from the start when a write may follow, or release and retry (which flock() conversion does, at the price of atomicity). For blocking POSIX fcntl() locks, Linux detects the cycle and fails one request with `EDEADLK`. The simulator follows flock(), so it does not show this deadlock.',
      'zh-TW':
        '這是經典的鎖升級死結（deadlock）。若之後可能要寫入，一開始就要獨占鎖；或是先釋放再重試（flock() 的轉換就是這樣做，代價是失去不可分割性）。對阻塞式的 POSIX fcntl() 鎖，Linux 會偵測到這個循環，讓其中一個請求以 `EDEADLK` 失敗。模擬器採用 flock() 的做法，所以不會呈現這個死結。',
    },
  },
];

export default quiz;
