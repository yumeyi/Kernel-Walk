import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Ransomware encrypts a company’s files and demands payment. Which security goal does it attack most directly?',
      'zh-TW': '勒索軟體把公司的檔案加密（encryption）並要求付款。它最直接攻擊哪一項安全目標？',
    },
    options: [
      { en: 'Availability', 'zh-TW': '可用性' },
      { en: 'Confidentiality only', 'zh-TW': '只有機密性' },
      { en: 'Non-repudiation', 'zh-TW': '不可否認性' },
      { en: 'None of them', 'zh-TW': '都不是' },
    ],
    answer: 0,
    explanation: {
      en: 'The owners lose access to their own data. Many ransomware gangs also steal the data first, which adds a confidentiality problem — real attacks usually touch several goals.',
      'zh-TW':
        '擁有者失去對自己資料的存取。許多勒索集團還會先偷走資料，又多了機密性（confidentiality）的問題——真實的攻擊通常牽涉好幾項目標。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A digital signature on a software update mainly protects which goal?',
      'zh-TW': '軟體更新上的數位簽章（digital signature），主要保護哪一項目標？',
    },
    options: [
      {
        en: 'Integrity (and authenticity of the publisher)',
        'zh-TW': '完整性（以及發行者的真實性）',
      },
      { en: 'Availability', 'zh-TW': '可用性' },
      {
        en: 'Confidentiality, since nobody can read the update without the key',
        'zh-TW': '機密性，因為沒有金鑰就讀不到更新內容',
      },
      { en: 'Faster downloads', 'zh-TW': '加快下載' },
    ],
    answer: 0,
    explanation: {
      en: 'A signature shows the file is unchanged and was produced by the holder of a key. It does not hide the content — updates are usually public.',
      'zh-TW':
        '簽章證明檔案沒有被改動，且是由某把金鑰的持有者所產生。它不會隱藏內容——更新通常是公開的。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which action reduces the attack surface of a server?',
      'zh-TW': '哪一個做法能縮小伺服器的攻擊面（attack surface）？',
    },
    options: [
      { en: 'Disabling services nobody uses', 'zh-TW': '停用沒人使用的服務' },
      { en: 'Adding more user accounts', 'zh-TW': '新增更多使用者帳號' },
      { en: 'Opening more ports for convenience', 'zh-TW': '為了方便開更多埠' },
      { en: 'Running everything as root', 'zh-TW': '所有東西都以 root 執行' },
    ],
    answer: 0,
    explanation: {
      en: 'The attack surface is everything an attacker can reach and try to exploit. Code that is not running cannot be exploited.',
      'zh-TW': '攻擊面是攻擊者能碰到並嘗試利用的一切。沒有在執行的程式碼無法被利用。',
    },
  },
];

export default quiz;
