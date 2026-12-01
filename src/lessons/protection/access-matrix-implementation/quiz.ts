import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'An OS must quickly list everyone who can write a given file, and revoke a user’s access at once. Which implementation fits best?',
      'zh-TW':
        '作業系統要能快速列出誰能寫入某個檔案，並立即撤銷（revocation）某位使用者的存取權利。哪種實作最合適？',
    },
    options: [
      { en: 'Access-control lists', 'zh-TW': 'ACL' },
      { en: 'Capability lists', 'zh-TW': 'Capability list' },
      { en: 'A global table', 'zh-TW': '全域表' },
      { en: 'Lock and key', 'zh-TW': '鎖與鑰匙機制' },
    ],
    answer: 0,
    explanation: {
      en: 'The ACL (access-control list) lives with the object, so listing and editing it touches one list. With capability lists you would have to find every copy. See the explorer’s questions on who may access an object and on revoking a right.',
      'zh-TW':
        'ACL（access-control list，存取控制串列）跟著物件走，列出與編輯只需處理一份清單。若用 capability list（能力串列），就得找出每一份副本。請看探索器中關於「誰能存取物件」與「撤銷權利」的問題。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why must the operating system protect capabilities from being forged or modified by user code?',
      'zh-TW': '為什麼作業系統必須保護 capability（能力），不讓使用者程式偽造或修改？',
    },
    options: [
      {
        en: 'Holding the capability is the permission, so a forged one would grant access',
        'zh-TW': '持有 capability 本身就是許可，偽造的就等於憑空取得存取權利',
      },
      {
        en: 'Capabilities contain the object’s data, so forging one would leak the file’s contents',
        'zh-TW': 'capability 本身就含有物件的資料內容，偽造一個 capability 就會直接洩漏檔案內容',
      },
      { en: 'Because they hold the user’s password', 'zh-TW': '因為裡面存了使用者密碼' },
      { en: 'They do not need protection', 'zh-TW': '不需要保護' },
    ],
    answer: 0,
    explanation: {
      en: 'UNIX file descriptors are protected this way: user code holds only a small integer, and the table behind it lives in the kernel. Tagged hardware or cryptographic signatures are other options.',
      'zh-TW':
        'UNIX 檔案描述子就是這樣被保護的：使用者程式只拿到一個小整數，背後的表在核心中。標記式硬體或密碼學簽章是其他做法。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'The matrix has 8 non-empty cells. In the explorer, how many entries does the capability-list design examine to answer “What can D2 access?”',
      'zh-TW':
        '矩陣有 8 個非空的格子。在探索器中，capability list 設計回答「D2 能存取什麼？」時要檢查幾筆項目？',
    },
    options: [
      { en: '3', 'zh-TW': '3' },
      { en: '8', 'zh-TW': '8' },
      { en: '2', 'zh-TW': '2' },
      { en: '15', 'zh-TW': '15' },
    ],
    answer: 0,
    explanation: {
      en: 'Only D2’s own list is read: three entries (F1, F2, printer). An ACL design would read all 8.',
      'zh-TW': '只需讀取 D2 自己的清單：三筆（F1、F2、printer）。ACL 設計則要讀全部 8 筆。',
    },
  },
];

export default quiz;
