import type { Localized } from '@/i18n/locales';

export type Group = 'goals' | 'levels';
export const GROUPS: Group[] = ['goals', 'levels'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  /** What it means / where it happens. */
  a: Localized;
  /** Example attack. */
  b: Localized;
  /** Typical defense. */
  c: Localized;
}

export const ITEMS: Item[] = [
  // ------------------------------------------------------------------ goals
  {
    id: 'conf',
    group: 'goals',
    tone: 'accent',
    name: { en: 'Confidentiality', 'zh-TW': '機密性' },
    sub: { en: 'only the right people read it', 'zh-TW': '只有該看的人看得到' },
    a: {
      en: 'Information is disclosed only to those authorized to see it.',
      'zh-TW': '資訊只會揭露給被授權查看的人。',
    },
    b: {
      en: 'An attacker reads password hashes from a stolen database, or sniffs unencrypted traffic on a shared network.',
      'zh-TW': '攻擊者從被竊的資料庫讀出密碼雜湊，或在共用網路上擷取未加密的流量。',
    },
    c: {
      en: 'Access control (see the protection chapter), encryption, and not storing what you do not need.',
      'zh-TW': '存取控制（見保護那一章）、加密，以及不儲存不需要的資料。',
    },
  },
  {
    id: 'integ',
    group: 'goals',
    tone: 'ok',
    name: { en: 'Integrity', 'zh-TW': '完整性' },
    sub: { en: 'nobody changes it unnoticed', 'zh-TW': '沒人能在不被發現的情況下改動它' },
    a: {
      en: 'Data and programs change only in authorized ways, and tampering can be detected.',
      'zh-TW': '資料與程式只會以被授權的方式改變，而且竄改可以被偵測到。',
    },
    b: {
      en: 'A man-in-the-middle edits the destination account in a transfer; malware modifies a system binary.',
      'zh-TW': '中間人修改轉帳的目的帳戶；惡意軟體修改系統執行檔。',
    },
    c: {
      en: 'Digital signatures and message authentication codes, file hashes, signed boot and package signatures.',
      'zh-TW': '數位簽章與訊息鑑別碼、檔案雜湊、簽章的開機流程與套件簽章。',
    },
  },
  {
    id: 'avail',
    group: 'goals',
    tone: 'warn',
    name: { en: 'Availability', 'zh-TW': '可用性' },
    sub: { en: 'it works when it is needed', 'zh-TW': '需要時它能用' },
    a: {
      en: 'Authorized users can reach the service and data when they need to.',
      'zh-TW': '被授權的使用者在需要時能使用服務與資料。',
    },
    b: {
      en: 'A denial-of-service attack floods a server with requests; ransomware encrypts files so owners cannot open them.',
      'zh-TW': '阻斷服務攻擊用大量要求灌爆伺服器；勒索軟體把檔案加密，讓擁有者打不開。',
    },
    c: {
      en: 'Resource limits and rate limiting, redundancy, backups kept offline, capacity planning.',
      'zh-TW': '資源上限與流量限制、備援、離線保存的備份、容量規劃。',
    },
  },
  {
    id: 'auth',
    group: 'goals',
    tone: 'muted',
    name: { en: 'Authenticity', 'zh-TW': '真實性' },
    sub: { en: 'who is really on the other side', 'zh-TW': '對方真的是他嗎' },
    a: {
      en: 'Users, hosts and messages are what they claim to be.',
      'zh-TW': '使用者、主機與訊息確實是它們所聲稱的身分。',
    },
    b: {
      en: 'A fake login page collects credentials; a forged email appears to come from the boss.',
      'zh-TW': '假的登入網頁蒐集帳號密碼；偽造的電子郵件看起來像是老闆寄的。',
    },
    c: {
      en: 'Authentication, multi-factor login, certificates. Non-repudiation (the sender cannot later deny a signed message) builds on signatures.',
      'zh-TW':
        '驗證、多因素登入、憑證。不可否認性（寄件者事後無法否認已簽章的訊息）建立在簽章之上。',
    },
  },
  // ----------------------------------------------------------------- levels
  {
    id: 'program',
    group: 'levels',
    tone: 'accent',
    name: { en: 'Programs', 'zh-TW': '程式' },
    sub: { en: 'bugs and hidden code', 'zh-TW': '漏洞與藏起來的程式碼' },
    a: {
      en: 'Flaws in code or code with hidden purposes: memory-safety bugs, injection, trojan horses, backdoors, logic bombs.',
      'zh-TW':
        '程式碼中的缺陷，或帶有隱藏目的的程式碼：記憶體安全漏洞、注入攻擊、特洛伊木馬、後門、邏輯炸彈。',
    },
    b: {
      en: 'A server copies network input into a fixed-size buffer without checking the length (next lesson).',
      'zh-TW': '伺服器把網路輸入複製進固定大小的緩衝區，卻沒檢查長度（下一課）。',
    },
    c: {
      en: 'Memory-safe languages, input validation, code review, exploit mitigations, least privilege.',
      'zh-TW': '記憶體安全的語言、輸入驗證、程式碼審查、漏洞緩解機制，以及最小權限。',
    },
  },
  {
    id: 'system',
    group: 'levels',
    tone: 'ok',
    name: { en: 'The system', 'zh-TW': '系統' },
    sub: { en: 'configuration and privilege', 'zh-TW': '設定與特權' },
    a: {
      en: 'A compromised or misconfigured host: weak permissions, unpatched software, privilege escalation, persistence that survives a reboot, and theft of service (using someone else’s CPU or storage without authorization, such as cryptomining).',
      'zh-TW':
        '被入侵或設定錯誤的主機：寬鬆的權限、未修補的軟體、特權提升，重開機後仍存在的持久化，以及竊取服務（未經授權使用他人的 CPU 或儲存空間，例如挖礦）。',
    },
    b: {
      en: 'An attacker with a low-privilege shell exploits a kernel bug to become root, then hides a rootkit.',
      'zh-TW': '只有低權限 shell 的攻擊者利用核心漏洞變成 root，再藏起 rootkit。',
    },
    c: {
      en: 'Patching, hardening, least privilege and sandboxing, mandatory access control, logging and auditing.',
      'zh-TW': '修補、系統強化、最小權限與沙箱、強制存取控制、日誌與稽核。',
    },
  },
  {
    id: 'network',
    group: 'levels',
    tone: 'warn',
    name: { en: 'The network', 'zh-TW': '網路' },
    sub: { en: 'eavesdropping, tampering, flooding', 'zh-TW': '竊聽、竄改、灌流量' },
    a: {
      en: 'Anyone who can reach the host, or sit on the path to it: sniffing, man-in-the-middle, port scanning, worms, denial of service.',
      'zh-TW':
        '任何能連到主機、或位於通往它的路徑上的人：擷取封包、中間人、掃描埠、蠕蟲、阻斷服務。',
    },
    b: {
      en: 'A port scan finds a forgotten service; a flood of requests from many machines takes a website offline.',
      'zh-TW': '埠掃描找到被遺忘的服務；許多機器送出的大量要求讓網站離線。',
    },
    c: {
      en: 'Firewalls, closing unused services (shrinking the attack surface), encrypted and authenticated protocols (TLS), rate limiting.',
      'zh-TW': '防火牆、關閉不用的服務（縮小攻擊面）、加密並驗證的協定（TLS）、流量限制。',
    },
  },
  {
    id: 'physical',
    group: 'levels',
    tone: 'warn',
    name: { en: 'Physical access', 'zh-TW': '實體' },
    sub: { en: 'the machine itself', 'zh-TW': '機器本身' },
    a: {
      en: 'Attacks on the hardware and its surroundings: stealing a laptop or disk, booting from removable media, tampering with a machine room.',
      'zh-TW': '針對硬體與周遭環境的攻擊：偷走筆電或磁碟、從可移除媒體開機、破壞機房。',
    },
    b: {
      en: 'Someone boots a stolen laptop from a USB stick and reads the unencrypted disk, ignoring every permission the OS would have enforced.',
      'zh-TW':
        '有人用 USB 隨身碟啟動一台被偷的筆電，讀取未加密的磁碟，完全繞過作業系統本來會執行的權限。',
    },
    c: {
      en: 'Locked rooms and cases; full-disk encryption, which keeps a stolen disk unreadable whatever system reads it; firmware passwords and a locked boot order; Secure Boot, which only blocks unsigned boot code (a signed Linux live USB still starts). No software control helps once an attacker owns the hardware, so the defenses are physical or cryptographic.',
      'zh-TW':
        '上鎖的機房與機殼；全碟加密，不論用哪個系統讀取，被偷的磁碟都讀不出資料；韌體密碼與鎖定的開機順序；安全開機，但它只擋未簽章的開機程式（有簽章的 Linux live USB 照樣能啟動）。攻擊者一旦拿到硬體，軟體控制就幫不上忙，所以防線是實體的或密碼學的。',
    },
  },
  {
    id: 'human',
    group: 'levels',
    tone: 'muted',
    name: { en: 'People', 'zh-TW': '人' },
    sub: { en: 'the easiest door', 'zh-TW': '最容易進的門' },
    a: {
      en: 'Attacks that persuade a person instead of breaking a machine: phishing, pretexting, reused or guessable passwords.',
      'zh-TW': '說服人而不是攻破機器的攻擊：網路釣魚、假託身分、重複使用或容易猜的密碼。',
    },
    b: {
      en: 'An email that looks like IT support asks to “verify” a password on a look-alike page.',
      'zh-TW': '一封看似 IT 支援的信，要求你在長得很像的網頁「確認」密碼。',
    },
    c: {
      en: 'Multi-factor authentication (especially phishing-resistant kinds), training, password managers, easy ways to report suspicious messages.',
      'zh-TW':
        '多因素驗證（尤其是抗釣魚的種類）、教育訓練、密碼管理器，以及方便回報可疑訊息的途徑。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'dos',
    question: {
      en: 'A flood of requests takes a website offline. Which goal is attacked?',
      'zh-TW': '大量要求讓網站離線。被攻擊的是哪一項目標？',
    },
    group: 'goals',
    select: 'avail',
  },
  {
    id: 'phishing',
    question: {
      en: 'Why do many breaches start with a phishing email rather than a software bug?',
      'zh-TW': '為什麼許多入侵是從釣魚信開始，而不是軟體漏洞？',
    },
    group: 'levels',
    select: 'human',
  },
  {
    id: 'bof',
    question: {
      en: 'At which level does a buffer overflow belong?',
      'zh-TW': '緩衝區溢位屬於哪個層次？',
    },
    group: 'levels',
    select: 'program',
  },
];
