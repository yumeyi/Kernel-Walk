import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Which pair describes mechanism and policy correctly?',
      'zh-TW': '下列哪一組正確描述機制（mechanism）與政策（policy）？',
    },
    options: [
      {
        en: 'Mechanism: how it is done (timer, switch). Policy: what to decide (quantum, next task).',
        'zh-TW': '機制：怎麼做（計時器、切換）。政策：決定什麼（時間配額、下一個任務）。',
      },
      {
        en: 'Mechanism: the rules an administrator sets. Policy: the kernel code that enforces them.',
        'zh-TW': '機制：管理員訂定的規則。政策：執行這些規則的核心程式碼。',
      },
      {
        en: 'Mechanism: the file system. Policy: the network.',
        'zh-TW': '機制：檔案系統。政策：網路。',
      },
      { en: 'They mean the same thing.', 'zh-TW': '兩者意思相同。' },
    ],
    answer: 0,
    explanation: {
      en: 'Separating them lets you change a policy (say, the time slice) without rewriting the mechanism, and reuse one mechanism for several policies.',
      'zh-TW':
        '把兩者分開，就能改變政策（例如時間配額）而不必重寫機制，也能讓同一個機制支援好幾種政策。',
    },
  },
  {
    kind: 'number',
    prompt: {
      en: 'A context switch costs 5 µs. With a 1 ms time slice, roughly what percentage of CPU time is lost to switching? (Answer to one decimal place.)',
      'zh-TW':
        '一次 context switch（內容切換）花 5 µs。時間配額（time quantum）為 1 ms 時，大約有多少百分比的 CPU 時間浪費在切換上？（請算到小數點後一位。）',
    },
    answer: 0.5,
    tolerance: 0.1,
    unit: '%',
    explanation: {
      en: '5 µs ÷ (1000 µs + 5 µs) ≈ 0.5%. With a 0.1 ms slice it would be about 4.8%.',
      'zh-TW': '5 µs ÷ (1000 µs + 5 µs) ≈ 0.5%。若時間配額是 0.1 ms，則約為 4.8%。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which of these is a service for the system itself rather than for users and programs?',
      'zh-TW': '下列哪一項是為系統本身、而不是為使用者與程式提供的服務？',
    },
    options: [
      { en: 'Resource allocation and accounting', 'zh-TW': '資源配置與計量' },
      { en: 'Error detection and reporting to the user', 'zh-TW': '偵測錯誤並向使用者回報' },
      { en: 'Program execution', 'zh-TW': '程式執行' },
      { en: 'Communication', 'zh-TW': '通訊' },
    ],
    answer: 0,
    explanation: {
      en: 'Allocation, accounting and protection exist so the system as a whole runs efficiently and safely; the others help users and programs directly.',
      'zh-TW':
        '配置、計量與保護的存在，是為了讓整個系統有效率且安全地運作；其他幾項則直接幫助使用者與程式。',
    },
  },
];

export default quiz;
