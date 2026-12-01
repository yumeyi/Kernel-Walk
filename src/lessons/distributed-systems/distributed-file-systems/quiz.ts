import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does it mean that an NFS server is stateless?',
      'zh-TW': 'NFS 伺服器是無狀態的，是什麼意思？',
    },
    options: [
      {
        en: 'It keeps no per-client state, so every request is self-contained and a restart loses nothing',
        'zh-TW': '它不保存任何用戶端狀態，每個請求都自給自足，重新啟動不會遺失什麼',
      },
      { en: 'It stores no files', 'zh-TW': '它不儲存檔案' },
      { en: 'It has no cache', 'zh-TW': '它沒有快取' },
      {
        en: 'It forgets file contents after each reply, so every read must fetch the data from the client',
        'zh-TW': '它在每次回覆後就忘掉檔案內容，所以每次讀取都要從用戶端取回資料',
      },
    ],
    answer: 0,
    explanation: {
      en: 'Statelessness makes crash recovery trivial. The price is that the server cannot tell clients when a file changes, so clients must poll with timeouts and may read stale data — what you see in the NFS scenario.',
      'zh-TW':
        '無狀態讓當機復原變得很簡單。代價是伺服器無法在檔案改變時通知用戶端，所以用戶端必須用逾時來輪詢（polling），也可能讀到過時的資料——這就是 NFS 情境中看到的。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'In the “Many reads, no writers” scenario, how many messages does the AFS-style client send to the server in total?',
      'zh-TW': '在「很多次讀取、沒有人寫入」情境中，AFS 風格的用戶端總共送給伺服器幾個訊息？',
    },
    answer: 1,
    explanation: {
      en: 'One fetch of the whole file; the callback promise lets later opens and all reads stay local. The NFS-style client needs 4: a check and a fetch at the first open, a check when its trust period expires, and a check at the second open.',
      'zh-TW':
        '只有一次整檔的取得；callback（回呼）承諾讓之後的開啟與所有讀取都留在本機。NFS 風格的用戶端要 4 個：第一次開啟時確認並取得檔案、信任期滿時再確認一次、第二次開啟時又確認一次。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can an AFS client read an old version even after another client has closed a new one?',
      'zh-TW': '為什麼 AFS 用戶端在另一個用戶端關閉新版本之後，還是可能讀到舊版本？',
    },
    options: [
      {
        en: 'An open file keeps the version it was opened with until it is reopened',
        'zh-TW': '已開啟的檔案會保留開啟時的版本，直到重新開啟為止',
      },
      { en: 'The server lost the update', 'zh-TW': '伺服器遺失了更新' },
      {
        en: 'The callback break arrived, but AFS applies it only after the client’s cache times out',
        'zh-TW': 'Callback 撤銷已經送達，但 AFS 要等用戶端快取逾時後才會處理它',
      },
      { en: 'AFS never updates files', 'zh-TW': 'AFS 從不更新檔案' },
    ],
    answer: 0,
    explanation: {
      en: 'The callback break only invalidates the cached copy for the *next* open. This gives each session a consistent snapshot, at the cost of not seeing concurrent updates.',
      'zh-TW':
        'callback 撤銷只會讓快取的副本在*下次*開啟時失效。這讓每個 session（工作階段）有一份一致的快照，代價是看不到並行（concurrency）的更新。',
    },
  },
];

export default quiz;
