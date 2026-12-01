import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A site changes its rule from “only the owner may read this file” to “the whole team may read it”. Which part should need to change?',
      'zh-TW':
        '某機構把規則從「只有擁有者能讀這個檔案」改成「整個團隊都能讀」。哪一部分應該需要改變？',
    },
    options: [
      { en: 'The policy (the permissions)', 'zh-TW': '政策（權限設定）' },
      { en: 'The kernel’s enforcement mechanism', 'zh-TW': '核心的強制執行機制' },
      { en: 'The CPU’s mode bit', 'zh-TW': 'CPU 的模式位元' },
      { en: 'The file system’s on-disk format', 'zh-TW': '檔案系統的磁碟格式' },
    ],
    answer: 0,
    explanation: {
      en: 'That is the point of separating mechanism and policy: the permission check stays the same, only the data it consults changes.',
      'zh-TW':
        '這正是分離機制（mechanism）與政策（policy）的用意：權限檢查本身不變，只有它所查詢的資料改變。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A backup program only needs to read files, but runs with permission to read and write everything. Which principle does this violate?',
      'zh-TW': '備份程式只需要讀取檔案，卻以能讀寫所有檔案的權限執行。這違反哪項原則？',
    },
    options: [
      { en: 'Least privilege', 'zh-TW': '最小權限' },
      { en: 'Separation of duties', 'zh-TW': '職責分離' },
      { en: 'Mechanism vs policy', 'zh-TW': '機制與政策' },
      { en: 'Compartmentalization', 'zh-TW': '隔間化' },
    ],
    answer: 0,
    explanation: {
      en: 'The write right is not needed for the task, so a bug or compromise could now corrupt the very data being backed up. Granting read only is the least-privilege version.',
      'zh-TW':
        '工作用不到寫入權利，所以程式出錯或被入侵時就可能毀損正要備份的資料。只給讀取才符合最小權限。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Which is the best example of compartmentalization?',
      'zh-TW': '下列何者最符合隔間化？',
    },
    options: [
      {
        en: 'A browser renderer in its own sandboxed process with a narrow interface',
        'zh-TW': '瀏覽器的渲染器放在獨立的沙箱行程，只透過狹窄介面溝通',
      },
      {
        en: 'Running every service as root for simplicity',
        'zh-TW': '為求簡單，所有服務都以 root 執行',
      },
      { en: 'Giving each user a password', 'zh-TW': '每位使用者都有密碼' },
      {
        en: 'Storing all logs in one file so that one tool can audit everything at once',
        'zh-TW': '把所有日誌存在同一個檔案，讓一個工具就能一次稽核全部',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The compartment limits what a compromised renderer can reach, and the narrow interface limits how it can reach out.',
      'zh-TW': '隔間限制被入侵的渲染器能碰到什麼，狹窄的介面則限制它如何向外伸手。',
    },
  },
];

export default quiz;
