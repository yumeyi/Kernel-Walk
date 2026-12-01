import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'What does adding a random salt to each stored password hash defeat most directly?',
      'zh-TW': '替每個儲存的密碼雜湊加上隨機的 salt（鹽），最直接擋下的是什麼？',
    },
    options: [
      {
        en: 'Precomputed tables, and spotting users who share a password',
        'zh-TW': '預先計算的表，以及看出哪些使用者使用相同的密碼',
      },
      {
        en: 'Guessing a weak password, because each guess must now include the salt',
        'zh-TW': '猜測弱密碼，因為每次猜測現在都必須知道 salt',
      },
      { en: 'Phishing', 'zh-TW': '網路釣魚' },
      { en: 'Eavesdropping on the network', 'zh-TW': '竊聽網路' },
    ],
    answer: 0,
    explanation: {
      en: 'A salt is stored in the clear next to the hash. It forces the attacker to work per account (one table per salt), but a weak password can still be guessed — that is the job of a slow hash and good passwords.',
      'zh-TW':
        'salt 是和雜湊一起以明文存放的。它迫使攻擊者逐帳號處理（每個 salt 一張表），但薄弱的密碼仍可被猜中——那是慢速雜湊與好密碼的工作。',
    },
  },
  {
    kind: 'number',
    unit: { en: 's', 'zh-TW': '秒' },
    prompt: {
      en: 'An attacker computes 2,000,000 hashes per second. With the slow scheme of this lesson (the hash applied 1000 times per guess), how many seconds does it take to try every word of a 60,000,000-word dictionary against one stolen hash?',
      'zh-TW':
        '攻擊者每秒能算 2,000,000 次雜湊。改用本課的慢速雜湊（每猜一次要套用 1000 次雜湊）後，拿一個 60,000,000 字的字典去比對一個偷來的雜湊值，全部試完需要幾秒？',
    },
    answer: 30000,
    explanation: {
      en: '60,000,000 × 1000 ÷ 2,000,000 = 30,000 s (over 8 hours), against 30 s with a single fast hash. The legitimate server pays those 1000 hashes only once per login (well under a millisecond in this toy model), while the attacker pays them for every guess. Compare the “hash computations” counter in the two guessing scenarios.',
      'zh-TW':
        '60,000,000 × 1000 ÷ 2,000,000 = 30,000 秒（超過 8 小時），而只用一次快速雜湊時是 30 秒。正當的伺服器每次登入只付一次這 1000 次雜湊（在這個玩具模型中遠不到 1 毫秒），攻擊者卻要為每一次猜測都付出。請比較兩個猜測情境中的「雜湊運算次數」。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why does a second factor help even after the password database leaks?',
      'zh-TW': '為什麼即使密碼資料庫外洩，第二個因素仍然有幫助？',
    },
    options: [
      {
        en: 'Knowing the password is no longer enough: the attacker also needs something the owner has',
        'zh-TW': '光知道密碼已不夠：攻擊者還需要擁有者持有的東西',
      },
      { en: 'It makes passwords unnecessary', 'zh-TW': '它讓密碼變得不必要' },
      {
        en: 'The leaked password hashes become impossible to crack once a second factor is added',
        'zh-TW': '加上第二因素之後，外洩的密碼雜湊就再也無法被破解',
      },
      { en: 'It does not help', 'zh-TW': '它沒有幫助' },
    ],
    answer: 0,
    explanation: {
      en: 'Factors are “something you know”, “something you have” and “something you are”. Combining two different kinds means one stolen secret is not enough. Phishing-resistant keys do even better than one-time codes.',
      'zh-TW':
        '因素分為「你知道的」、「你擁有的」與「你本身的」。結合兩種不同類型，代表偷走一個秘密並不夠。抗釣魚的金鑰又比一次性驗證碼更好。',
    },
  },
];

export default quiz;
