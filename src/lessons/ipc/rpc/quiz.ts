import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A client calls a remote withdraw(100) and times out. Why can’t it simply retry?',
      'zh-TW': '用戶端呼叫遠端的 withdraw(100) 後逾時。為什麼它不能直接重試？',
    },
    options: [
      {
        en: 'If only the reply was lost, the withdrawal already happened and a retry would repeat it',
        'zh-TW': '若遺失的只是回覆，提款其實已完成，重試會再扣一次',
      },
      {
        en: 'The server rejects a second call with the same arguments as a likely replay attack',
        'zh-TW': '伺服器會把相同參數的第二次呼叫當成重放攻擊而拒絕',
      },
      { en: 'Retries are slower', 'zh-TW': '重試比較慢' },
      { en: 'TCP forbids retries', 'zh-TW': 'TCP 禁止重試' },
    ],
    answer: 0,
    explanation: {
      en: 'That ambiguity is the heart of RPC (remote procedure call) semantics: operations must be idempotent, or the server must detect duplicates (at-most-once with request ids).',
      'zh-TW':
        '這個模糊性正是 RPC（remote procedure call，遠端程序呼叫）語意的核心：操作必須是冪等的，或伺服器必須偵測重複（用請求 id 做 at-most-once）。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which operation is idempotent?',
      'zh-TW': '哪一個操作是冪等的？',
    },
    options: [
      { en: 'set_balance(500)', 'zh-TW': 'set_balance(500)' },
      { en: 'add_to_balance(100)', 'zh-TW': 'add_to_balance(100)' },
      { en: 'append_line("x")', 'zh-TW': 'append_line("x")' },
      { en: 'send_email()', 'zh-TW': 'send_email()' },
    ],
    answer: 0,
    explanation: {
      en: 'Applying it once or many times leaves the same state. “Set to a value” is idempotent; “add” and “append” are not — which is why HTTP defines PUT as idempotent and POST as not, and REST (representational state transfer) APIs rely on this.',
      'zh-TW':
        '套用一次或很多次，狀態都一樣。「設成某個值」是冪等的；「加上」與「附加」則不是，這就是 HTTP 把 PUT 定為冪等、POST 不冪等的原因，REST（representational state transfer，表現層狀態轉換）API 也依賴這一點。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why do RPC systems marshal arguments into a standard format (e.g. big-endian) instead of copying raw memory?',
      'zh-TW':
        '為什麼 RPC 系統要把參數 marshal（編組）成標準格式（例如大端序，big-endian），而不是直接複製原始記憶體？',
    },
    options: [
      {
        en: 'Machines may differ in byte order, word size and layout, so raw bytes would be misread',
        'zh-TW': '兩端的位元組順序、字組大小與排列可能不同，原始位元組會被誤讀',
      },
      { en: 'To make messages longer', 'zh-TW': '為了讓訊息更長' },
      {
        en: 'Stubs cannot read process memory directly, so the kernel must re-encode every argument',
        'zh-TW': 'stub 無法直接讀取行程記憶體，必須由核心重新編碼每個參數',
      },
      { en: 'It is required by TCP', 'zh-TW': 'TCP 要求如此' },
    ],
    answer: 0,
    explanation: {
      en: 'Pointers also cannot be sent as they are — they mean nothing on another machine — so structures are flattened by value.',
      'zh-TW': '指標也不能原樣傳送，因為在另一台機器上它們沒有意義，所以結構要以值攤平。',
    },
  },
];

export default quiz;
