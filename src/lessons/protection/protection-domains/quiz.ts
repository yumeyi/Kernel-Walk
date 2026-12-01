import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'Code running in ring 3 jumps straight to an address in ring 0 without using a gate. What happens?',
      'zh-TW': '在 ring 3 執行的程式碼不經過 gate（閘），直接跳到 ring 0 的位址。會發生什麼事？',
    },
    options: [
      { en: 'The CPU raises a protection fault', 'zh-TW': 'CPU 引發保護錯誤' },
      { en: 'The ring changes to 0', 'zh-TW': 'Ring 變成 ring 0' },
      { en: 'The jump succeeds but is logged', 'zh-TW': '跳躍成功但被記錄下來' },
      { en: 'The program is moved to ring 2', 'zh-TW': '程式被移到 ring 2' },
    ],
    answer: 0,
    explanation: {
      en: 'Privilege can only be raised through a gate that the kernel installed; the gate fixes the entry point, so callers cannot run arbitrary kernel code.',
      'zh-TW':
        '特權只能經由核心設定的 gate 提升；gate 固定了進入點，所以呼叫者無法執行任意的核心程式碼。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Alice runs `passwd` (setuid root). Inside it, which statement is true?',
      'zh-TW': 'alice 執行 `passwd`（setuid root）。在它執行期間，哪個敘述正確？',
    },
    options: [
      {
        en: 'The effective uid is 0, the real uid is still 1000, and the code still runs in ring 3',
        'zh-TW': '有效 uid 是 0、真實 uid 仍是 1000，而程式碼仍在 ring 3 執行',
      },
      { en: 'The program runs in ring 0', 'zh-TW': '程式在 ring 0 執行' },
      { en: 'Both uids become 0', 'zh-TW': '兩個 uid 都變成 0' },
      {
        en: 'It can call kernel functions directly, because effective uid 0 means ring 0',
        'zh-TW': '它可以直接呼叫核心函式，因為有效 uid 為 0 就代表 ring 0',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The setuid bit only changes the effective uid (the domain in the UNIX model). Hardware privilege is a separate thing: root still reaches the kernel only through system calls. See the setuid scenario.',
      'zh-TW':
        'setuid 位元只改變有效 uid（UNIX 模型中的 domain（域））。硬體特權是另一回事：root 仍然只能透過系統呼叫（system call）進入核心。請看 setuid 情境。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why is a setuid-root program a security risk if it has a bug?',
      'zh-TW': '為什麼有漏洞的 setuid-root 程式是安全風險？',
    },
    options: [
      {
        en: 'An attacker who controls it acts with root’s file rights, so it must be small and careful',
        'zh-TW': '控制它的攻擊者就擁有 root 的檔案權利，所以它必須小而謹慎',
      },
      { en: 'It runs slower than other programs', 'zh-TW': '它比其他程式慢' },
      { en: 'It cannot call system calls', 'zh-TW': '它不能呼叫系統呼叫' },
      {
        en: 'It changes the real uid of every user who runs it to root permanently',
        'zh-TW': '它會把每個執行它的使用者的真實 uid 永久改成 root',
      },
    ],
    answer: 0,
    explanation: {
      en: 'The domain switch gives the program the owner’s rights for its whole run. Least privilege says to keep such programs minimal — or to use finer-grained capabilities (see the sandboxing lesson).',
      'zh-TW':
        'domain 切換讓程式在整個執行期間都擁有擁有者的權利。最小權限要求這類程式越小越好，或改用更細的 Linux capabilities（見沙箱那一課）。',
    },
  },
];

export default quiz;
