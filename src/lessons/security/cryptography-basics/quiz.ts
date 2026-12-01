import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Alice wants only Bob to read a message. Which key does she use to encrypt it?',
      'zh-TW': 'Alice 想讓只有 Bob 能讀到某則訊息。她用哪把金鑰加密（encryption）？',
    },
    options: [
      { en: 'Bob’s public key', 'zh-TW': 'Bob 的公開金鑰' },
      { en: 'Bob’s private key', 'zh-TW': 'Bob 的私密金鑰' },
      { en: 'Alice’s private key', 'zh-TW': 'Alice 的私密金鑰' },
      { en: 'Alice’s public key', 'zh-TW': 'Alice 的公開金鑰' },
    ],
    answer: 0,
    explanation: {
      en: 'Anyone can encrypt with Bob’s public key; only Bob’s private key decrypts. Alice’s private key would be used to *sign*, which proves where the message came from but hides nothing.',
      'zh-TW':
        '任何人都能用 Bob 的公開金鑰（public key）加密；只有 Bob 的私密金鑰（private key）能解密。Alice 的私密金鑰是用來*簽章*的，那能證明訊息來源，卻不會隱藏任何內容。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A software update comes with a digital signature. What does a successful verification show?',
      'zh-TW': '軟體更新附有數位簽章（digital signature）。驗證成功代表什麼？',
    },
    options: [
      {
        en: 'The file is unchanged and was signed by the holder of the private key matching the public key',
        'zh-TW': '檔案沒被改動，且由與該公開金鑰對應的私密金鑰持有者簽署',
      },
      {
        en: 'The file was scanned for malware by the signer and found clean before signing',
        'zh-TW': '簽署者在簽章前已掃描過檔案，確認沒有惡意軟體',
      },
      { en: 'The file is encrypted', 'zh-TW': '檔案已加密' },
      { en: 'The download was fast', 'zh-TW': '下載很快' },
    ],
    answer: 0,
    explanation: {
      en: 'A signature ties the content to a key. Whether you should trust that key’s owner is a separate question, answered by certificates or by shipping the key with the operating system.',
      'zh-TW':
        '簽章把內容與一把金鑰綁在一起。你該不該信任這把金鑰的擁有者，是另一個問題，由憑證（certificate）或隨作業系統一起發行的金鑰來回答。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is a certificate chain checked up to a root certificate?',
      'zh-TW': '為什麼要把憑證鏈一路檢查到根憑證？',
    },
    options: [
      {
        en: 'Each certificate is signed by the one above it, up to a root the client already trusts',
        'zh-TW': '每張憑證都由上一層的憑證簽署，一路到用戶端本來就信任的根',
      },
      {
        en: 'To encrypt the session key with each certificate',
        'zh-TW': '為了用每張憑證加密 session key',
      },
      {
        en: 'The root holds every server’s private key and signs each connection for it',
        'zh-TW': '根憑證保有每台伺服器的私密金鑰，並替每條連線簽章',
      },
      {
        en: 'To check the server certificate has not expired',
        'zh-TW': '為了確認伺服器憑證尚未過期',
      },
    ],
    answer: 0,
    explanation: {
      en: 'A key you have never seen can be trusted if someone you do trust has signed a statement about it — directly or through intermediates.',
      'zh-TW': '如果你信任的人（直接或透過中繼單位）為某把你沒見過的金鑰簽了聲明，你就可以信任它。',
    },
  },
];

export default quiz;
