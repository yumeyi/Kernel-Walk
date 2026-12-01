/**
 * zh-TW terminology scanner for `zhTerms.test.ts`. It enforces the term rules of CONTENT_GUIDE §2
 * (and `src/i18n/glossary.ts`); the rules themselves live there — this table only finds the old
 * or competing forms in zh text.
 *
 * Scanned text (zh only):
 * - `*.zh-TW.mdx`: fenced code, inline `code` and JSX/HTML tags are blanked;
 * - `zh-TW.json`: values only;
 * - `.ts` / `.tsx` string literals that are zh text: inside a `'zh-TW': { … }` block, the value of a
 *   `'zh-TW':` key, or any literal containing CJK (helpers such as `T(en, zh)`); `code` spans are
 *   blanked, object keys and `zhGloss` values are skipped. Test files are not scanned.
 *
 * Suppressing a finding:
 * - `.ts` / `.tsx`: a `// term-ok: <reason>` comment on the line; alone on its line it covers the
 *   next line.
 * - MDX: an entry in `zhTerms.allow.ts` (MDX can't carry the comment — see the file).
 * - Rules with `glossOk` never flag a match inside a full-width parenthesis after a Latin word (a
 *   first-mention gloss: `page（分頁）`, `ISR（interrupt service routine，中斷處理常式）`) or right
 *   after 「中文稱」「又稱」. Rules with `enGlossOk` never flag English inside the parenthesis right
 *   after a Chinese term (`互斥鎖（mutex）`, `**硬連結**（hard link）`).
 */

export interface TermRule {
  name: string;
  re: RegExp;
  /** The CONTENT_GUIDE §2 form; a function picks it per matched text. */
  suggest: string | ((match: string) => string);
  /** Tried on `text[start - window, end + window]`; a hit skips the match. */
  exclude?: RegExp;
  window?: number;
  /** Must occur within `nearWindow` characters of the match. */
  requireNear?: RegExp;
  nearWindow?: number;
  /** Path substrings where the rule does not / only applies. */
  skip?: readonly string[];
  only?: readonly string[];
  glossOk?: boolean;
  enGlossOk?: boolean;
}

const G = { glossOk: true } as const;
const GE = { glossOk: true, enGlossOk: true } as const;

/** 「其他零星」: one rule, the suggestion picked by the matched word (CONTENT_GUIDE §2, glossary). */
const MISC: Record<string, string> = {
  呼叫慣例: '呼叫約定',
  單體核心: '單體式核心',
  對稱式多處理: '對稱多處理',
  實時: '即時',
  重置: '重設',
  雙核: '雙核心',
  環形: '環狀',
  重新定位: '重定位',
  執行期: '執行時期',
  推式: '推送式',
  拉式: '拉取式',
  符合資格: '合格',
  派送對照表: '派送表',
  等待關係圖: '等待圖',
  遺失喚醒: '喚醒遺失',
  重排: '重排序',
  散佈聚集: '分散—聚集',
  握手: '交握',
  壞軌: '壞磁區',
  開檔表: '開啟檔案表',
  連結計數: '連結數',
  快閃轉換層: '快閃記憶體轉譯層',
  過期讀取: '過時讀取',
  帶認證: '帶驗證',
  'lock-key': '鎖與鑰匙',
  存取權: '存取權利（right）',
  停用中斷: '關閉中斷',
  處理函式: '處理常式',
  系統呼叫號碼: '系統呼叫編號',
  短期排程器: '短程排程器',
  長期排程器: '長程排程器',
  中期排程器: '中程排程器',
};

/** Order matters: a match taken (flagged or allowed as a gloss) is not flagged again by a later rule. */
export const TERM_RULES: readonly TermRule[] = [
  // ---- Errors and collisions (CONTENT_GUIDE §2「同一概念全站只用一種寫法」) ----
  // swap＝交換; 置換 is replacement.
  {
    name: 'swap-置換',
    re: /置換(?:區|項目|槽|分割區|檔)|主機端置換|置換 ?I\/O/,
    suggest: '交換空間／交換項目／交換槽／主機端交換／交換 I/O',
  },
  // evict＝逐出.
  {
    name: 'evict-換掉',
    re: /換掉|踢掉|踢出|替換掉|淘汰/,
    suggest: '逐出（演算法挑選時可寫「置換」）',
    exclude: /硬體已淘汰|已經淘汰|磁碟在換掉|被淘汰的(?:硬體|技術|介面)/,
    window: 8,
  },
  // memory layout＝記憶體布局 (allocation keeps 配置).
  {
    name: 'layout-記憶體配置',
    re: /記憶體配置(?!器|演算法|策略|方法|請求)/,
    suggest: '記憶體布局（memory layout）',
    exclude:
      /核心記憶體配置|動態記憶體配置|配置器|配置圖|配置與釋放|malloc|更精細|字串處理|UMA|NUMA/,
    window: 12,
  },
  // peer-to-peer＝對等式; point-to-point interconnects keep 點對點.
  {
    name: 'p2p-點對點',
    re: /點對點/,
    suggest: '對等式（peer-to-peer）；point-to-point 互連保留',
    exclude: /互連|匯流排|QPI|UPI|HyperTransport|Infinity|[Ll]ink|point-to-point/,
    window: 16,
  },
  // 憑證 only for certificates.
  {
    name: 'credential-憑證',
    re: /憑證/,
    suggest: '帳號密碼／登入資訊（certificate 才寫憑證）',
    exclude:
      /數位|X\.509|TLS|SSL|[Cc]ertificate|CA|簽章|公開金鑰|公鑰|簽署|簽發|背書|透明度|短效|過期|根憑證|憑證鏈|金鑰/,
    window: 20,
    skip: ['cryptography-basics'],
  },
  // SMT＝同時多執行緒.
  { name: 'smt-同步多執行緒', re: /同步多執行緒/, suggest: '同時多執行緒' },
  // daemon＝常駐程式.
  { name: 'daemon-背景程式', re: /背景程式/, suggest: '常駐程式（daemon）' },
  // Banker's claim edge＝宣告邊 (glossary).
  { name: 'claim-需求邊', re: /需求邊/, suggest: '宣告邊' },
  // Wrong English in a gloss.
  {
    name: 'paren-錯誤英文',
    re: /增強型第二次機會（second chance）|硬體虛擬化（virtualization）/,
    suggest: '（enhanced second chance）／（hardware virtualization）',
  },
  // Banker's tentative allocation (glossary).
  { name: '假裝配置', re: /假裝配置/, suggest: '試行配置' },
  // CPU core＝CPU 核心;「核心」alone is the kernel.
  {
    name: 'core-核心',
    re: /(?:\d|兩|三|四|八|多少|幾|每)\s*(?:個|顆)?核心(?!模式|執行緒|堆疊|空間|程式|映像|資料|物件|記憶體|版本|漏洞|模組|函式)/,
    suggest: 'CPU 核心（「核心」只指 kernel）',
  },

  // ---- page family stays English (CONTENT_GUIDE §2「保留英文的術語」) ----
  { name: 'page-頁表項目', re: /頁表項目/, suggest: 'page-table entry（PTE）', ...G },
  {
    name: 'page-頁表',
    re: /(?:階層式|雜湊|反向|叢集|單層|兩層|多層)?頁表(?:走訪)?/,
    suggest: 'page table（階層式／雜湊／反向頁表 → hierarchical／hashed／inverted page table）',
    ...G,
  },
  {
    name: 'page-分頁錯誤',
    re: /(?:軟性|硬性|軟|硬)?分頁錯誤/,
    suggest: 'page fault（soft／hard page fault）',
    ...G,
  },
  {
    name: 'page-頁框',
    re: /(?:空閒)?頁框(?:編號|號碼|配置|串列|池)?/,
    suggest: 'frame（frame number、frame allocation、free frame）',
    ...G,
  },
  // nvm-ssd: a flash page is 快閃頁 (exception in §2).
  { name: 'page-實體分頁', re: /實體分頁|實體頁(?!面)/, suggest: 'frame', skip: ['nvm-ssd'], ...G },
  { name: 'page-虛擬分頁', re: /虛擬分頁|虛擬頁(?!面)/, suggest: 'virtual page', ...G },
  { name: 'page-髒分頁', re: /髒分頁|髒頁/, suggest: 'dirty page', ...G },
  { name: 'page-分頁編號', re: /分頁編號|分頁號碼|頁號/, suggest: 'page number', ...G },
  { name: 'page-分頁大小', re: /分頁大小|頁大小/, suggest: 'page size', ...G },
  { name: 'page-大頁', re: /大(?:分)?頁(?!面)/, suggest: 'huge page', ...G },
  { name: 'page-分頁快取', re: /分頁快取/, suggest: 'page cache', ...G },
  { name: 'page-分頁置換', re: /分頁置換/, suggest: 'page replacement', ...G },
  { name: 'page-需求分頁', re: /需求分頁/, suggest: 'demand paging', ...G },
  { name: 'page-預先分頁', re: /預先分頁/, suggest: 'prepaging', ...G },
  { name: 'page-分頁緩衝', re: /分頁緩衝/, suggest: 'page buffering', ...G },
  { name: 'page-分頁檔', re: /分頁檔/, suggest: 'page file', ...G },
  { name: 'page-共享分頁', re: /共[享用]分頁|共[享用]頁/, suggest: 'shared page', ...G },
  { name: 'page-巢狀分頁', re: /巢狀分頁/, suggest: 'nested paging', ...G },
  // A UI tab is 頁籤, never 分頁.
  { name: 'page-分頁', re: /分頁/, suggest: 'page／paging（tab 的意思則寫「頁籤」）', ...G },
  // Bare 頁: quantifiers (一頁、每頁、第 3 頁、頁數), 網頁, 課程頁, 頁籤 and flash pages stay Chinese.
  {
    name: 'page-頁',
    re: /(?<![一每第這該此前後首上下本單整網課程換翻頁分快\d])頁(?![籤面數首碼尾])/,
    suggest: 'page（量詞、網頁、課程頁、快閃頁除外）',
    skip: ['nvm-ssd'],
    exclude: /快閃|flash|第 ?\S{1,3} ?頁|頁 ?\d|\d ?頁/,
    ...G,
  },

  // ---- other terms that stay English (CONTENT_GUIDE §2「保留英文的術語」) ----
  { name: 'seg-段表', re: /段表|分段表/, suggest: 'segment table', ...G },
  { name: 'seg-段號', re: /段號|段編號/, suggest: 'segment number', ...G },
  { name: 'seg-分段', re: /分段(?!—|式日誌)/, suggest: 'segmentation', ...G },
  // In memory lessons a segment is `segment`; ELF segment／section keeps 區段.
  {
    name: 'seg-區段',
    re: /區段/,
    suggest: 'segment（ELF 的 segment／section 維持「區段」）',
    only: ['/paging/', '/memory-basics/address', '/memory-basics/contiguous', 'protection-domains'],
    exclude: /ELF|[Ss]ection|\.text|\.data|\.bss|程式標頭|節區/,
    window: 24,
  },
  { name: 'metadata', re: /中繼資料|元資料|後設資料/, suggest: 'metadata', ...G },
  {
    name: 'thrashing',
    re: /輾轉(?:現象)?|預讀抖動/,
    suggest: 'thrashing／readahead thrashing',
    ...G,
  },
  { name: 'seek', re: /尋軌(?:時間)?|尋找時間/, suggest: 'seek time／seek', ...G },
  { name: 'write-through', re: /寫通/, suggest: 'write-through', ...G },
  // The plain verb 寫回 stays Chinese.
  {
    name: 'write-back',
    re: /寫回(?:快取|策略|式|政策)/,
    suggest: 'write-back（一般動詞「寫回」保留）',
    ...G,
  },
  { name: 'log-structured', re: /日誌結構/, suggest: 'log-structured', ...G },
  {
    name: 'multiprogramming',
    re: /多元程式(?:程度)?|多工程度/,
    suggest: 'multiprogramming／degree of multiprogramming',
    ...G,
  },
  { name: 'context-switch', re: /內容切換/, suggest: 'context switch', ...G },
  { name: 'isr', re: /中斷(?:處理|服務)常式/, suggest: 'ISR', ...G },
  { name: 'acl', re: /存取控制(?:清單|串列)/, suggest: 'ACL', ...G },
  { name: 'store-buffer', re: /儲存緩衝區/, suggest: 'store buffer', ...G },
  {
    name: 'tick-拍',
    re: /(?:\d|一|每|幾|多少)\s*拍|拍數/,
    suggest: 'tick（hardware-multithreading 的時脈「拍」→「週期」）',
  },
  { name: 'hypervisor', re: /虛擬機器監視器/, suggest: 'hypervisor', ...G },
  { name: 'socket-通訊端', re: /通訊端/, suggest: 'socket', ...G },
  { name: 'shell-殼層', re: /殼層/, suggest: 'shell', ...G },

  // ---- English in zh text that is written in Chinese (CONTENT_GUIDE §2 conventions list) ----
  {
    name: 'mutex',
    re: /(?<![A-Za-z_])[Mm]utex(?:es)?(?![A-Za-z_(])/,
    suggest: '互斥鎖',
    ...GE,
  },
  {
    name: 'link-英文',
    re: /[Hh]ard link|[Ss]ymbolic link|[Ss]ymlink/,
    suggest: '硬連結／符號連結',
    ...GE,
  },
  { name: 'binary-translation', re: /[Bb]inary translation/, suggest: '二進位翻譯', ...GE },
  {
    name: 'barrier',
    re: /(?<![A-Za-z_])(?:[Mm]emory )?[Bb]arriers?(?![A-Za-z_(])/,
    suggest: '屏障／記憶體屏障',
    ...GE,
  },
  {
    name: 'round-robin',
    re: /[Rr]ound[ -][Rr]obin|輪流規則/,
    suggest: '循環排程（RR）',
    ...GE,
  },
  { name: 'zombie', re: /(?<![A-Za-z_])[Zz]ombies?(?![A-Za-z_])/, suggest: '殭屍行程', ...GE },
  { name: 'write-ahead', re: /[Ww]rite-ahead/, suggest: '預寫式日誌', ...GE },
  { name: 'secure-boot', re: /Secure Boot/, suggest: '安全開機', ...GE },
  { name: 'token', re: /(?<![A-Za-z_])[Tt]okens?(?![A-Za-z_])/, suggest: '權杖／權杖環', ...GE },
  {
    name: 'bully',
    re: /(?<![A-Za-z_])[Bb]ully(?![A-Za-z_])/,
    suggest: '霸道選舉演算法',
    exclude: /bully（惡霸）/,
    ...GE,
  },
  { name: 'split-brain', re: /[Ss]plit[ -]brain/, suggest: '腦裂', ...GE },
  {
    name: 'cow',
    re: /[Cc]opy-on-[Ww]rite|(?<![A-Za-z_])COW(?![A-Za-z_])/,
    suggest: '寫入時複製',
    ...GE,
  },
  {
    name: 'buddy',
    re: /(?<![A-Za-z_])[Bb]uddy(?![A-Za-z_])/,
    suggest: '夥伴系統／夥伴配置器',
    ...GE,
  },
  {
    name: 'active-list',
    re: /(?<![A-Za-z_])(?:in)?active list/,
    suggest: '活躍串列／非活躍串列',
    ...GE,
  },
  {
    name: 'misc-英文',
    re: /[Gg]reen thread|[Bb]ig-endian|[Ll]ittle-endian|[Aa]t-(?:least|most)-once|[Aa]sync-signal-safe|Amdahl 定律/,
    suggest: '綠色執行緒／大端序／小端序／至少一次／至多一次／非同步訊號安全／阿姆達爾定律',
    ...GE,
  },

  // ---- kept in English (Fix5 §4, CONTENT_GUIDE §2): the old Chinese only as a first-mention gloss ----
  { name: 'en-bitmap', re: /點陣圖/, suggest: 'bitmap（位元圖）', ...G },
  { name: 'en-dirty', re: /髒區塊|髒犧牲者/, suggest: 'dirty block／dirty victim', ...G },
  { name: 'en-oom', re: /OOM 殺手/, suggest: 'OOM killer', ...G },
  { name: 'en-syndrome', re: /症狀值/, suggest: 'syndrome', ...G },
  { name: 'en-rcu', re: /讀－複製－更新/, suggest: 'RCU（read-copy-update）', ...G },
  { name: 'en-burst', re: /爆發/, suggest: 'burst／CPU burst', ...G },
  { name: 'en-bound', re: /(?:CPU|I\/O) 密集/, suggest: 'CPU-bound／I/O-bound', ...G },
  { name: 'en-cache-line', re: /快取行(?!為)/, suggest: 'cache line', ...G },
  { name: 'en-stack', re: /堆疊/, suggest: 'stack／stack frame／kernel stack', ...G },
  { name: 'en-heap', re: /堆積(?!在)/, suggest: 'heap', ...G },
  {
    name: 'en-systems',
    re: /包裝函式|沖出|掛鉤|描述子環|位元組碼|酬載|框指標|原始分割區|兄弟執行緒|CPU 內容|無衝突的複製式資料型別/,
    suggest:
      'wrapper／flush／hook／descriptor ring／bytecode／payload／frame pointer／raw partition／SMT sibling／CPU context／CRDT',
    ...G,
  },
  { name: 'en-salt', re: /鹽/, suggest: 'salt', ...G },
  { name: 'en-overhead', re: /額外負擔|純粹的負擔/, suggest: 'overhead', ...G },
  // Pitfalls (常見陷阱) stay Chinese; the verb 陷入 stays.
  {
    name: 'en-trap',
    re: /陷入並模擬|(?<!自旋|常見|單核心)陷阱/,
    suggest: 'trap／trap-and-emulate',
    ...G,
  },
  {
    name: 'en-protection',
    re: /保護域|保護環|特權環|呼叫閘|能力串列|能力清單/,
    suggest: 'protection domain／protection ring／call gate／capability list',
    ...G,
  },
  { name: 'en-monitor', re: /(?<!虛擬機器|參考)監視器/, suggest: 'monitor', ...G },
  { name: 'en-spooling', re: /多工緩衝/, suggest: 'spooling／spool file／spooler', ...G },
  { name: 'en-session', re: /工作階段/, suggest: 'session／session semantics', ...G },
  { name: 'en-callback', re: /回呼/, suggest: 'callback', ...G },
  { name: 'en-marshal', re: /編組/, suggest: 'marshaling／marshal', ...G },
  { name: 'en-fork-join', re: /分叉/, suggest: 'fork-join／fork', ...G },
  { name: 'en-namespace', re: /命名空間/, suggest: 'namespace', ...G },
  { name: 'en-failover', re: /故障轉移|容錯移轉/, suggest: 'failover', ...G },
  { name: 'en-pipe', re: /管道/, suggest: 'pipe／named pipe', ...G },

  // ---- one form per concept (CONTENT_GUIDE §2「同一概念全站只用一種寫法」) ----
  {
    name: 'domain-網域',
    re: /保護網域|網域(?!名稱)/,
    suggest: 'protection domain／domain（域）',
    exclude: /DNS|Xen|dom0|domU|Active Directory/,
  },
  // Idle hardware may 空轉.
  {
    name: 'spin-空轉',
    re: /空轉/,
    suggest: '自旋（硬體閒置除外）',
    exclude: /閒置|idle|HLT|hlt|省電/,
    window: 20,
  },
  { name: 'starvation', re: /餓死|挨餓|饑餓/, suggest: '飢餓' },
  { name: 'blocked-被擋住', re: /被擋住/, suggest: '阻塞中／睡眠中' },
  { name: 'back-off-退讓', re: /退讓/, suggest: '退避' },
  { name: 'backed-支撐', re: /支撐/, suggest: '配置實體記憶體／有對應檔案的（backed）' },
  { name: 'seek-尋道', re: /尋道/, suggest: '尋軌（seek）' },
  {
    name: 'sleep-休眠',
    re: /休眠/,
    suggest: '睡眠（hibernation 除外）',
    exclude: /hibernat|S4|休眠模式|休眠到磁碟/,
    window: 20,
  },
  { name: 'deadline-期限', re: /期限|錯失/, suggest: '截止時間／錯過' },
  { name: 'privilege', re: /特權層級|無特權|沒有特權/, suggest: '特權等級／非特權' },
  { name: 'cache-line', re: /快取列|快取失誤/, suggest: 'cache line／快取未命中' },
  // 共用 stays as the plain verb.
  {
    name: 'shared-共用',
    re: /共用(?:記憶體|函式庫|映射|程式庫)/,
    suggest: '共享記憶體／共享函式庫／共享映射',
  },
  {
    name: 'process-state',
    re: /Terminated（結束）|已結束（殭屍）|收容/,
    suggest: 'Terminated（終止）／已終止（殭屍）／接納',
  },
  {
    name: 'replace-替換',
    re: /替換/,
    suggest: '置換',
    requireNear: /策略|演算法|LRU|FIFO|OPT|TLB|分頁|頁|快取|frame|page|項目/,
    nearWindow: 16,
  },
  {
    name: 'bits',
    re: /(?:dirty|accessed|present|髒) ?位元/,
    suggest: '修改位元（dirty bit）／參照位元（accessed bit）／存在位元（present bit）',
  },
  { name: 'swap-英文', re: /swap ?(?:分割區|檔|空間)/, suggest: '交換分割區／交換檔／交換空間' },
  { name: 'free-list-清單', re: /(?:空閒|自由)\S{0,4}清單/, suggest: '空閒串列', ...G },
  { name: 'disk-parts', re: /碟盤|磁盤|盤片|讀寫頭|(?<!磁)臂(?!膀)/, suggest: '碟片／磁頭／磁臂' },
  { name: 'port-連接埠', re: /連接埠/, suggest: '埠（網路 port 第一次寫「通訊埠（port）」）' },
  // mapping＝映射 in page tables, EPT and mmap; a hash table's 對應 stays.
  {
    name: 'map-對應',
    re: /對應到/,
    suggest: '映射（page table、EPT、mmap 的 map；雜湊的對應保留）',
    exclude: /雜湊|hash|桶|bucket|鍵/,
    window: 20,
    requireNear: /頁表|page table|EPT|mmap|頁框|frame|虛擬位址|實體位址|分頁|page/,
    nearWindow: 30,
  },
  { name: 'malware', re: /惡意程式(?!碼)/, suggest: '惡意軟體' },
  {
    name: 'access-control',
    re: /自由裁量|角色式|角色型/,
    suggest: '自由選定存取控制／以角色為基礎的存取控制',
  },
  // Glossary forms for scattered terms; the suggestion is picked per word from MISC.
  {
    name: 'misc-統一',
    re: /呼叫慣例|單體核心|對稱式多處理|(?<!真)實時|重置|雙核(?!心)|環形|重新定位|執行期(?!間)|推式|拉式|符合資格|派送對照表|等待關係圖|遺失喚醒|重排(?!序)|散佈聚集|握手|壞軌|開檔表|連結計數|快閃轉換層|過期讀取|帶認證|lock-key|存取權(?!利|限)|停用中斷|處理函式|系統呼叫號碼|(?:短|長|中)期排程器/,
    suggest: (m) => MISC[m] ?? 'glossary.ts',
  },
];

export interface TermFinding {
  file: string;
  line: number;
  rule: string;
  /** About 14 characters of context on each side of the match. */
  snippet: string;
  suggestion: string;
}

/** A line of zh text, or a `term-ok` marker (`next` when the comment is alone on its line). */
type Segment = { line: number; text: string } | { line: number; termOk: 'line' | 'next' };

const CJK = /[㐀-鿿]/;
/** The text before a match ends inside a full-width parenthesis after a Latin word: a gloss. */
// The Latin word may be bold (`**page**（分頁）`) or a blanked `<Term />` / `code` span (4+ spaces).
const GLOSS = /(?:[A-Za-z][A-Za-z0-9 \-/'’.]*|\s{4,})[*_]*（[^（）]*$/;
/** 「中文稱分頁錯誤」「中文稱記憶體分頁」「又稱…」: naming the Chinese term on purpose. */
const NAMED = /(?:中文|又)稱[㐀-鿿]{0,4}$/;
/** English right after a Chinese term, inside its parenthesis: 互斥鎖（mutex）. */
const EN_GLOSS = /[㐀-鿿*」]（[^（）]*$/;

/** Blank inline `code` spans, keeping offsets. */
const stripCode = (s: string) => s.replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));

function mdxSegments(src: string): Segment[] {
  const out: Segment[] = [];
  let fence = false;
  src.split('\n').forEach((raw, i) => {
    if (/^\s*(```|~~~)/.test(raw)) {
      fence = !fence;
      return;
    }
    if (fence) return;
    // JSX/HTML tags: attribute values are ids, not prose; the text between tags stays.
    const text = stripCode(raw).replace(/<[A-Za-z][^<>]*>|<\/[A-Za-z]+>/g, (m) =>
      ' '.repeat(m.length),
    );
    out.push({ line: i + 1, text });
  });
  return out;
}

function jsonSegments(src: string): Segment[] {
  const out: Segment[] = [];
  src.split('\n').forEach((raw, i) => {
    const m = /^\s*"[^"]*"\s*:\s*"(.*)",?\s*$/.exec(raw);
    if (m) out.push({ line: i + 1, text: stripCode(m[1]!) });
  });
  return out;
}

const isSpace = (c: string) => /\s/.test(c);
const isAlnum = (c: string) => /[\p{L}\p{N}]/u.test(c);

/** String literals that are zh text, plus `term-ok` comments. */
function tsSegments(src: string): Segment[] {
  const out: Segment[] = [];
  const n = src.length;
  let i = 0;
  let line = 1;
  let depth = 0;
  const zhDepth: number[] = []; // brace depths at which a `'zh-TW': {` block was opened
  let pendingZh = false; // just saw `'zh-TW':`
  let last = ''; // last significant token
  const okMarker = (at: number): 'line' | 'next' => {
    const start = src.lastIndexOf('\n', at - 1) + 1;
    return src.slice(start, at).trim() ? 'line' : 'next';
  };
  while (i < n) {
    const c = src[i]!;
    if (c === '\n') {
      line++;
      i++;
      continue;
    }
    if (src.startsWith('//', i)) {
      let j = src.indexOf('\n', i);
      if (j < 0) j = n;
      if (src.slice(i, j).includes('term-ok')) out.push({ line, termOk: okMarker(i) });
      i = j;
      continue;
    }
    if (src.startsWith('/*', i)) {
      let j = src.indexOf('*/', i + 2);
      j = j < 0 ? n : j + 2;
      const body = src.slice(i, j);
      if (body.includes('term-ok')) out.push({ line, termOk: okMarker(i) });
      line += body.split('\n').length - 1;
      i = j;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      const q = c;
      let j = i + 1;
      let buf = '';
      const startLine = line;
      while (j < n && src[j] !== q) {
        if (src[j] === '\\' && j + 1 < n) {
          buf += src[j + 1] === 'n' ? ' \n' : '  ';
          j += 2;
          continue;
        }
        if (q === '`' && src.startsWith('${', j)) {
          let d = 1;
          let k = j + 2;
          while (k < n && d) {
            if (src[k] === '{') d++;
            else if (src[k] === '}') d--;
            k++;
          }
          buf += ' '.repeat(k - j);
          j = k;
          continue;
        }
        buf += src[j];
        j++;
      }
      line += src.slice(i, j).split('\n').length - 1;
      i = j + 1;
      if (buf === 'zh-TW' && q !== '`') {
        last = 'ZHKEY';
        continue;
      }
      let k = j + 1;
      while (k < n && (src[k] === ' ' || src[k] === '\t')) k++;
      const isKey = k < n && src[k] === ':' && !CJK.test(buf);
      if (last === 'GLOSSKEY') {
        pendingZh = false; // zhGloss values are the Chinese glosses themselves
      } else if (!isKey && (zhDepth.length || pendingZh || CJK.test(buf))) {
        buf
          .split('\n')
          .forEach((part, p) => out.push({ line: startLine + p, text: stripCode(part) }));
      }
      pendingZh = false;
      last = 'STR';
      continue;
    }
    if (src.startsWith('zhGloss', i) && !(i > 0 && isAlnum(src[i - 1]!))) {
      last = 'GLOSSKEY';
      i += 'zhGloss'.length;
      continue;
    }
    if (c === ':' && last === 'ZHKEY') pendingZh = true;
    else if (c === ':' && last === 'GLOSSKEY') {
      // keep GLOSSKEY for the value
    } else if (c === '{') {
      depth++;
      if (pendingZh) {
        zhDepth.push(depth);
        pendingZh = false;
      }
    } else if (c === '}') {
      if (zhDepth.length && zhDepth[zhDepth.length - 1] === depth) zhDepth.pop();
      depth--;
    } else if ((c === ',' || c === ';' || c === ')') && pendingZh) pendingZh = false;
    if (!isSpace(c) && !(c === ':' && last === 'GLOSSKEY')) last = c;
    i++;
  }
  return out;
}

/** zh text of one source file, by kind; other files (and tests) yield nothing. */
function segments(file: string, src: string): Segment[] {
  if (file.endsWith('.zh-TW.mdx')) return mdxSegments(src);
  if (file.endsWith('zh-TW.json')) return jsonSegments(src);
  if (/\.tsx?$/.test(file) && !/\.test\.tsx?$|\.d\.ts$/.test(file)) return tsSegments(src);
  return [];
}

const global = new Map<RegExp, RegExp>();
const g = (re: RegExp) => {
  let r = global.get(re);
  if (!r) global.set(re, (r = new RegExp(re.source, re.flags + 'g')));
  r.lastIndex = 0;
  return r;
};

/** Every terminology finding in one file (`term-ok` lines already skipped). */
export function scanZhTerms(file: string, src: string): TermFinding[] {
  const segs = segments(file, src);
  const allow = new Set<number>();
  for (const s of segs) {
    if ('termOk' in s) {
      allow.add(s.line);
      if (s.termOk === 'next') allow.add(s.line + 1);
    } else if (s.text.includes('term-ok')) allow.add(s.line);
  }
  const rules = TERM_RULES.filter(
    (r) =>
      !r.skip?.some((p) => file.includes(p)) && (!r.only || r.only.some((p) => file.includes(p))),
  );
  const findings: TermFinding[] = [];
  for (const s of segs) {
    if ('termOk' in s || allow.has(s.line)) continue;
    const { text } = s;
    if (!text.trim()) continue;
    const taken: [number, number][] = [];
    for (const rule of rules) {
      for (const m of text.matchAll(g(rule.re))) {
        const a = m.index;
        const b = a + m[0].length;
        if (a === b || taken.some(([x, y]) => a < y && x < b)) continue;
        const before = text.slice(0, a);
        if (
          (rule.glossOk &&
            (GLOSS.test(before) || NAMED.test(text.slice(Math.max(0, a - 10), a)))) ||
          (rule.enGlossOk && EN_GLOSS.test(before))
        ) {
          taken.push([a, b]); // allowed here; a broader rule must not flag it either
          continue;
        }
        const w = rule.window ?? 12;
        if (rule.exclude?.test(text.slice(Math.max(0, a - w), b + w))) continue;
        const nw = rule.nearWindow ?? 30;
        if (rule.requireNear && !rule.requireNear.test(text.slice(Math.max(0, a - nw), b + nw)))
          continue;
        taken.push([a, b]);
        findings.push({
          file,
          line: s.line,
          rule: rule.name,
          snippet: text.slice(Math.max(0, a - 14), b + 14).trim(),
          suggestion: typeof rule.suggest === 'function' ? rule.suggest(m[0]) : rule.suggest,
        });
      }
    }
  }
  return findings;
}

export const formatFinding = (f: TermFinding) =>
  `${f.file}:${f.line}: ${f.rule} ${f.snippet}  → ${f.suggestion}`;
