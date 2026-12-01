import type { QuizQuestion } from '@/lessons/types';

const quiz: QuizQuestion[] = [
  {
    kind: 'choice',
    prompt: {
      en: 'A program only needs to listen on port 443. Which is the best application of least privilege?',
      'zh-TW': '某程式只需要在 443 埠監聽。哪一種做法最符合最小權限？',
    },
    options: [
      {
        en: 'Run as an ordinary user with only `CAP_NET_BIND_SERVICE`',
        'zh-TW': '以一般使用者身分執行，只持有 `CAP_NET_BIND_SERVICE`',
      },
      { en: 'Run as root and trust the code', 'zh-TW': '以 root 執行並信任程式碼' },
      { en: 'Make it setuid root', 'zh-TW': '把它設成 setuid root' },
      {
        en: 'Give it `CAP_SYS_ADMIN`, which covers binding to low ports',
        'zh-TW': '給它 `CAP_SYS_ADMIN`，它涵蓋綁定低編號埠的權限',
      },
    ],
    answer: 0,
    explanation: {
      en: 'One narrow privilege covers the whole need (`CAP_SYS_ADMIN` is far broader and does not even include it: each capability is separate). A bug in the program then cannot read other users’ files or load kernel modules.',
      'zh-TW':
        '一項狹窄的特權就涵蓋了全部需求（`CAP_SYS_ADMIN` 範圍大得多，而且根本不包含這項權限：每個 capability 都是獨立的）。程式有漏洞時，也無法讀取其他使用者的檔案或載入核心模組。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'Why can a seccomp filter not safely decide “this program may open only files under /data”?',
      'zh-TW': '為什麼 seccomp 過濾器無法安全地判斷「這個程式只能開啟 /data 之下的檔案」？',
    },
    options: [
      {
        en: 'It sees only the pointer value, not the path string, and the string could change after the check',
        'zh-TW': '它只看得到指標的值，看不到路徑字串，而且字串可能在檢查之後被改掉',
      },
      { en: 'seccomp cannot filter `open`', 'zh-TW': 'seccomp 無法過濾 `open`' },
      {
        en: 'Filters are checked only once at exec time, so later open() calls are never seen',
        'zh-TW': '過濾器只在 exec 時檢查一次，之後的 open() 呼叫根本看不到',
      },
      { en: 'The path is encrypted', 'zh-TW': '路徑是加密的' },
    ],
    answer: 0,
    explanation: {
      en: 'Path-based decisions are left to mount namespaces and security modules, which resolve the path in the kernel itself.',
      'zh-TW': '以路徑為依據的決定要交給 mount namespace 與安全模組，它們在核心中自己解析路徑。',
    },
  },
  {
    kind: 'choice',
    prompt: {
      en: 'A compromised server runs as root, with user ID (UID) 0, but keeps only CAP_NET_BIND_SERVICE, and a seccomp filter rejects mount(). Which of these can it still do?',
      'zh-TW':
        '某個被入侵的伺服器以 root 身分執行，UID（user ID，使用者編號）為 0，但只保留 CAP_NET_BIND_SERVICE，而且 seccomp 過濾器會拒絕 mount()。它還能做到下列哪一件事？',
    },
    options: [
      { en: 'Listen on port 80', 'zh-TW': '在 80 埠上監聽' },
      { en: 'chown another user’s file', 'zh-TW': '用 chown 改別人檔案的擁有者' },
      { en: 'Mount a file system', 'zh-TW': '掛載一個檔案系統' },
      { en: 'Read files whatever their mode', 'zh-TW': '不管權限讀任何檔案' },
    ],
    answer: 0,
    explanation: {
      en: 'With capabilities, UID 0 alone no longer bypasses the privilege checks (it still owns root’s files, so their ordinary owner permissions apply): binding a port below 1024 needs CAP_NET_BIND_SERVICE (kept), chown needs CAP_CHOWN, ignoring file modes needs CAP_DAC_OVERRIDE, and mount() needs CAP_SYS_ADMIN — and is blocked by seccomp before that check is even reached.',
      'zh-TW':
        '在 Linux capabilities 之下，光是 UID 0 已不能略過特權檢查（它仍是 root 所擁有檔案的擁有者，所以這些檔案一般的擁有者權限照常適用）：綁定 1024 以下的埠需要 CAP_NET_BIND_SERVICE（有保留），chown 需要 CAP_CHOWN，忽略檔案權限需要 CAP_DAC_OVERRIDE，mount() 需要 CAP_SYS_ADMIN，而且在那項檢查之前就已被 seccomp 擋下。',
    },
  },
];

export default quiz;
