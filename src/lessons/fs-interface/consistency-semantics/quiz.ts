import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Under session semantics, A writes to a shared file and has not closed it yet. B opens the file now. What does B see?',
      'zh-TW':
        '在 session semantics（工作階段語意）下，A 寫入共享檔案但還沒有關閉。B 現在開啟檔案，會看到什麼？',
    },
    options: [
      { en: 'A’s new data', 'zh-TW': 'A 的新資料' },
      {
        en: 'The version from before A’s session — A’s changes are still private',
        'zh-TW': 'A 這個 session 之前的版本：A 的修改仍然是私有的',
      },
      { en: 'An error: the file is locked', 'zh-TW': '錯誤：檔案被鎖住了' },
      {
        en: 'A mixture: the blocks A has already flushed, and old data elsewhere',
        'zh-TW': '混合版本：A 已寫出的區塊是新的，其他地方仍是舊資料',
      },
    ],
    answer: 1,
    explanation: {
      en: 'A’s writes go to a private copy and reach the server only when A closes the file.',
      'zh-TW': 'A 的寫入只進到私有副本，要等 A 關閉檔案後才會送到伺服器。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do distributed file systems such as AFS prefer session semantics over UNIX semantics?',
      'zh-TW':
        '為什麼 AFS 這類分散式檔案系統（file system）偏好 session semantics，而不是 UNIX 語意？',
    },
    options: [
      {
        en: 'Clients can work on a cached local copy and talk to the server only at open and close',
        'zh-TW': '用戶端可以用快取的本機副本工作，只在 open 與 close 時與伺服器溝通',
      },
      {
        en: 'Every write reaches all clients at once through callbacks, so nobody ever sees stale data',
        'zh-TW': '每次寫入都會透過 callback 立刻傳到所有用戶端，所以沒有人會看到過期的資料',
      },
      { en: 'It needs no network', 'zh-TW': '它不需要網路' },
      { en: 'It is required by POSIX', 'zh-TW': 'POSIX 要求如此' },
    ],
    answer: 0,
    explanation: {
      en: 'UNIX semantics would force every write to travel to the shared copy at once (and invalidate other clients’ caches). Session semantics trades immediacy — and accepts last-close-wins — for far fewer messages.',
      'zh-TW':
        'UNIX 語意會要求每次寫入都立刻送到共享副本（並使其他用戶端的快取失效）。session semantics 放棄即時性，並接受「最後關閉者獲勝」，換取少得多的訊息量。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'With immutable shared files, how does a user “modify” a file?',
      'zh-TW': '使用不可變的共享檔案時，使用者怎麼「修改」檔案？',
    },
    options: [
      { en: 'By locking it first', 'zh-TW': '先把它鎖住' },
      {
        en: 'By writing in place, after which the server notifies every current reader of the change',
        'zh-TW': '直接就地寫入，之後由伺服器通知每個讀者檔案已改變',
      },
      {
        en: 'By publishing a new version; readers of the old version keep reading the old one',
        'zh-TW': '發布新版本；讀舊版本的人繼續讀舊版本',
      },
      {
        en: 'By overwriting the current version once every reader has closed it',
        'zh-TW': '等所有讀者都關閉後，再直接覆寫目前的版本',
      },
    ],
    answer: 2,
    explanation: {
      en: 'Nothing is ever changed in place, so readers always see a consistent snapshot. Write-a-temp-file-then-rename is the everyday version of this idea.',
      'zh-TW':
        '完全不會就地修改，所以讀者永遠看到一致的快照。「先寫暫存檔再 rename」就是這個想法在日常中的版本。',
    },
  },
];

export default quiz;
