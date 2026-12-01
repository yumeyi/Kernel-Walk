import type { Localized } from '@/i18n/locales';

export type Group = 'split' | 'principles';
export const GROUPS: Group[] = ['split', 'principles'];

export interface Item {
  id: string;
  group: Group;
  tone: 'accent' | 'ok' | 'warn' | 'muted';
  name: Localized;
  sub: Localized;
  a: Localized;
  b: Localized;
  c: Localized;
}

/** Fields: “split”: what it is / example / keep in mind. “principles”: what it is / example / keep in mind. */
export const ITEMS: Item[] = [
  {
    id: 'mechanism',
    group: 'split',
    tone: 'accent',
    name: { en: 'Mechanism', 'zh-TW': '機制' },
    sub: { en: 'how enforcement is done', 'zh-TW': '如何強制執行' },
    a: {
      en: 'The code and hardware that can enforce a restriction: mode bit, MMU page permissions, timer, permission checks in the file system.',
      'zh-TW':
        '能強制執行限制的程式碼與硬體：模式位元、MMU 的 page 權限、計時器、檔案系統中的權限檢查。',
    },
    b: {
      en: 'The kernel checks the permission bits of an inode on every `open()`, whoever the user is and whatever the file holds.',
      'zh-TW': '核心在每次 `open()` 都檢查 inode 的權限位元，不管使用者是誰、檔案裡放什麼。',
    },
    c: {
      en: 'A good mechanism is general: it should support many different policies without being rewritten.',
      'zh-TW': '好的機制是通用的：不必重寫就能支援許多不同的政策。',
    },
  },
  {
    id: 'policy',
    group: 'split',
    tone: 'ok',
    name: { en: 'Policy', 'zh-TW': '政策' },
    sub: { en: 'what is allowed', 'zh-TW': '什麼是被允許的' },
    a: {
      en: 'The decision of who may do what to which object. Policies differ between sites, users and over time.',
      'zh-TW': '誰可以對哪個物件做什麼的決定。政策因機構、使用者與時間而異。',
    },
    b: {
      en: 'A lab decides that only the teaching-assistant group and the instructor may read the grades file and only the instructor may write it; another site decides the opposite.',
      'zh-TW':
        '某實驗室決定只有助教群組與老師能讀成績檔、只有老師能寫；另一個機構可能決定相反的規則。',
    },
    c: {
      en: 'Policy belongs to administrators and applications; the OS should only offer the means to express it.',
      'zh-TW': '政策屬於管理者與應用程式；作業系統只該提供表達它的方法。',
    },
  },
  {
    id: 'separation',
    group: 'split',
    tone: 'warn',
    name: { en: 'Why separate them?', 'zh-TW': '為什麼要分開？' },
    sub: { en: 'change policy without rewriting the kernel', 'zh-TW': '改政策不必重寫核心' },
    a: {
      en: 'A design rule: the kernel offers general enforcement, and the rules it enforces live in data that administrators and users can change. If policy were baked into the mechanism, every change of rules would mean changing and re-testing the kernel.',
      'zh-TW':
        '一條設計原則：核心提供通用的強制執行手段，要執行的規則則放在管理者與使用者能修改的資料裡。如果政策寫死在機制裡，每次規則改變都得修改並重新測試核心。',
    },
    b: {
      en: '`chmod`, ACLs and SELinux policy files all express different policies on top of the same permission-check hooks in the kernel.',
      'zh-TW':
        '`chmod`、ACL 與 SELinux 政策檔，都是建立在核心相同的權限檢查 hook 上、表達不同的政策。',
    },
    c: {
      en: 'The same idea appears in scheduling (mechanism: dispatcher, policy: algorithm) and in memory management.',
      'zh-TW': '同樣的想法也出現在排程（機制：派送器，政策：演算法）與記憶體管理。',
    },
  },
  {
    id: 'least',
    group: 'principles',
    tone: 'accent',
    name: { en: 'Least privilege', 'zh-TW': '最小權限' },
    sub: { en: 'only what the task needs', 'zh-TW': '只給工作所需的權限' },
    a: {
      en: 'Every program, user and process gets exactly the rights it needs to do its job, and no more.',
      'zh-TW': '每個程式、使用者與行程只拿到完成工作所需的權利，不多給。',
    },
    b: {
      en: 'A web server binds port 80 as root, then drops to an unprivileged user before touching any request.',
      'zh-TW': '網頁伺服器以 root 綁定 80 埠，之後在處理任何請求之前，降為非特權使用者。',
    },
    c: {
      en: 'A bug in a program that holds fewer rights does less damage: a compromised `www` user cannot read `/etc/shadow`.',
      'zh-TW': '權利較少的程式出錯，造成的損害較小：被入侵的 `www` 使用者讀不到 `/etc/shadow`。',
    },
  },
  {
    id: 'need',
    group: 'principles',
    tone: 'ok',
    name: { en: 'Need-to-know', 'zh-TW': '需知原則' },
    sub: { en: 'limit rights to objects, now', 'zh-TW': '只在此刻、對需要的物件給權利' },
    a: {
      en: 'A process may touch only the objects it currently needs, and its rights can change as its task changes.',
      'zh-TW': '行程只能存取目前需要的物件，且權利可隨工作變化而調整。',
    },
    b: {
      en: 'A compiler needs read access to the source and write access to the output file — not to the user’s whole home directory.',
      'zh-TW': '編譯器需要讀取原始碼、寫入輸出檔，而不是整個家目錄。',
    },
    c: {
      en: 'Least privilege limits what kind of rights a subject gets; need-to-know narrows them further to which objects, and only while they are needed. The two terms are often used interchangeably.',
      'zh-TW':
        '最小權限限制主體拿到哪些種類的權利；需知原則再把它縮小到哪些物件，而且只在需要的那段時間。兩個詞常被交替使用。',
    },
  },
  {
    id: 'compartment',
    group: 'principles',
    tone: 'warn',
    name: { en: 'Compartmentalization', 'zh-TW': '隔間化' },
    sub: { en: 'contain a failure', 'zh-TW': '把失敗限制在一格內' },
    a: {
      en: 'Split a system into parts that share as little as possible, with narrow, checked interfaces between them.',
      'zh-TW': '把系統切成盡可能少共用東西的部分，彼此間只有狹窄、經過檢查的介面。',
    },
    b: {
      en: 'Browsers run each site in a separate process with a restricted sandbox, so a renderer bug does not hand over the whole account.',
      'zh-TW': '瀏覽器讓每個網站在各自受限的沙箱行程中執行，渲染器的漏洞不會直接讓整個帳號失守。',
    },
    c: {
      en: 'Containers, virtual machines and separate address spaces are all compartments at different sizes.',
      'zh-TW': '容器、虛擬機器與獨立的位址空間，都是不同大小的隔間。',
    },
  },
  {
    id: 'duties',
    group: 'principles',
    tone: 'muted',
    name: { en: 'Separation of duties', 'zh-TW': '職責分離' },
    sub: { en: 'no single point of abuse', 'zh-TW': '避免單點濫權' },
    a: {
      en: 'Split a sensitive operation among several roles so no single account can complete it alone.',
      'zh-TW': '把敏感操作拆給多個角色，沒有任何單一帳號能獨自完成。',
    },
    b: {
      en: 'One role writes code, another approves and deploys it; or the audit log is writable only by a different account than the administrator’s.',
      'zh-TW': '一個角色寫程式、另一個角色核准與部署；或稽核日誌只能由管理者以外的帳號寫入。',
    },
    c: {
      en: 'Role-based access control can express it as a constraint on which roles one user may hold.',
      'zh-TW': '以角色為基礎的存取控制可以把它表達成「一個使用者不能同時擁有哪些角色」的限制。',
    },
  },
];

export const TOURS: { id: string; question: Localized; group: Group; select: string }[] = [
  {
    id: 'who-decides',
    question: {
      en: 'The kernel checks permission bits, but who decides which bits a file gets?',
      'zh-TW': '核心負責檢查權限位元，但檔案該有哪些位元由誰決定？',
    },
    group: 'split',
    select: 'policy',
  },
  {
    id: 'web-server',
    question: {
      en: 'Why does a web server drop root after binding port 80?',
      'zh-TW': '為什麼網頁伺服器綁定 80 埠後要放棄 root？',
    },
    group: 'principles',
    select: 'least',
  },
  {
    id: 'browser',
    question: {
      en: 'Why does a browser run each site in its own sandboxed process?',
      'zh-TW': '為什麼瀏覽器讓每個網站都在各自的沙箱行程中執行？',
    },
    group: 'principles',
    select: 'compartment',
  },
];
